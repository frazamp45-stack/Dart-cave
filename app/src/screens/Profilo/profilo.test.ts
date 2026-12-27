import { expect, it } from 'vitest';
import { aggiornaProfilo } from './profilo';

const audio = { nome: 'Voce', uri: 'file:///voce.mp3' };
const g = { id: 'a', nome: 'Fra', creatoIl: '2026-03-01', voce: { nome: audio }, canzoneIngresso: audio };
it('rinomina senza perdere ID, data o audio', () => {
  expect(aggiornaProfilo(g, ' Fra   Rossi ', ' Ace ', '#FFB020')).toEqual({
    ...g, nome: 'Fra Rossi', soprannome: 'Ace', colore: '#FFB020',
  });
});
it('rimuove il soprannome e rifiuta nomi vuoti', () => {
  expect(aggiornaProfilo({ ...g, soprannome: 'Ace' }, 'Fra', ' ', undefined).soprannome).toBeUndefined();
  expect(() => aggiornaProfilo(g, '  ', '', undefined)).toThrow();
});
