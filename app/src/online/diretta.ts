import type { Freccetta } from '@dartcave/core';

/** Le freccette già segnate nel turno in corso. `revisione` è quella della stanza: dice di quale turno sono. */
export interface TiriInDiretta {
  revisione: number;
  freccette: Freccetta[];
}

/** Un messaggio arriva da un altro telefono: si accetta solo se ha la forma giusta. */
export function leggiTiri(dato: unknown): TiriInDiretta | null {
  if (typeof dato !== 'object' || dato === null) return null;
  const { revisione, freccette } = dato as Record<string, unknown>;
  if (!Number.isInteger(revisione) || !Array.isArray(freccette) || freccette.length > 3) return null;
  const lette = freccette.map(leggiFreccetta);
  return lette.every((f) => f !== null) ? { revisione: revisione as number, freccette: lette } : null;
}

function leggiFreccetta(dato: unknown): Freccetta | null {
  if (typeof dato !== 'object' || dato === null) return null;
  const { settore: s, moltiplicatore: m } = dato as Record<string, unknown>;
  const settore = Number.isInteger(s) && ((s as number) >= 0 && (s as number) <= 20 || s === 25);
  const moltiplicatore = m === 1 || (m === 2 && s !== 0) || (m === 3 && s !== 0 && s !== 25);
  return settore && moltiplicatore ? { settore: s, moltiplicatore: m } as Freccetta : null;
}
