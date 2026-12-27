/**
 * Motore X01 double out (compito C1).
 *
 * Tutte le funzioni sono "pure": ricevono una partita e ne restituiscono una
 * nuova, senza modificare quella originale. Così l'annulla è semplice e i dati
 * si possono salvare o inviare online così come sono.
 */
import { eDoppio, eValida, valoreFreccetta } from './freccetta';
import {
  VERSIONE_FORMATO,
  type Freccetta,
  type GiocatorePartita,
  type ImpostazioniPartita,
  type Leg,
  type Partita,
  type Turno,
} from './types';

// ---------------------------------------------------------------------------
// Creazione
// ---------------------------------------------------------------------------

export interface OpzioniNuovaPartita {
  id: string;
  impostazioni: ImpostazioniPartita;
  /** In ordine di lancio: il primo inizia il primo leg. */
  giocatori: GiocatorePartita[];
  /** Data di inizio, di default adesso. */
  creataIl?: string;
  origine?: Partita['origine'];
}

export function creaPartita(o: OpzioniNuovaPartita): Partita {
  if (o.giocatori.length === 0) throw new Error('Serve almeno un giocatore');
  if (o.impostazioni.legPerSet < 1 || o.impostazioni.setPerPartita < 1) {
    throw new Error('Leg e set devono essere almeno 1');
  }
  return {
    id: o.id,
    versioneFormato: VERSIONE_FORMATO,
    creataIl: o.creataIl ?? new Date().toISOString(),
    impostazioni: o.impostazioni,
    giocatori: o.giocatori,
    set: [{ legs: [nuovoLeg(o.giocatori[0].id)] }],
    stato: 'in_corso',
    origine: o.origine ?? 'locale',
  };
}

/** Converte "al meglio di N" in "primo a": al meglio di 5 = primo a 3. */
export function daAlMeglioDi(n: number): number {
  return Math.floor(n / 2) + 1;
}

// ---------------------------------------------------------------------------
// Lettura dello stato
// ---------------------------------------------------------------------------

export interface PunteggioGiocatore {
  giocatoreId: string;
  rimanente: number;
  legVintiNelSet: number;
  setVinti: number;
}

export interface SituazionePartita {
  /** Turno di chi (undefined se la partita è finita). */
  giocatoreDiTurnoId?: string;
  numeroSet: number;
  numeroLeg: number;
  punteggi: PunteggioGiocatore[];
  finita: boolean;
}

export function statoPartita(p: Partita): SituazionePartita {
  const setCorrente = p.set[p.set.length - 1];
  const legCorrente = setCorrente.legs[setCorrente.legs.length - 1];
  const punteggi = p.giocatori.map((g) => ({
    giocatoreId: g.id,
    rimanente: rimanente(p, legCorrente, g.id),
    legVintiNelSet: setCorrente.legs.filter((l) => l.vincitoreId === g.id).length,
    setVinti: p.set.filter((s) => s.vincitoreId === g.id).length,
  }));
  const finita = p.stato !== 'in_corso';
  return {
    giocatoreDiTurnoId: finita ? undefined : giocatoreDiTurno(p, legCorrente),
    numeroSet: p.set.length,
    numeroLeg: setCorrente.legs.length,
    punteggi,
    finita,
  };
}

function rimanente(p: Partita, leg: Leg, giocatoreId: string): number {
  return leg.turni
    .filter((t) => t.giocatoreId === giocatoreId)
    .reduce<number>((r, t) => r - t.punteggio, p.impostazioni.punteggioIniziale);
}

function giocatoreDiTurno(p: Partita, leg: Leg): string {
  const inizio = p.giocatori.findIndex((g) => g.id === leg.iniziaGiocatoreId);
  return p.giocatori[(inizio + leg.turni.length) % p.giocatori.length].id;
}

// ---------------------------------------------------------------------------
// Inserimento di un turno
// ---------------------------------------------------------------------------

