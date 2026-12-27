import type { Giocatore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { allineaGruppo, aspettoDi, confrontaMio, doppioni, firma, prendiMio, type Aspetto } from './profili';

const base = { creatoIl: '' };
const io: Giocatore = { ...base, id: '1', nome: 'Francesco', colore: '#E0480B', mio: { online: { utente: 'u1', nome: 'Francesco' } } };
const alessio: Giocatore = { ...base, id: '2', nome: 'Alessio', colore: '#2F6BFF', canzoneIngresso: { nome: 'x', uri: 'y' } };
const sponsor = { marchio: 'fuorimuro', principale: 'leg-perso', altri: ['mollica', 'mezzanotte', 'tre-punte'] };
const suo: Aspetto = { nome: 'Alessio', soprannome: 'Barato', colSoprannome: true, colore: '#7A35E8', maglia: { disegno: 'fiamme', secondo: '#17171A' }, sponsor };

it('chi ha lo stesso nome si collega e tiene id e audio, ma prende il suo aspetto', () => {
  const { salva, dubbi } = allineaGruppo([io, alessio], [{ id: 'u2', nome: 'Barato', aspetto: suo }], true);
  expect(dubbi).toEqual([]);
  expect(salva).toEqual([expect.objectContaining({ id: '2', canzoneIngresso: alessio.canzoneIngresso, colore: '#7A35E8', soprannome: 'Barato', maglia: suo.maglia, sponsor, amico: { utente: 'u2', colSoprannome: true } })]);
  // Al giro dopo non c'è più niente da scrivere.
  expect(allineaGruppo([io, salva[0]], [{ id: 'u2', nome: 'Barato', aspetto: suo }], true).salva).toEqual([]);
});

it('un nome solo simile si chiede, uno nuovo entra da solo', () => {
  const { salva, dubbi } = allineaGruppo([io, alessio], [{ id: 'u2', nome: 'Ale' }, { id: 'u3', nome: 'Michele' }], false);
  expect(dubbi).toEqual([{ persona: { id: 'u2', nome: 'Ale' }, giocatore: alessio }]);
  expect(salva).toEqual([expect.objectContaining({ id: 'u3', nome: 'Michele', amico: { utente: 'u3' } })]);
});

it('il mio giocatore non diventa mai un amico con lo stesso nome', () => {
  const { salva } = allineaGruppo([io], [{ id: 'u9', nome: 'Francesco' }], true);
  expect(salva.map((g) => g.id)).toEqual(['u9']);
});

it('chi esce dal gruppo resta come giocatore di qui, ma solo se l’elenco è completo', () => {
  const amico = { ...alessio, amico: { utente: 'u2' } };
  expect(allineaGruppo([io, amico], [], false).salva).toEqual([]);
  expect(allineaGruppo([io, amico], [], true).salva).toEqual([alessio]);
});

it('Profilo: vince chi è cambiato dall’ultima volta, su un telefono nuovo il server', () => {
  const server: Aspetto = { ...aspettoDi(io), colore: '#7A35E8', sponsor };
  expect(confrontaMio(io, undefined)).toBe('manda');
  expect(confrontaMio(io, server)).toBe('prendi');
  const preso = prendiMio(io, 'u1', 'Francesco', server);
  expect(preso).toMatchObject({ id: '1', colore: '#7A35E8', sponsor });
  expect(confrontaMio(preso, server)).toBe('niente');
  expect(confrontaMio({ ...preso, colore: '#E0480B' }, server)).toBe('manda');
  expect(confrontaMio(preso, { ...server, soprannome: 'Bulletpruf' })).toBe('prendi');
  // Il server ridà gli stessi campi in un altro ordine.
  expect(firma({ sponsor, colore: server.colore, nome: server.nome })).toBe(preso.mio!.online!.aspetto);
});

it('lo stesso account su due giocatori: resta il mio, o il primo', () => {
  const amico = (id: string, utente: string) => ({ ...alessio, id, amico: { utente } });
  expect(doppioni([amico('a', 'u2'), amico('b', 'u2'), amico('c', 'u1'), io])).toEqual([{ via: 'b', resta: 'a' }, { via: 'c', resta: '1' }]);
});
