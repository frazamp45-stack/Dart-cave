import { creaPartita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { filtra } from './filtra';

it('cerca il nome storico e combina stato e ricerca senza cambiare ordine', () => {
  const partita = creaPartita({ id: '1', giocatori: [{ id: 'g', nome: 'Alessio' }],
    impostazioni: { punteggioIniziale: 301, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } });
  const righe = [partita, { ...partita, id: '2', stato: 'abbandonata' as const }];
  expect(filtra(righe, 'tutte', ' ALE ')).toEqual(righe);
  expect(filtra(righe, 'abbandonata', 'ssio')).toEqual([righe[1]]);
  expect(filtra(righe, 'finita', '')).toEqual([]);
});