export type InputTurno =
  /** Freccette inserite una per una (1–3). */
  | { tipo: 'freccette'; freccette: Freccetta[] }
  /**
   * Totale del turno. Se chiude, indicare quante freccette sono servite;
   * freccetteAlDoppio serve per la % di chiusura.
   */
  | { tipo: 'totale'; punteggio: number; freccetteLanciate?: 1 | 2 | 3; freccetteAlDoppio?: number };

/** Totali impossibili con 3 freccette. */
const TOTALI_IMPOSSIBILI = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);
/** Punteggi da 2 a 170 che non si possono chiudere con 3 freccette. */
const NON_CHIUDIBILI = new Set([159, 162, 163, 165, 166, 168, 169]);

export function eChiudibile(rimanente: number): boolean {
  return rimanente >= 2 && rimanente <= 170 && !NON_CHIUDIBILI.has(rimanente);
}

export function eTotaleValido(punteggio: number): boolean {
  return Number.isInteger(punteggio) && punteggio >= 0 && punteggio <= 180 && !TOTALI_IMPOSSIBILI.has(punteggio);
}

/** Registra il turno del giocatore di turno. Lancia un errore se l'input non è valido. */
export function registraTurno(p: Partita, input: InputTurno): Partita {
  if (p.stato !== 'in_corso') throw new Error('La partita è finita');
  const stato = statoPartita(p);
  const giocatoreId = stato.giocatoreDiTurnoId!;
  const prima = stato.punteggi.find((x) => x.giocatoreId === giocatoreId)!.rimanente;
  const turno = input.tipo === 'freccette' ? turnoDaFreccette(giocatoreId, prima, input.freccette) : turnoDaTotale(giocatoreId, prima, input);
  return applicaTurno(p, turno);
}

function turnoDaFreccette(giocatoreId: string, prima: number, freccette: Freccetta[]): Turno {
  if (freccette.length < 1 || freccette.length > 3) throw new Error('Servono da 1 a 3 freccette');
  let r = prima;
  let alDoppio = 0;
  const usate: Freccetta[] = [];
  for (const f of freccette) {
    if (!eValida(f)) throw new Error('Freccetta non valida');
    if (eChiudibileConUna(r)) alDoppio++;
    usate.push(f);
    const dopo = r - valoreFreccetta(f);
    if (dopo < 0 || dopo === 1 || (dopo === 0 && !eDoppio(f))) {
      // Un bust conta sempre 3 freccette, come quando si inserisce il totale: così la media non cambia.
      return { giocatoreId, punteggio: 0, rimanentePrima: prima, bust: true, freccetteLanciate: 3, freccette: usate, freccetteAlDoppio: alDoppio, chiusura: false };
    }
    r = dopo;
    if (r === 0) break;
  }
  if (usate.length < freccette.length) throw new Error('Ci sono freccette dopo la chiusura');
  if (r !== 0 && usate.length < 3) throw new Error('Servono 3 freccette se il leg non è chiuso');
  return {
    giocatoreId,
    punteggio: prima - r,
    rimanentePrima: prima,
    bust: false,
    freccetteLanciate: usate.length as 1 | 2 | 3,
    freccette: usate,
    freccetteAlDoppio: alDoppio,
    chiusura: r === 0,
  };
}

/** Si può chiudere con una sola freccetta (doppio 1–20 o bull). */
function eChiudibileConUna(r: number): boolean {
  return r === 50 || (r >= 2 && r <= 40 && r % 2 === 0);
}

function turnoDaTotale(giocatoreId: string, prima: number, input: Extract<InputTurno, { tipo: 'totale' }>): Turno {
  const { punteggio } = input;
  if (!eTotaleValido(punteggio)) throw new Error('Punteggio non valido');
  const dopo = prima - punteggio;
  const base = { giocatoreId, rimanentePrima: prima, freccetteAlDoppio: input.freccetteAlDoppio };
  if (dopo === 0) {
    if (!eChiudibile(prima)) throw new Error('Questo punteggio non si può chiudere');
    const lanciate = input.freccetteLanciate ?? 3;
    if (lanciate < minimoFreccettePerChiudere(prima)) throw new Error('Troppe poche freccette per questa chiusura');
    return { ...base, punteggio, bust: false, freccetteLanciate: lanciate, chiusura: true, freccetteAlDoppio: input.freccetteAlDoppio ?? 1 };
  }
  if (dopo < 0 || dopo === 1) {
    return { ...base, punteggio: 0, bust: true, freccetteLanciate: 3, chiusura: false };
  }
  return { ...base, punteggio, bust: false, freccetteLanciate: 3, chiusura: false };
}

