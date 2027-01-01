/**
 * Motore dei minigiochi di allenamento.
 *
 * Si salvano solo le freccette: punti, bersaglio da tirare e fine si ricavano
 * rigiocandole da capo (`andamentoDi`). Così annullare vuol dire togliere l'ultima.
 * Tutte le funzioni sono pure, come nel motore delle partite.
 */
import { eDoppio, valoreFreccetta } from './freccetta';
import type { DataISO, Freccetta, GiocatorePartita, Settore } from './types';

export type Minigioco = 'giro' | 'doppi' | 'ventisette' | 'caso' | 'scala' | 'punti' | 'shanghai' | 'dimezza';

/** Le varianti di ogni minigioco, la prima è quella proposta. Le chiavi restano salvate: non si cambiano. */
export const VARIANTI = {
  giro: ['corto', 'intero'],
  doppi: ['corto', 'intero'],
  ventisette: ['facile', 'classico'],
  caso: ['facile', 'media', 'difficile'],
  scala: ['41', '61', '81', '121'],
  punti: ['10', '5'],
  shanghai: ['bassi', 'alti'],
  dimezza: ['classico'],
} as const satisfies Record<Minigioco, readonly string[]>;

export interface Allenamento {
  id: string;
  versioneFormato: number;
  creataIl: DataISO;
  finitaIl?: DataISO;
  gioco: Minigioco;
  variante: string;
  /** In ordine di lancio. */
  giocatori: GiocatorePartita[];
  /** Solo in «Chiusure a caso»: i punteggi sorteggiati, uguali per tutti. */
  chiusure?: number[];
  /** Un elemento per turno, con al massimo tre freccette. L'ultimo può essere a metà. */
  turni: { giocatoreId: string; freccette: Freccetta[] }[];
  stato: 'in_corso' | 'finita';
  /** Se fa parte di una routine: quale, a che passo, e un id uguale per tutti i passi fatti insieme. */
  routine?: { id: string; passo: number; giro: string };
}

/** A cosa si tira adesso. */
export type Obiettivo =
  | { tipo: 'numero' | 'doppio'; settore: Settore }
  /** Un doppio o un triplo a scelta. */
  | { tipo: 'qualunque'; moltiplicatore: 2 | 3 }
  /** Da portare a zero con un doppio. */
  | { tipo: 'chiusura'; rimanente: number }
  | { tipo: 'punti' };

export interface AndamentoGiocatore {
  giocatoreId: string;
  /** Il passo in corso, da 0, e quanti sono. */
  passo: number;
  passi: number;
  punti: number;
  freccette: number;
  /** Freccette a segno; nelle chiusure, quante ne ha chiuse. */
  prese: number;
  /** Freccette usate per ogni passo finito. */
  perPasso: number[];
  /** Nelle chiusure: quanto valeva ogni tentativo e se è andato. */
  tentativi: { punti: number; chiuso: boolean }[];
  /** Turni ancora a disposizione per la chiusura in corso, compreso questo. */
  turniRimasti: number;
  /** Turni con singolo, doppio e triplo dello stesso numero. */
  shanghai: number;
  finito: boolean;
  /** Sceso sotto zero nel 27 classico. */
  eliminato: boolean;
  obiettivo?: Obiettivo;
  /** Il numero che conta per il record. Manca finché non ha finito. */
  risultato?: number;
}

/** Cosa è successo nell'ultimo turno, per chi lo racconta. */
export type Esito = 'chiuso' | 'bust' | 'mancata' | 'dimezzato' | 'shanghai' | 'eliminato';

export interface AndamentoAllenamento {
  giocatori: AndamentoGiocatore[];
  /** Chi tira. Manca a fine gioco. */
  attivoId?: string;
  /** Le freccette già tirate nel turno in corso. */
  inMano: Freccetta[];
  esito?: Esito;
  finita: boolean;
}

