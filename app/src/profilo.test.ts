import type { Giocatore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { adotta, allineamento, collega, nomeInPartita, nomeOnline, soprannomeAccanto } from './profilo';

const g: Giocatore = { id: 'a', nome: 'Francesco', soprannome: 'Bulletpruf', creatoIl: '', mio: {} };

it('usa il soprannome solo se scelto e se c’è', () => {
  expect(nomeInPartita(g)).toBe('Francesco');
  expect(nomeInPartita({ ...g, mio: { colSoprannome: true } })).toBe('Bulletpruf');
  expect(nomeInPartita({ ...g, soprannome: undefined, mio: { colSoprannome: true } })).toBe('Francesco');
  expect(soprannomeAccanto('bulletpruf', 'Bulletpruf')).toBeUndefined();
  expect(soprannomeAccanto('Francesco', 'Bulletpruf')).toBe('Bulletpruf');
});

it('la prima volta chiede quale nome tenere, poi manda solo i cambi', () => {
  expect(allineamento(g, 'u', 'Francesco')).toBe('collega');
  expect(allineamento(g, 'u', 'Fra')).toBe('chiedi');
  const collegato = collega(g, 'u');
  expect(allineamento(collegato, 'u', 'Francesco')).toBe('niente');
  // Cambiato da un altro telefono: qui non si tocca niente.
  expect(allineamento(collegato, 'u', 'Fra')).toBe('niente');
  expect(allineamento({ ...collegato, nome: 'Franz' }, 'u', 'Francesco')).toBe('manda');
  expect(allineamento(collegato, 'altro', 'Fra')).toBe('chiedi');
});

it('tenendo il nome online, il Profilo prende quello', () => {
  const fra = adotta({ ...g, mio: { colSoprannome: true } }, 'Fra', 'u');
  expect([fra.nome, fra.soprannome, nomeInPartita(fra)]).toEqual(['Fra', 'Bulletpruf', 'Fra']);
  const soprannome = adotta(g, 'Bulletpruf', 'u');
  expect([soprannome.nome, nomeInPartita(soprannome)]).toEqual(['Francesco', 'Bulletpruf']);
  for (const x of [fra, soprannome]) expect(allineamento(x, 'u', nomeInPartita(x))).toBe('niente');
});

it('rispetta il limite del server', () => {
  expect(nomeOnline({ ...g, nome: 'x'.repeat(40) })).toHaveLength(28);
});