/** Il minimo di freccette per chiudere quel punteggio (1, 2 o 3). */
export function minimoFreccettePerChiudere(r: number): 1 | 2 | 3 {
  if (eChiudibileConUna(r)) return 1;
  if (r <= 110 && ![99, 102, 103, 105, 106, 108, 109].includes(r)) return 2;
  return 3;
}

const VALORI: { valore: number; doppio: boolean }[] = [
  { valore: 0, doppio: false },
  { valore: 25, doppio: false },
  { valore: 50, doppio: true },
  ...Array.from({ length: 20 }, (_, i) => i + 1).flatMap((n) => [
    { valore: n, doppio: false },
    { valore: n * 2, doppio: true },
    { valore: n * 3, doppio: false },
  ]),
];

/**
 * Quante freccette possono essere andate al doppio in un turno inserito come
 * totale: il minimo e il massimo davvero possibili. Per esempio chiudendo 120
 * è sempre 1, mentre da 60 facendo 20 può arrivare a 2.
 */
export function freccetteAlDoppioPossibili(prima: number, punteggio: number, lanciate: 1 | 2 | 3 = 3): { min: number; max: number } {
  const finale = prima - punteggio;
  const bust = finale < 0 || finale === 1;
  let min = Infinity;
  let max = -1;
  const segna = (n: number) => {
    min = Math.min(min, n);
    max = Math.max(max, n);
  };
  // Tutte le situazioni raggiungibili: "rimanente/freccette al doppio".
  let stati = new Map([[`${prima}/0`, { r: prima, n: 0 }]]);
  for (let i = 1; i <= lanciate; i++) {
    const prossimi: typeof stati = new Map();
    for (const { r, n } of stati.values()) {
      const m = n + (eChiudibileConUna(r) ? 1 : 0);
      for (const { valore, doppio } of VALORI) {
        const dopo = r - valore;
        if (dopo < 0 || dopo === 1 || (dopo === 0 && !doppio)) {
          if (bust) segna(m);
        } else if (dopo === 0) {
          if (finale === 0 && i === lanciate) segna(m);
        } else {
          prossimi.set(`${dopo}/${m}`, { r: dopo, n: m });
        }
      }
    }
    stati = prossimi;
  }
  if (!bust && finale > 0) for (const { r, n } of stati.values()) if (r === finale) segna(n);
  return max < 0 ? { min: 0, max: 0 } : { min, max };
}

function applicaTurno(p: Partita, turno: Turno): Partita {
  const sets = p.set.map((s) => ({ ...s, legs: [...s.legs] }));
  const set = sets[sets.length - 1];
  const leg = { ...set.legs[set.legs.length - 1] };
  leg.turni = [...leg.turni, turno];
  set.legs[set.legs.length - 1] = leg;
  const nuova: Partita = { ...p, set: sets };
  if (!turno.chiusura) return nuova;

  leg.vincitoreId = turno.giocatoreId;
  const legVinti = set.legs.filter((l) => l.vincitoreId === turno.giocatoreId).length;
  if (legVinti >= p.impostazioni.legPerSet) {
    set.vincitoreId = turno.giocatoreId;
    const setVinti = sets.filter((s) => s.vincitoreId === turno.giocatoreId).length;
    if (setVinti >= p.impostazioni.setPerPartita) {
      return { ...nuova, stato: 'finita', vincitoreId: turno.giocatoreId, finitaIl: new Date().toISOString() };
    }
    sets.push({ legs: [nuovoLeg(chiIniziaProssimoLeg(p, sets))] });
  } else {
    set.legs.push(nuovoLeg(chiIniziaProssimoLeg(p, sets)));
  }
  return nuova;
}