const fila = (da: number, a: number) => Array.from({ length: a - da + 1 }, (_, i) => (da + i) as Settore);
const TUTTI: Settore[] = [...fila(1, 20), 25];
/** I doppi su cui si chiude più spesso: 40 e 32 a scendere. */
const DOPPI_CORTI: Settore[] = [20, 16, 12, 10, 8, 4, 2];
/** «Dimezza»: numeri, un doppio e un triplo a scelta, e il bull. */
const DIMEZZA: Obiettivo[] = [
  ...[15, 16].map(numero), { tipo: 'qualunque', moltiplicatore: 2 }, ...[17, 18].map(numero),
  { tipo: 'qualunque', moltiplicatore: 3 }, ...[19, 20, 25].map(numero),
];
function numero(settore: number): Obiettivo {
  return { tipo: 'numero', settore: settore as Settore };
}
const doppio = (settore: Settore): Obiettivo => ({ tipo: 'doppio', settore });

/** Tentativi in una serie di chiusure, e turni da tre freccette per ognuna. */
export const TENTATIVI = 10;
export const TURNI_PER_CHIUSURA = { caso: 2, scala: 3 } as const;
/** Da quanto si parte. */
export const PARTENZA = { ventisette: 27, dimezza: 40 } as const;

/** Il più basso e il più alto di ogni fascia di «Chiusure a caso». */
export const FASCE: Record<string, [number, number]> = { facile: [2, 40], media: [41, 80], difficile: [81, 130] };

/** Nei giri vince chi usa meno freccette, in tutti gli altri chi ha il numero più alto. */
export const menoEMeglio = (gioco: Minigioco) => gioco === 'giro' || gioco === 'doppi';
const aChiusure = (gioco: Minigioco): gioco is 'caso' | 'scala' => gioco === 'caso' || gioco === 'scala';

/** Gli obiettivi in fila. Nelle chiusure dipendono da come va, quindi non stanno qui. */
export function obiettiviDi({ gioco, variante }: Pick<Allenamento, 'gioco' | 'variante'>): Obiettivo[] {
  const corto = variante === 'corto';
  switch (gioco) {
    case 'giro': return (corto ? fila(1, 10) : TUTTI).map(numero);
    case 'doppi': return (corto ? DOPPI_CORTI : TUTTI).map(doppio);
    case 'ventisette': return TUTTI.map(doppio);
    case 'shanghai': return (variante === 'alti' ? fila(14, 20) : fila(1, 7)).map(numero);
    case 'dimezza': return DIMEZZA;
    case 'punti': return Array.from({ length: Number(variante) }, () => ({ tipo: 'punti' }));
    default: return [];
  }
}

export interface OpzioniAllenamento {
  id: string;
  gioco: Minigioco;
  variante: string;
  giocatori: GiocatorePartita[];
  creataIl?: string;
  routine?: Allenamento['routine'];
  /** Da 0 a 1, per il sorteggio. */
  caso?: () => number;
}

export function creaAllenamento({ caso = Math.random, ...o }: OpzioniAllenamento): Allenamento {
  if (!o.giocatori.length) throw new Error('Serve almeno un giocatore');
  if (!(VARIANTI[o.gioco] as readonly string[]).includes(o.variante)) throw new Error('Variante sconosciuta');
  return {
    id: o.id, versioneFormato: 1, creataIl: o.creataIl ?? new Date().toISOString(),
    gioco: o.gioco, variante: o.variante, giocatori: o.giocatori,
    ...(o.gioco === 'caso' && { chiusure: sorteggia(FASCE[o.variante], caso) }),
    turni: [], stato: 'in_corso', ...(o.routine && { routine: o.routine }),
  };
}

/** Dieci punteggi diversi nella fascia. */
function sorteggia([da, a]: [number, number], caso: () => number): number[] {
  const liberi = fila(da, a) as number[];
  return Array.from({ length: TENTATIVI }, () => liberi.splice(Math.floor(caso() * liberi.length), 1)[0]);
}

const colpisce = (o: Obiettivo, f: Freccetta) => (o.tipo === 'numero' ? f.settore === o.settore
  : o.tipo === 'doppio' ? f.settore === o.settore && f.moltiplicatore === 2
    : o.tipo === 'qualunque' ? f.settore !== 0 && f.moltiplicatore === o.moltiplicatore
      : o.tipo === 'punti' && f.settore !== 0);

/** Quanto vale il tentativo `i` nelle chiusure, visti quelli di prima. */
function daChiudere(al: Allenamento, tentativi: AndamentoGiocatore['tentativi']): number {
  if (al.gioco === 'caso') return al.chiusure![tentativi.length];
  const partenza = Number(al.variante);
  // Chiusa si sale di uno, mancata si scende di uno: mai sotto la partenza.
  return tentativi.reduce((n, t) => Math.max(partenza, n + (t.chiuso ? 1 : -1)), partenza);
}

