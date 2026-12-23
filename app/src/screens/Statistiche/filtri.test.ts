import { creaPartita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { intervallo, partecipanti } from './filtri';

it('il mese di dicembre termina a gennaio dell’anno successivo', () => {
  expect(intervallo('Mese', 2026, 11)).toEqual({ da: new Date(2026, 11, 1), a: new Date(2027, 0, 1) });
  expect(intervallo('Anno', 2026, 0)).toEqual({ anno: 2026 });
  expect(intervallo('Sempre', 2026, 0)).toEqual({});
});

it('mantiene i profili storici per ID e preferisce i nomi aggiornati', () => {
  const p = creaPartita({ id: 'p', giocatori: [{ id: '1', nome: 'F' }, { id: '2', nome: 'Alex' }],
    impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } });
  const nomi = partecipanti([{ id: '1', nome: 'Fra' }], [{ ...p, stato: 'finita' }]);
  expect([...nomi]).toEqual([['1', 'Fra'], ['2', 'Alex']]);
  expect(partecipanti([], [p]).size).toBe(0);
});
