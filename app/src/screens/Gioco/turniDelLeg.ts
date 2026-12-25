import type { Leg, Turno } from '@dartcave/core';

/** Un giro: il turno di ogni giocatore, nell'ordine delle schede. `attesa` = deve ancora tirare. */
export interface Giro {
  numero: number;
  turni: (Turno | 'attesa')[];
}

/**
 * I giri del leg fino a quello in corso, che c'è sempre finché il leg non è
 * chiuso: chi non ha ancora tirato è in `attesa`.
 */
export function turniDelLeg(leg: Leg, giocatori: string[]): Giro[] {
  const suoi = giocatori.map((id) => leg.turni.filter((t) => t.giocatoreId === id));
  const interi = Math.min(...suoi.map((t) => t.length));
  const quanti = leg.vincitoreId ? Math.max(...suoi.map((t) => t.length)) : interi + 1;
  return Array.from({ length: quanti }, (_, i) => ({ numero: i + 1, turni: suoi.map((t) => t[i] ?? 'attesa') }));
}
