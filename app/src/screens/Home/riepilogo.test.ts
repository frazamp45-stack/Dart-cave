import { creaPartita, registraTurno } from '@dartcave/core';
import { expect, it } from 'vitest';
import { riepilogo } from './riepilogo';

const base = creaPartita({
  id: 'a',
  impostazioni: { punteggioIniziale: 301, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
  giocatori: [{ id: '1', nome: 'Fra' }, { id: '2', nome: 'Alex' }],
});

it('mostra solo le partite locali riprendibili e conserva ordine e ID', () => {
  const dati = riepilogo([
    { ...base, id: 'online', origine: 'online' },
    { ...base, id: 'chiusa', stato: 'finita' },
    { ...base, id: 'b' }, base, { ...base, id: 'stop', stato: 'abbandonata' },
    { ...base, id: 'vecchia', stato: 'finita' },
  ]);
  expect(dati.aperte.map((p) => p.id)).toEqual(['b', 'a']);
  expect(dati.ultima?.id).toBe('chiusa');
});

it('mette in cima la partita giocata per ultima, se è ancora in corso', () => {
  const partite = [{ ...base, id: 'c' }, { ...base, id: 'b' }, base];
  expect(riepilogo(partite, 'b').aperte.map((p) => p.id)).toEqual(['b', 'c', 'a']);
  expect(riepilogo(partite, 'finita').aperte.map((p) => p.id)).toEqual(['c', 'b', 'a']);
});

it('riporta i punti e il turno dal motore dopo un tiro', () => {
  const p = registraTurno(base, { tipo: 'totale', punteggio: 60 });
  expect(riepilogo([p]).aperte[0]).toMatchObject({
    formato: 301, set: 1, leg: 1,
    giocatori: [{ nome: 'Fra', punti: 241, attivo: false }, { nome: 'Alex', punti: 301, attivo: true }],
  });
});

it('gestisce il primo avvio senza inventare partite', () => {
  expect(riepilogo([])).toEqual({ aperte: [], ultima: undefined, quante: 0 });
});