/** Un giocatore che tira, con quello che serve ricordare dentro il turno. */
class Corsa {
  readonly a: AndamentoGiocatore;
  private readonly fila: Obiettivo[];
  private inizio = { rimanente: 0, punti: 0, prese: 0 };
  private delPasso = 0;
  esito?: Esito;

  constructor(private readonly al: Allenamento, giocatoreId: string) {
    this.fila = obiettiviDi(al);
    this.a = {
      giocatoreId, passo: 0, passi: aChiusure(al.gioco) ? TENTATIVI : this.fila.length,
      punti: al.gioco === 'ventisette' ? PARTENZA.ventisette : al.gioco === 'dimezza' ? PARTENZA.dimezza : 0,
      freccette: 0, prese: 0, perPasso: [], tentativi: [], turniRimasti: 0, shanghai: 0, finito: false, eliminato: false,
    };
    this.punta();
  }

  /** Mette l'obiettivo del passo in corso, o chiude il gioco. */
  private punta() {
    const { a, al } = this;
    if (a.passo >= a.passi) {
      a.finito = true;
      a.obiettivo = undefined;
      a.risultato = menoEMeglio(al.gioco) ? a.freccette : al.gioco === 'caso' ? a.prese
        : al.gioco === 'scala' ? Math.max(0, ...a.tentativi.filter((t) => t.chiuso).map((t) => t.punti)) : a.punti;
    } else if (aChiusure(al.gioco)) {
      a.turniRimasti = TURNI_PER_CHIUSURA[al.gioco];
      a.obiettivo = { tipo: 'chiusura', rimanente: daChiudere(al, a.tentativi) };
    } else a.obiettivo = this.fila[a.passo];
  }

  private avanti() {
    this.a.perPasso.push(this.delPasso);
    this.delPasso = 0;
    this.a.passo++;
    this.punta();
  }

  /** `turno` comprende la freccetta appena tirata. Restituisce true se il turno è finito. */
  tira(turno: Freccetta[]): boolean {
    const { a, al } = this;
    const f = turno[turno.length - 1];
    const ultima = turno.length === 3;
    if (turno.length === 1) this.inizio = { rimanente: a.obiettivo?.tipo === 'chiusura' ? a.obiettivo.rimanente : 0, punti: a.punti, prese: a.prese };
    this.esito = undefined;
    a.freccette++;
    this.delPasso++;
    const o = a.obiettivo!;
    if (o.tipo === 'chiusura') return this.chiusura(o.rimanente - valoreFreccetta(f), f, ultima);

    const preso = colpisce(o, f);
    if (preso) a.prese++;
    if (menoEMeglio(al.gioco)) {
      if (preso) this.avanti();
      return ultima || a.finito;
    }
    if (preso) a.punti += valoreFreccetta(f);
    if (!ultima) return false;
    const aVuoto = a.prese === this.inizio.prese;
    if (al.gioco === 'ventisette' && aVuoto && o.tipo === 'doppio') {
      a.punti -= o.settore * 2;
      // Nel facile ci si ferma a zero e si va fino in fondo.
      if (al.variante === 'facile') a.punti = Math.max(0, a.punti);
      else if (a.punti < 0) {
        this.esito = 'eliminato';
        a.eliminato = true;
        a.passi = a.passo + 1;
      }
    }
    if (al.gioco === 'dimezza' && aVuoto) {
      a.punti = Math.ceil(a.punti / 2);
      this.esito = 'dimezzato';
    }
    if (al.gioco === 'shanghai' && ([1, 2, 3] as const).every((m) => turno.some((x) => colpisce(o, x) && x.moltiplicatore === m))) {
      a.shanghai++;
      this.esito = 'shanghai';
    }
    this.avanti();
    return true;
  }

  private chiusura(resta: number, f: Freccetta, ultima: boolean): boolean {
    const { a } = this;
    const chiuso = resta === 0 && eDoppio(f);
    const bust = !chiuso && resta < 2;
    if (!chiuso && !bust && !ultima) {
      a.obiettivo = { tipo: 'chiusura', rimanente: resta };
      return false;
    }
    a.turniRimasti--;
    if (chiuso || a.turniRimasti === 0) {
      a.tentativi.push({ punti: daChiudere(this.al, a.tentativi), chiuso });
      if (chiuso) a.prese++;
      this.esito = chiuso ? 'chiuso' : 'mancata';
      this.avanti();
    } else {
      if (bust) this.esito = 'bust';
      a.obiettivo = { tipo: 'chiusura', rimanente: bust ? this.inizio.rimanente : resta };
    }
    return true;
  }
}

