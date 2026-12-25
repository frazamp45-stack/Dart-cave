import type { Leg, Partita, PunteggioIniziale, Turno } from '@dartcave/core';
import { mediaTreFreccette } from './partita';

export interface FiltroStatistiche {
  /** Solo le partite iniziate in quest'anno (es. 2026). */
  anno?: number;
  /** Solo le partite da 501, 301 o 170. */
  punteggioIniziale?: PunteggioIniziale;
  /** Solo le partite contro questo giocatore. */
  avversarioId?: string;
  /** Le partite contro i bot sono allenamento: restano fuori, a meno di chiederle con 'bot' (solo quelle) o 'tutti'. */
  avversari?: 'persone' | 'bot' | 'tutti';
  /** Solo le partite iniziate da questa data (inclusa)... */
  da?: Date;
  /** ...fino a questa data (esclusa). */
  a?: Date;
}

export interface StatisticheGiocatore {
  partiteGiocate: number;
  partiteVinte: number;
  partitePerse: number;
  /** 0–1, undefined se nessuna partita. */
  percentualeVittorie?: number;
  legGiocati: number;
  legVinti: number;
  /** Media a 3 freccette su tutti i turni. */
  media: number;
  /** Media delle prime 9 freccette (primi 3 turni) di ogni leg. */
  mediaPrime9: number;
  /** Chiusure riuscite / freccette tirate al doppio (0–1). */
  percentualeChiusura?: number;
  freccetteAlDoppio: number;
  centottanta: number;
  /** Turni da 140 a 179. */
  piu140: number;
  /** Turni da 100 a 139. */
  piu100: number;
  /** Chiusure da 100 in su. */
  chiusureDa100: number;
  chiusuraMigliore: number;
  turnoMigliore: number;
  /** Meno freccette usate per vincere un leg (undefined se nessun leg vinto). */
  legMigliore?: number;
  freccetteTotali: number;
  /**
   * Quante volte ha chiuso su ogni doppio, es. { D20: 4, D16: 2, BULL: 1 }.
   * Solo per i turni inseriti freccetta per freccetta.
   */
  chiusurePerDoppio: Record<string, number>;
}

/** Partite finite che rispettano il filtro e in cui c'era il giocatore. */
export function partiteFiltrate(partite: Partita[], giocatoreId: string, f: FiltroStatistiche = {}): Partita[] {
  return partite.filter(
    (p) =>
      p.stato === 'finita' &&
      (f.avversari === 'tutti' || p.giocatori.some((g) => g.bot) === (f.avversari === 'bot')) &&
      p.giocatori.some((g) => g.id === giocatoreId) &&
      (f.anno === undefined || new Date(p.creataIl).getFullYear() === f.anno) &&
      (f.punteggioIniziale === undefined || p.impostazioni.punteggioIniziale === f.punteggioIniziale) &&
      (f.avversarioId === undefined || p.giocatori.some((g) => g.id === f.avversarioId)) &&
      (f.da === undefined || new Date(p.creataIl) >= f.da) &&
      (f.a === undefined || new Date(p.creataIl) < f.a),
  );
}

