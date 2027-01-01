import { creaPartita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { conAltriId, daRicordare, filtroDi, nomePeriodo, partecipanti, periodi, ricordato } from './filtri';

const p = creaPartita({ id: 'p', giocatori: [{ id: '1', nome: 'F' }, { id: '2', nome: 'Alex' }],
  impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } });

it('il mese di dicembre termina a gennaio dell’anno successivo', () => {
  expect(filtroDi('2026-12', 'tutti')).toEqual({ da: new Date(2026, 11, 1), a: new Date(2027, 0, 1) });
  expect(filtroDi('2026', 501)).toEqual({ anno: 2026, punteggioIniziale: 501 });
  expect(filtroDi('sempre', 'tutti')).toEqual({});
});

it('propone il mese di oggi e quelli giocati, dal più recente', () => {
  const finite = [new Date(2026, 8, 3), new Date(2025, 11, 30), new Date(2026, 8, 9)]
    .map((d) => ({ ...p, stato: 'finita' as const, creataIl: d.toISOString() }));
  const elenco = periodi(finite, new Date(2026, 11, 27));
  expect(elenco).toEqual(['2026-12', '2026-09', '2025-12', '2026', '2025', 'sempre']);
  expect(elenco.map(nomePeriodo)).toEqual(['Dicembre 2026', 'Settembre 2026', 'Dicembre 2025', 'Anno 2026', 'Anno 2025', 'Sempre']);
});

it('mantiene i profili storici per ID e preferisce i nomi aggiornati', () => {
  const nomi = partecipanti([{ id: '1', nome: 'Fra' }], [{ ...p, stato: 'finita' }]);
  expect([...nomi]).toEqual([['1', 'Fra'], ['2', 'Alex']]);
  expect(partecipanti([], [p]).size).toBe(0);
});

it('ricorda il periodo scelto, e il mese in corso segue il calendario', () => {
  const dicembre = new Date(2026, 11, 27);
  const gennaio = new Date(2027, 0, 2);
  const dopo = (periodo: string) => ricordato(daRicordare(periodo, dicembre), gennaio);
  expect(['sempre', '2026-10', '2025', '2026-12', '2026'].map(dopo)).toEqual(['sempre', '2026-10', '2025', '2027-01', '2027']);
  expect([null, '', '2026-13', 'boh'].map((t) => ricordato(t, gennaio))).toEqual([undefined, undefined, undefined, undefined]);
});

it('riscrive le partite con gli ID dell’altra parte, solo se ci sono tutti', () => {
  const finita = { ...p, stato: 'finita' as const, vincitoreId: '2' };
  const [q] = conAltriId([finita], new Map([['1', 'A'], ['2', 'B']]));
  expect([q.giocatori.map((g) => g.id), q.vincitoreId]).toEqual([['A', 'B'], 'B']);
  expect(conAltriId([finita], new Map([['1', 'A']]))).toEqual([]);
});
