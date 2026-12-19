import type { Partita, Turno } from '@dartcave/core';

/** Tutti i turni di una partita, in ordine. */
export function turniPartita(p: Partita): Turno[] {
  return p.set.flatMap((s) => s.legs.flatMap((l) => l.turni));
}

/** Media a 3 freccette: punti / freccette × 3. I bust contano come 0 punti. */
export function mediaTreFreccette(turni: Turno[]): number {
  const freccette = turni.reduce((n, t) => n + t.freccetteLanciate, 0);
  if (freccette === 0) return 0;
  return (turni.reduce((n, t) => n + t.punteggio, 0) / freccette) * 3;
}

export interface RiepilogoGiocatore {
  giocatoreId: string;
  media: number;
  freccette: number;
  legVinti: number;
  setVinti: number;
  turnoMigliore: number;
  chiusuraMigliore: number;
  centottanta: number;
  /** Chiusure riuscite / freccette tirate al doppio (0–1), undefined se nessuna. */
  percentualeDoppi?: number;
}

/** Numeri principali di ogni giocatore in una partita. */
export function riepilogoPartita(p: Partita): RiepilogoGiocatore[] {
  const tutti = turniPartita(p);
  return p.giocatori.map((g) => {
    const turni = tutti.filter((t) => t.giocatoreId === g.id);
    const chiusure = turni.filter((t) => t.chiusura);
    const alDoppio = turni.reduce((n, t) => n + (t.freccetteAlDoppio ?? 0), 0);
    return {
      giocatoreId: g.id,
      media: mediaTreFreccette(turni),
      freccette: turni.reduce((n, t) => n + t.freccetteLanciate, 0),
      legVinti: p.set.reduce((n, s) => n + s.legs.filter((l) => l.vincitoreId === g.id).length, 0),
      setVinti: p.set.filter((s) => s.vincitoreId === g.id).length,
      turnoMigliore: Math.max(0, ...turni.map((t) => t.punteggio)),
      chiusuraMigliore: Math.max(0, ...chiusure.map((t) => t.punteggio)),
      centottanta: turni.filter((t) => t.punteggio === 180).length,
      percentualeDoppi: alDoppio > 0 ? chiusure.length / alDoppio : undefined,
    };
  });
}
