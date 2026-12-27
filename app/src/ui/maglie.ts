import type { Giocatore } from '@dartcave/core';
import { disegni } from './disegni';
import { coloriSecondi, mescola, testoSu } from './tema';

export type DatiMaglia = NonNullable<Giocatore['maglia']>;

const BIANCO = '#F7F3EC';
const NERO = '#17171A';

/** Solo disegni e colori che esistono: i dati possono arrivare da un altro telefono o da una versione più nuova. */
export function magliaValida(m: unknown): DatiMaglia | undefined {
  const { disegno, secondo } = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
  if (typeof disegno !== 'string' || !Object.hasOwn(disegni, disegno) || disegno === 'unita') return undefined;
  return typeof secondo === 'string' && coloriSecondi.includes(secondo) ? { disegno, secondo } : undefined;
}

/** Il secondo colore, se non se n'è scelto uno o se è uguale al primo: quello che si vede di più. */
export const secondoPer = (colore: string) => (testoSu(colore) === '#FFFFFF' ? BIANCO : NERO);

/**
 * I colori della maglia dietro ai punti: quelli scelti, oppure a luci spente
 * per chi non tira. Sopra si scrive in bianco con il bordo (`TestoBordato`).
 */
export function magliaInScheda(colore: string, { disegno, secondo }: DatiMaglia, attiva = true) {
  const altro = secondo === colore ? secondoPer(colore) : secondo;
  const spegni = (c: string) => (attiva ? c : mescola(c, '#0F0C0A', 0.62));
  return { colore: spegni(colore), secondo: spegni(altro), disegno };
}
