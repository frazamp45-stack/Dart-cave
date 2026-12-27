import type { Giocatore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { leggiVisto, profiloOnline } from './profili';

const base = { creatoIl: '' };
const io: Giocatore = { ...base, id: '1', nome: 'Francesco', soprannome: 'Bulletpruf', colore: '#E0480B', mio: { online: { utente: 'u1', nome: 'Francesco' } } };
const alessio: Giocatore = { ...base, id: '2', nome: 'Alessio', soprannome: 'Barato', colore: '#2F6BFF' };

it('di un amico tiene solo i dati validi', () => {
  expect(leggiVisto({ versione: '1.6.2', colore: '#2F6BFF', soprannome: ' Barato\n' })).toEqual({ versione: '1.6.2', colore: '#2F6BFF', soprannome: 'Barato' });
  expect(leggiVisto({ versione: 'x', colore: 'red', soprannome: 3 })).toEqual({});
  expect(leggiVisto({ soprannome: 'x'.repeat(99) }).soprannome).toHaveLength(28);
  expect(leggiVisto(null)).toEqual({});
});

it('io ho il mio Profilo anche con un altro nome online', () => {
  expect(profiloOnline({ id: 'u1', nome: 'Pippo' }, [io, alessio], {})).toEqual({ io: true, locale: io, colore: io.colore, soprannome: 'Bulletpruf' });
});

it('un amico ha quello che ha scelto lui, altrimenti quello di questo telefono', () => {
  const g = { id: 'u2', nome: 'Alessio' };
  expect(profiloOnline(g, [io, alessio], {})).toMatchObject({ io: false, locale: alessio, colore: '#2F6BFF', soprannome: 'Barato' });
  expect(profiloOnline(g, [io, alessio], { u2: { colore: '#7A35E8' } })).toMatchObject({ colore: '#7A35E8', soprannome: 'Barato' });
  // Un altro Francesco non sono io.
  expect(profiloOnline({ id: 'u3', nome: 'Francesco' }, [io, alessio], {}).locale).toBeUndefined();
});

it('maglia e sponsor di un amico arrivano fin qui, e i suoi vincono su quelli segnati su questo telefono', () => {
  const sponsor = { marchio: 'fuorimuro', principale: 'leg-perso', altri: ['mollica', 'mezzanotte', 'tre-punte'] };
  const maglia = { disegno: 'fiamme', secondo: '#17171A' };
  const visto = leggiVisto({ versione: '1.6.2', colore: '#2F6BFF', maglia, sponsor });
  const suoiQui = { ...sponsor, principale: 'il-triplo-uno' };
  expect(profiloOnline({ id: 'u2', nome: 'Alessio' }, [io, { ...alessio, sponsor: suoiQui }], { u2: visto })).toMatchObject({ maglia, sponsor });
  // Finché non si è visto valgono quelli di qui.
  expect(profiloOnline({ id: 'u2', nome: 'Alessio' }, [io, { ...alessio, sponsor: suoiQui }], {}).sponsor).toEqual(suoiQui);
  expect(leggiVisto({ sponsor: { ...sponsor, marchio: 'inventato' } })).toEqual({});
});
