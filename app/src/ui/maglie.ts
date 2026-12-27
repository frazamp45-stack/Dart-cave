import type { Giocatore } from '@dartcave/core';
import { disegni } from './disegni';
import { coloriSecondi, contrasto, mescola, testoSu } from './tema';

export type DatiMaglia = NonNullable<Giocatore['maglia']>;

const CHIARO = '#FFFFFF';
const SCURO = '#17171A';
const SPENTO = '#0F0C0A';
/** Sotto questo contrasto i numeri della partita non si leggono bene da lontano. */
export const CONTRASTO_MINIMO = 4;

/** Solo disegni e colori che esistono: i dati possono arrivare da un altro telefono o da una versione più nuova. */
export function magliaValida(m: unknown): DatiMaglia | undefined {
  const { disegno, secondo } = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
  if (typeof disegno !== 'string' || !Object.hasOwn(disegni, disegno) || disegno === 'unita') return undefined;
  return typeof secondo === 'string' && coloriSecondi.includes(secondo) ? { disegno, secondo } : undefined;
}

/**
 * La maglia dietro ai punti. Il testo è bianco o nero, quello che si legge
 * meglio su tutti e due i colori; se non basta, il secondo colore si avvicina
 * al primo quanto serve. Chi non tira ha la stessa maglia, a luci spente.
 */
export function magliaInScheda(colore: string, maglia: DatiMaglia, attiva: boolean) {
  const secondo = maglia.secondo === colore ? (testoSu(colore) === CHIARO ? '#F7F3EC' : SCURO) : maglia.secondo;
  if (!attiva) return { colore: mescola(colore, SPENTO, 0.62), secondo: mescola(secondo, SPENTO, 0.62), testo: CHIARO };
  const peggiore = (t: string) => Math.min(contrasto(t, colore), contrasto(t, secondo));
  const sulPrimo = [CHIARO, SCURO].filter((t) => contrasto(t, colore) >= CONTRASTO_MINIMO);
  const testo = sulPrimo.sort((a, b) => peggiore(b) - peggiore(a))[0];
  let adatto = secondo;
  for (let q = 0.95; contrasto(testo, adatto) < CONTRASTO_MINIMO && q > 0; q -= 0.05) adatto = mescola(colore, secondo, q);
  return { colore, secondo: adatto, testo };
}