/** Chi inizia ruota a ogni leg, contando tutti i leg della partita. */
function chiIniziaProssimoLeg(p: Partita, sets: Partita['set']): string {
  const legGiocati = sets.reduce((n, s) => n + s.legs.length, 0);
  // Si parte da chi ha iniziato il primo leg (deciso con "Chi tira per primo?").
  const primo = Math.max(0, p.giocatori.findIndex((g) => g.id === sets[0].legs[0].iniziaGiocatoreId));
  return p.giocatori[(primo + legGiocati) % p.giocatori.length].id;
}

/**
 * Decide chi tira per primo (bull, moneta o scelta). Si può fare solo prima
 * del primo turno; poi chi inizia ruota a ogni leg partendo da lui.
 */
export function scegliChiInizia(p: Partita, giocatoreId: string): Partita {
  if (!p.giocatori.some((g) => g.id === giocatoreId)) throw new Error('Giocatore non in partita');
  if (p.set.length > 1 || p.set[0].legs.length > 1 || p.set[0].legs[0].turni.length > 0) {
    throw new Error('La partita è già iniziata');
  }
  return { ...p, set: [{ legs: [nuovoLeg(giocatoreId)] }] };
}

/** Sorteggia chi inizia, tutti con la stessa probabilità. `caso` dà numeri tra 0 e 1 come Math.random. */
export function sorteggiaChiInizia(p: Partita, caso: () => number = Math.random): Partita {
  return scegliChiInizia(p, p.giocatori[Math.floor(caso() * p.giocatori.length)].id);
}

function nuovoLeg(iniziaGiocatoreId: string): Leg {
  return { iniziaGiocatoreId, turni: [] };
}

// ---------------------------------------------------------------------------
// Annulla
// ---------------------------------------------------------------------------

/**
 * Finisce subito la partita dando la vittoria a un giocatore, quando gli altri
 * si arrendono. I turni già giocati restano, il leg a metà non lo vince nessuno.
 */
export function terminaPerResa(p: Partita, vincitoreId: string): Partita {
  if (p.stato !== 'in_corso') throw new Error('La partita è finita');
  if (!p.giocatori.some((g) => g.id === vincitoreId)) throw new Error('Giocatore non in partita');
  return { ...p, stato: 'finita', vincitoreId, finitaIl: new Date().toISOString() };
}

/** true se la partita è finita con una resa: l'ultimo leg non ha un vincitore. */
export function finitaPerResa(p: Partita): boolean {
  return p.stato === 'finita' && p.set.at(-1)?.legs.at(-1)?.vincitoreId === undefined;
}

/**
 * Toglie l'ultimo turno inserito, anche se aveva chiuso un leg, un set o la
 * partita. Dopo una resa toglie solo la resa: si riprende da dove si era.
 */
export function annullaUltimoTurno(p: Partita): Partita {
  if (finitaPerResa(p)) {
    const { finitaIl: _fine, vincitoreId: _chi, ...aperta } = p;
    return { ...aperta, stato: 'in_corso' };
  }
  const sets = p.set.map((s) => ({ ...s, legs: s.legs.map((l) => ({ ...l, turni: [...l.turni] })) }));
  let set = sets[sets.length - 1];
  let leg = set.legs[set.legs.length - 1];
  if (leg.turni.length === 0) {
    // Leg appena iniziato: si torna al leg (o set) precedente.
    if (set.legs.length > 1) {
      set.legs.pop();
    } else if (sets.length > 1) {
      sets.pop();
      set = sets[sets.length - 1];
    } else {
      return p; // niente da annullare
    }
    leg = set.legs[set.legs.length - 1];
  }
  leg.turni.pop();
  delete leg.vincitoreId;
  delete set.vincitoreId;
  const { finitaIl: _f, vincitoreId: _v, ...resto } = p;
  return { ...resto, set: sets, stato: 'in_corso' };
}

