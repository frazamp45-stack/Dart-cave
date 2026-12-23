import type { Partita, StatoPartita } from '@dartcave/core';

export function filtra(partite: Partita[], stato: StatoPartita | 'tutte', cerca: string) {
  const chiave = cerca.trim().toLocaleLowerCase('it');
  return partite.filter((p) => (stato === 'tutte' || p.stato === stato)
    && (!chiave || p.giocatori.some((g) => g.nome.toLocaleLowerCase('it').includes(chiave))));
}
