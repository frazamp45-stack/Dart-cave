import { it, expect } from 'vitest';
import { daSalvare, daVisualizzare, prepara } from './prepara';

const profili = ['Fra', 'Alex'].map((nome) => ({ id: nome, nome, creatoIl: '', soprannome: 'Nick' }));
const regole = { punteggioIniziale: 170, legPerSet: 3, setPerPartita: 1, formatoScelto: 'primoA' } as const;

it('salva solo ID e nomi dei profili in ordine di selezione', () => {
  const p = prepara(profili, ['Alex', 'Fra'], regole);
  expect(p.giocatori).toEqual([{ id: 'Alex', nome: 'Alex' }, { id: 'Fra', nome: 'Fra' }]);
  expect(p.stato).toBe('in_corso');
  expect(p.impostazioni).toEqual(regole);
});

it('col soprannome scelto nel Profilo, in partita c’è quello', () => {
  const io = { ...profili[0], mio: { colSoprannome: true } };
  expect(prepara([io, profili[1]], ['Fra', 'Alex'], regole).giocatori.map((g) => g.nome)).toEqual(['Nick', 'Alex']);
});

it('blocca profili mancanti e ripetuti', () => {
  for (const ids of [[], ['A'], ['Fra', 'Fra']]) expect(() => prepara(profili, ids, regole)).toThrow();
});

it('conserva le vittorie necessarie cambiando formato', () => {
  expect(daVisualizzare(3, 'alMeglioDi')).toBe(5);
  expect(daSalvare(5, 'alMeglioDi')).toBe(3);
  expect(daSalvare(5, 'primoA')).toBe(5);
});