/** Rigioca tutte le freccette e dice a che punto si è. */
export function andamentoDi(al: Allenamento): AndamentoAllenamento {
  const corse = al.giocatori.map((g) => new Corsa(al, g.id));
  const quanti = corse.map(() => 0);
  let aperto: Freccetta[] = [];
  let attivo = 0;
  let esito: Esito | undefined;
  let finita = false;
  for (const t of al.turni) {
    attivo = al.giocatori.findIndex((g) => g.id === t.giocatoreId);
    const c = corse[attivo];
    let completo = false;
    for (let i = 1; i <= t.freccette.length && !completo; i++) completo = c.tira(t.freccette.slice(0, i));
    aperto = completo ? [] : t.freccette;
    esito = c.esito;
    if (!completo) continue;
    quanti[attivo]++;
    // Giri: quando uno arriva in fondo gli altri finiscono il turno, poi basta. Shanghai tra persone vince subito.
    const primo = corse.findIndex((x) => x.a.finito);
    finita = corse.every((x) => x.a.finito)
      || (menoEMeglio(al.gioco) && primo >= 0 && corse.every((x, i) => x.a.finito || quanti[i] >= Math.max(...quanti)))
      || (corse.length > 1 && esito === 'shanghai');
    if (finita) break;
    do attivo = (attivo + 1) % corse.length; while (corse[attivo].a.finito);
  }
  return { giocatori: corse.map((c) => c.a), inMano: aperto, esito, finita, ...(!finita && { attivoId: al.giocatori[attivo].id }) };
}

/** Aggiunge una freccetta di chi deve tirare. A gioco finito non cambia niente. */
export function tiraAllenamento(al: Allenamento, f: Freccetta, adesso = new Date().toISOString()): Allenamento {
  const { attivoId, inMano } = andamentoDi(al);
  if (!attivoId) return al;
  const turni = inMano.length
    ? [...al.turni.slice(0, -1), { giocatoreId: attivoId, freccette: [...inMano, f] }]
    : [...al.turni, { giocatoreId: attivoId, freccette: [f] }];
  const nuovo = { ...al, turni };
  return andamentoDi(nuovo).finita ? { ...nuovo, stato: 'finita', finitaIl: adesso } : nuovo;
}

/** Toglie l'ultima freccetta, anche se aveva finito il gioco. */
export function annullaAllenamento({ finitaIl: _fine, ...al }: Allenamento): Allenamento {
  const ultimo = al.turni[al.turni.length - 1];
  if (!ultimo) return al;
  const freccette = ultimo.freccette.slice(0, -1);
  return { ...al, stato: 'in_corso', turni: [...al.turni.slice(0, -1), ...(freccette.length ? [{ ...ultimo, freccette }] : [])] };
}

/**
 * Dal primo all'ultimo. Uno Shanghai viene prima di tutto; nei giri chi non
 * ha finito sta in fondo, prima chi è arrivato più avanti.
 */
export function classificaAllenamento(al: Allenamento): (AndamentoGiocatore & { posto: number })[] {
  const voto = (a: AndamentoGiocatore): number[] => (menoEMeglio(al.gioco)
    ? [a.finito ? 1 : 0, a.finito ? -a.freccette : a.passo]
    : [al.giocatori.length > 1 ? a.shanghai : 0, a.eliminato ? 0 : 1, a.risultato ?? a.punti, al.gioco === 'caso' ? -a.freccette : 0]);
  const confronta = (a: AndamentoGiocatore, b: AndamentoGiocatore) => {
    const [x, y] = [voto(a), voto(b)];
    const i = x.findIndex((v, k) => v !== y[k]);
    return i < 0 ? 0 : y[i] - x[i];
  };
  const fila = [...andamentoDi(al).giocatori].sort(confronta);
  return fila.map((a) => ({ ...a, posto: fila.findIndex((b) => confronta(a, b) === 0) + 1 }));
}
