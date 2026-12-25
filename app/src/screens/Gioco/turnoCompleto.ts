import { valoreFreccetta, type Freccetta } from '@dartcave/core';

/** Il turno finisce dopo 3 freccette, con un bust (sotto 2) o con la chiusura. */
export function turnoCompleto(freccette: Freccetta[], prima: number): boolean {
  return freccette.length === 3 || prima - freccette.reduce((n, f) => n + valoreFreccetta(f), 0) < 2;
}