/** Tutte le statistiche di un giocatore (globali, o filtrate per anno, tipo di partita o avversario). */
export function statisticheGiocatore(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche = {}): StatisticheGiocatore {
  const scelte = partiteFiltrate(partite, giocatoreId, filtro);
  const legs: Leg[] = scelte.flatMap((p) => p.set.flatMap((s) => s.legs)).filter((l) => l.turni.length > 0);
  const turni: Turno[] = legs.flatMap((l) => l.turni).filter((t) => t.giocatoreId === giocatoreId);
  const prime9 = legs.flatMap((l) => l.turni.filter((t) => t.giocatoreId === giocatoreId).slice(0, 3));
  const chiusure = turni.filter((t) => t.chiusura);
  const alDoppio = turni.reduce((n, t) => n + (t.freccetteAlDoppio ?? 0), 0);
  const vinte = scelte.filter((p) => p.vincitoreId === giocatoreId).length;
  const legVinti = legs.filter((l) => l.vincitoreId === giocatoreId);

  const chiusurePerDoppio: Record<string, number> = {};
  for (const t of chiusure) {
    const ultima = t.freccette?.[t.freccette.length - 1];
    if (!ultima) continue;
    const nome = ultima.settore === 25 ? 'BULL' : `D${ultima.settore}`;
    chiusurePerDoppio[nome] = (chiusurePerDoppio[nome] ?? 0) + 1;
  }

  const freccetteLeg = (l: Leg) => l.turni.filter((t) => t.giocatoreId === giocatoreId).reduce((n, t) => n + t.freccetteLanciate, 0);

  return {
    partiteGiocate: scelte.length,
    partiteVinte: vinte,
    partitePerse: scelte.length - vinte,
    percentualeVittorie: scelte.length ? vinte / scelte.length : undefined,
    legGiocati: legs.filter((l) => l.vincitoreId !== undefined).length,
    legVinti: legVinti.length,
    media: mediaTreFreccette(turni),
    mediaPrime9: mediaTreFreccette(prime9),
    percentualeChiusura: alDoppio ? chiusure.length / alDoppio : undefined,
    freccetteAlDoppio: alDoppio,
    centottanta: turni.filter((t) => t.punteggio === 180).length,
    piu140: turni.filter((t) => t.punteggio >= 140 && t.punteggio < 180).length,
    piu100: turni.filter((t) => t.punteggio >= 100 && t.punteggio < 140).length,
    chiusureDa100: chiusure.filter((t) => t.punteggio >= 100).length,
    chiusuraMigliore: Math.max(0, ...chiusure.map((t) => t.punteggio)),
    turnoMigliore: Math.max(0, ...turni.map((t) => t.punteggio)),
    legMigliore: legVinti.length ? Math.min(...legVinti.map(freccetteLeg)) : undefined,
    freccetteTotali: turni.reduce((n, t) => n + t.freccetteLanciate, 0),
    chiusurePerDoppio,
  };
}

/** Gli anni in cui il giocatore ha partite finite, dal più recente. */
export function anniGiocati(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche = {}): number[] {
  const anni = new Set(partiteFiltrate(partite, giocatoreId, filtro).map((p) => new Date(p.creataIl).getFullYear()));
  return [...anni].sort((a, b) => b - a);
}

export interface Avversario {
  id: string;
  nome: string;
  partite: number;
  vinte: number;
  perse: number;
}

/** Bilancio contro ogni avversario (testa a testa), dal più affrontato. */
export function bilancioAvversari(partite: Partita[], giocatoreId: string, filtro: Omit<FiltroStatistiche, 'avversarioId'> = {}): Avversario[] {
  const mappa = new Map<string, Avversario>();
  for (const p of partiteFiltrate(partite, giocatoreId, filtro)) {
    for (const g of p.giocatori) {
      if (g.id === giocatoreId) continue;
      const a = mappa.get(g.id) ?? { id: g.id, nome: g.nome, partite: 0, vinte: 0, perse: 0 };
      a.partite++;
      if (p.vincitoreId === giocatoreId) a.vinte++;
      else if (p.vincitoreId === g.id) a.perse++;
      mappa.set(g.id, a);
    }
  }
  return [...mappa.values()].sort((a, b) => b.partite - a.partite);
}

export interface TestaATesta {
  partite: number;
  vinteA: number;
  vinteB: number;
  /** Media a 3 freccette di ognuno, solo nelle sfide tra i due. */
  mediaA: number;
  mediaB: number;
  /** Vincitore delle ultime sfide (id), dalla più recente; massimo 5. */
  ultime: string[];
}

/** I precedenti tra due giocatori: vittorie, medie e ultimi risultati. */
export function testaATesta(partite: Partita[], aId: string, bId: string): TestaATesta {
  const scelte = partiteFiltrate(partite, aId, { avversarioId: bId }).sort((x, y) => y.creataIl.localeCompare(x.creataIl));
  const a = statisticheGiocatore(partite, aId, { avversarioId: bId });
  const b = statisticheGiocatore(partite, bId, { avversarioId: aId });
  return {
    partite: scelte.length,
    vinteA: scelte.filter((p) => p.vincitoreId === aId).length,
    vinteB: scelte.filter((p) => p.vincitoreId === bId).length,
    mediaA: a.media,
    mediaB: b.media,
    ultime: scelte
      .map((p) => p.vincitoreId)
      .filter((v): v is string => !!v)
      .slice(0, 5),
  };
}
