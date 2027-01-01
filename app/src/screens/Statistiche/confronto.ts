import type { Partita } from '@dartcave/core';
import { partiteFiltrate, statisticheGiocatore, testaATesta, type StatisticheGiocatore } from '@dartcave/stats';
import { decimali, percentuale } from '../../ui/numeri';

export interface RigaConfronto {
  voce: string;
  a: number;
  b: number;
  testoA: string;
  testoB: string;
}

const intero = (v?: number) => (v ? String(v) : '0');
const voci: [string, (s: StatisticheGiocatore) => number | undefined, (v?: number) => string][] = [
  ['Media', (s) => s.media, (v) => decimali(v ?? 0)],
  ['Prime 9', (s) => s.mediaPrime9, (v) => decimali(v ?? 0)],
  ['Al doppio', (s) => s.percentualeChiusura, (v) => percentuale(v)],
  ['180', (s) => s.centottanta, intero],
  ['Da 140 a 179', (s) => s.piu140, intero],
  ['Chiusura più alta', (s) => s.chiusuraMigliore, intero],
  ['Leg vinti', (s) => s.legVinti, intero],
];

/** Due giocatori uno accanto all'altro, contando solo le sfide tra loro. Le partite sono già quelle dei filtri. */
export function confronto(partite: Partita[], a: string, b: string) {
  const sfide = partiteFiltrate(partite, a, { avversarioId: b });
  const sa = statisticheGiocatore(sfide, a);
  const sb = statisticheGiocatore(sfide, b);
  const { vinteA, vinteB, ultime } = testaATesta(sfide, a, b);
  const righe = voci.map(([voce, valore, scrivi]): RigaConfronto => ({
    voce, a: valore(sa) ?? 0, b: valore(sb) ?? 0, testoA: scrivi(valore(sa)), testoB: scrivi(valore(sb)),
  }));
  return { vinteA, vinteB, righe, ultime: ultime.map((id) => (id === a ? 'V' as const : 'P' as const)) };
}
