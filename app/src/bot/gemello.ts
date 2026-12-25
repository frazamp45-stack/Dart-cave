import type { Partita } from '@dartcave/core';
import { partiteFiltrate, statisticheGiocatore, statisticheSimpatiche } from '@dartcave/stats';
import { NOME_GEMELLO, type Bot } from './livelli';

/** Contano le ultime partite, così il Gemello cresce (o cala) insieme al giocatore. */
const ULTIME = 20;

/**
 * Da dove parte chi ha giocato poco: un giocatore normale, che pesa come queste
 * freccette. Più partite ci sono, meno conta.
 */
const PARTENZA = { prime9: 42, pesoPrime9: 18, doppi: 0.12, pesoDoppi: 12 };

/** Misurati facendo giocare al bot 5.000 leg da 501 per riga: tremore, media delle prime 9, chiusure riuscite. */
const MISURE: [tremore: number, prime9: number, doppi: number][] = [
  [45, 27.2, 0.012], [35, 31.4, 0.019], [28, 34.6, 0.03], [23, 37.4, 0.043], [19, 39.9, 0.06], [16, 43.6, 0.082],
  [13.5, 48.1, 0.11], [11.5, 53.2, 0.139], [10, 59.6, 0.173], [8.5, 68, 0.209], [7, 79.8, 0.272], [6, 89.2, 0.315],
  [5, 100.7, 0.372], [4, 114, 0.453], [3, 129.9, 0.582], [2.5, 140, 0.672],
];

/** Il tremore che dà quel risultato, in proporzione tra una misura e l'altra. */
function tremorePer(valore: number, colonna: 1 | 2): number {
  const i = MISURE.findIndex((m) => m[colonna] >= valore);
  if (i === 0) return MISURE[0][0];
  if (i < 0) return MISURE[MISURE.length - 1][0];
  const [a, b] = [MISURE[i - 1], MISURE[i]];
  return a[0] + ((valore - a[colonna]) / (b[colonna] - a[colonna])) * (b[0] - a[0]);
}

export interface Gemello extends Bot {
  /** Partite da cui ha imparato. */
  partite: number;
  prime9: number;
  /** Chiusure riuscite (0–1). */
  doppi: number;
  doppioPreferito?: number;
}

/**
 * Il Gemello gioca con i numeri del giocatore: segna come le sue prime 9
 * freccette, chiude con la sua percentuale e cerca il suo doppio del cuore.
 */
export function creaGemello(partite: Partita[], giocatoreId: string): Gemello {
  const filtro = { avversari: 'tutti' } as const;
  const ultime = partiteFiltrate(partite, giocatoreId, filtro).sort((a, b) => b.creataIl.localeCompare(a.creataIl)).slice(0, ULTIME);
  const s = statisticheGiocatore(ultime, giocatoreId, filtro);
  const freccette9 = ultime.flatMap((p) => p.set.flatMap((x) => x.legs))
    .reduce((n, l) => n + l.turni.filter((t) => t.giocatoreId === giocatoreId).slice(0, 3).reduce((m, t) => m + t.freccetteLanciate, 0), 0);
  const media = (suo: number, peso: number, partenza: number, pesoPartenza: number) => (suo * peso + partenza * pesoPartenza) / (peso + pesoPartenza);
  const prime9 = media(s.mediaPrime9, freccette9, PARTENZA.prime9, PARTENZA.pesoPrime9);
  const doppi = media(s.percentualeChiusura ?? 0, s.freccetteAlDoppio, PARTENZA.doppi, PARTENZA.pesoDoppi);
  // Si conosce solo con i tiri inseriti freccetta per freccetta. Il bull non si prepara con un singolo.
  const cuore = Number(statisticheSimpatiche(ultime, giocatoreId, filtro).doppioDelCuore?.match(/^D(\d+)$/)?.[1]) || undefined;
  return {
    id: 'bot-gemello',
    nome: NOME_GEMELLO,
    partite: ultime.length,
    prime9,
    doppi,
    doppioPreferito: cuore,
    dati: {
      personaggio: 'gemello', grado: 4, tremore: tremorePer(prime9, 1), tremoreDoppi: tremorePer(doppi, 2),
      ...(cuore && { doppioPreferito: cuore }),
    },
  };
}