/**
 * Come annullaUltimoTurno, ma se il turno era stato inserito freccetta per
 * freccetta toglie solo l'ultima: le altre tornano da completare.
 */
export function annullaUltimaFreccetta(p: Partita): { partita: Partita; freccette: Freccetta[] } {
  if (finitaPerResa(p)) return { partita: annullaUltimoTurno(p), freccette: [] };
  const ultimo = p.set.flatMap((s) => s.legs.flatMap((l) => l.turni)).at(-1);
  return { partita: annullaUltimoTurno(p), freccette: ultimo?.freccette?.slice(0, -1) ?? [] };
}

// ---------------------------------------------------------------------------
// Correzione di un turno vecchio
// ---------------------------------------------------------------------------

/**
 * Corregge un turno del leg in corso senza toccare i punti di quelli dopo:
 * cambiano solo i punti rimasti. `indice` è la posizione in `leg.turni`.
 *
 * Lancia un errore, e la partita resta com'è, se la correzione chiuderebbe il
 * leg o se un turno successivo dello stesso giocatore non ci starebbe più.
 */
export function correggiTurno(p: Partita, indice: number, input: InputTurno): Partita {
  if (p.stato !== 'in_corso') throw new Error('La partita è finita');
  const set = p.set[p.set.length - 1];
  const leg = set.legs[set.legs.length - 1];
  const vecchio = leg.turni[indice];
  if (!vecchio) throw new Error('Turno non trovato');
  const { giocatoreId, rimanentePrima } = vecchio;
  const nuovo = input.tipo === 'freccette' ? turnoDaFreccette(giocatoreId, rimanentePrima, input.freccette) : turnoDaTotale(giocatoreId, rimanentePrima, input);
  if (nuovo.chiusura) throw new Error('Qui il leg finirebbe: usa Annulla');

  let resta = rimanentePrima - nuovo.punteggio;
  const turni = leg.turni.map((t, i) => {
    if (i === indice) return nuovo;
    if (i < indice || t.giocatoreId !== giocatoreId) return t;
    const spostato = spostaTurno(t, resta);
    resta -= spostato.punteggio;
    return spostato;
  });
  const legs = [...set.legs.slice(0, -1), { ...leg, turni }];
  return { ...p, set: [...p.set.slice(0, -1), { ...set, legs }] };
}

/** Lo stesso turno, con gli stessi punti, partendo da un altro punteggio. */
function spostaTurno(t: Turno, prima: number): Turno {
  if (t.rimanentePrima === prima) return t;
  const dopo = prima - t.punteggio;
  if (dopo < 2) throw new Error(`Il ${t.punteggio} segnato dopo non ci sta più`);
  const { freccette, ...senzaFreccette } = t;
  if (freccette) {
    // Uno sballo resta uno sballo, ma se le freccette ora non lo spiegano più si tiene solo il risultato.
    const rifatto = provaFreccette(t.giocatoreId, prima, freccette);
    if (rifatto && rifatto.bust === t.bust && !rifatto.chiusura) return rifatto;
  }
  if (t.freccetteAlDoppio === undefined) return { ...senzaFreccette, rimanentePrima: prima };
  // Lo sballo non dice quanti punti erano: al doppio si può essere andati solo se il doppio era raggiungibile.
  const { min, max } = t.bust ? { min: 0, max: eChiudibile(prima) ? 3 : 0 } : freccetteAlDoppioPossibili(prima, t.punteggio);
  return { ...senzaFreccette, rimanentePrima: prima, freccetteAlDoppio: Math.min(max, Math.max(min, t.freccetteAlDoppio)) };
}

function provaFreccette(giocatoreId: string, prima: number, freccette: Freccetta[]): Turno | undefined {
  try {
    return turnoDaFreccette(giocatoreId, prima, freccette);
  } catch {
    return undefined;
  }
}
