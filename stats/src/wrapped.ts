import { curiosita } from './curiosita';
import type { Partita, Turno } from '@dartcave/core';
import { bilancioAvversari, partiteFiltrate, statisticheGiocatore, type Avversario, type StatisticheGiocatore } from './giocatore';
import { andamento } from './periodi';

/** Lunghezza di una freccetta, per le curiosità (metri). */
const LUNGHEZZA_FRECCETTA_M = 0.15;
/** Distanza dalla linea di tiro al bersaglio (metri). */
const DISTANZA_OCHE_M = 2.37;

export interface Wrapped {
  anno: number;
  giocatoreId: string;
  /** Il nome usato nell'ultima partita dell'anno. */
  nome: string;
  statistiche: StatisticheGiocatore;
  /** Le statistiche dell'anno prima, per dire se è migliorato (undefined se non ha giocato). */
  annoPrima?: StatisticheGiocatore;
  /** Metri che le freccette dell'anno farebbero messe in fila. */
  metriInFila: number;
  /** Metri percorsi in volo dalle freccette dell'anno. */
  metriInVolo: number;
  /** Metri camminati nell'anno per riprendere le freccette. */
  metriAPiedi: number;
  /** Il mese con la media più alta (0 = gennaio), con almeno una partita. */
  meseMigliore?: { mese: number; media: number; partite: number };
  /** Il mese con più partite. */
  meseConPiuPartite?: { mese: number; partite: number };
  /** Il giorno con più partite giocate. */
  giornoPiuLungo?: { data: string; partite: number };
  /** Il primo 180 dell'anno. */
  primo180?: { data: string; avversario?: string };
  /** Chiusure da 170 (Big Fish). */
  bigFish: number;
  /** Il doppio con cui ha chiuso più volte (solo turni inseriti freccetta per freccetta). */
  doppioPreferito?: { doppio: string; volte: number };
  /** L'avversario più affrontato. */
  rivale?: Avversario;
  /** L'avversario con il bilancio peggiore (almeno 2 partite e almeno una persa). */
  bestiaNera?: Avversario;
  /** Il più lungo filotto di partite vinte di fila. */
  serieVittorie: number;
}

/** Tutti i numeri del Wrapped di un giocatore per un anno (undefined se quell'anno non ha giocato). */
export function wrapped(partite: Partita[], giocatoreId: string, anno: number): Wrapped | undefined {
  const scelte = partiteFiltrate(partite, giocatoreId, { anno }).sort((a, b) => a.creataIl.localeCompare(b.creataIl));
  if (scelte.length === 0) return undefined;
  const statistiche = statisticheGiocatore(partite, giocatoreId, { anno });
  const prima = statisticheGiocatore(partite, giocatoreId, { anno: anno - 1 });
  const nome = scelte[scelte.length - 1].giocatori.find((g) => g.id === giocatoreId)!.nome;

  const mesi = andamento(partite, giocatoreId, 'mese', { anno });
  const migliore = [...mesi].sort((a, b) => b.statistiche.media - a.statistiche.media)[0];
  const piuGiocato = [...mesi].sort((a, b) => b.statistiche.partiteGiocate - a.statistiche.partiteGiocate)[0];

  const perGiorno = new Map<string, number>();
  for (const p of scelte) {
    const giorno = dataLocale(p.creataIl);
    perGiorno.set(giorno, (perGiorno.get(giorno) ?? 0) + 1);
  }
  const [giorno, quante] = [...perGiorno.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  let primo180: Wrapped['primo180'];
  for (const p of scelte) {
    const turni = p.set.flatMap((s) => s.legs.flatMap((l) => l.turni));
    if (turni.some((t) => t.giocatoreId === giocatoreId && t.punteggio === 180)) {
      primo180 = { data: dataLocale(p.creataIl), avversario: p.giocatori.find((g) => g.id !== giocatoreId)?.nome };
      break;
    }
  }

  const suoiTurni: Turno[] = scelte.flatMap((p) => p.set.flatMap((s) => s.legs.flatMap((l) => l.turni))).filter((t) => t.giocatoreId === giocatoreId);
  const doppi = Object.entries(statistiche.chiusurePerDoppio).sort((a, b) => b[1] - a[1]);

  const avversari = bilancioAvversari(partite, giocatoreId, { anno });
  const bestiaNera = avversari
    .filter((a) => a.partite >= 2 && a.perse > 0)
    .sort((a, b) => a.vinte / a.partite - b.vinte / b.partite || b.perse - a.perse)[0];

  let serie = 0;
  let serieVittorie = 0;
  for (const p of scelte) {
    serie = p.vincitoreId === giocatoreId ? serie + 1 : 0;
    serieVittorie = Math.max(serieVittorie, serie);
  }

  return {
    anno,
    giocatoreId,
    nome,
    statistiche,
    annoPrima: prima.partiteGiocate > 0 ? prima : undefined,
    metriInFila: statistiche.freccetteTotali * LUNGHEZZA_FRECCETTA_M,
    metriInVolo: statistiche.freccetteTotali * DISTANZA_OCHE_M,
    metriAPiedi: curiosita(partite, giocatoreId, { anno }).metri,
    meseMigliore: migliore && { mese: migliore.inizio.getMonth(), media: migliore.statistiche.media, partite: migliore.statistiche.partiteGiocate },
    meseConPiuPartite: piuGiocato && { mese: piuGiocato.inizio.getMonth(), partite: piuGiocato.statistiche.partiteGiocate },
    giornoPiuLungo: { data: giorno, partite: quante },
    primo180,
    bigFish: suoiTurni.filter((t) => t.chiusura && t.punteggio === 170).length,
    doppioPreferito: doppi.length ? { doppio: doppi[0][0], volte: doppi[0][1] } : undefined,
    rivale: avversari[0],
    bestiaNera,
    serieVittorie,
  };
}

/** AAAA-MM-GG nel fuso del telefono. */
function dataLocale(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
