import type { GiocatorePartita, Partita } from '@dartcave/core';
import { inizioPeriodo, periodoSuccessivo, type FiltroStatistiche } from '@dartcave/stats';

export type Periodo = 'Mese' | 'Anno' | 'Sempre';

export function intervallo(periodo: Periodo, anno: number, mese: number): FiltroStatistiche {
  if (periodo === 'Sempre') return {};
  if (periodo === 'Anno') return { anno };
  const da = inizioPeriodo(new Date(anno, mese, 1), 'mese');
  return { da, a: periodoSuccessivo(da, 'mese') };
}

// I profili attivi hanno precedenza. Per i profili eliminati vale l'ultimo nome salvato.
export function partecipanti(profili: GiocatorePartita[], partite: Partita[]) {
  const nomi = new Map(profili.map((g) => [g.id, g.nome]));
  for (const p of partite) {
    if (p.stato !== 'finita') continue;
    for (const g of p.giocatori) if (!g.bot && !nomi.has(g.id)) nomi.set(g.id, g.nome);
  }
  return nomi;
}
