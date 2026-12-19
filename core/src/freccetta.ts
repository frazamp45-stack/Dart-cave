import type { Freccetta } from './types';

/** Punti di una freccetta. Fuori = 0, bull = 25, doppio bull = 50. */
export function valoreFreccetta(f: Freccetta): number {
  return f.settore * f.moltiplicatore;
}

/** Vale come doppio per chiudere (anche il doppio bull). */
export function eDoppio(f: Freccetta): boolean {
  return f.settore !== 0 && f.moltiplicatore === 2;
}

/** Combinazione possibile su un bersaglio vero (niente triplo bull). */
export function eValida(f: Freccetta): boolean {
  if (f.settore === 0) return f.moltiplicatore === 1;
  if (f.settore === 25) return f.moltiplicatore !== 3;
  return true;
}

/** Testo breve stile tabellone: "T20", "D16", "S5", "BULL", "25", "MISS". */
export function etichettaFreccetta(f: Freccetta): string {
  if (f.settore === 0) return 'MISS';
  if (f.settore === 25) return f.moltiplicatore === 2 ? 'BULL' : '25';
  return `${['S', 'D', 'T'][f.moltiplicatore - 1]}${f.settore}`;
}
