import { expect, it } from 'vitest';
import { statoPartita } from '@dartcave/core';
import { transizione, type Stanza } from './gioco';

const stanza: Stanza = {
  id: 'stanza', host: 'ale', ospite: 'fra', fase: 'invito', revisione: 0,
  punti: 170, leg: 1, set_vittoria: 1, partita: null, aggiornata: '',
};
const invito = { id: stanza.id, azione: 'accetta', revisione: 0 } as const;
const nomi = { ale: 'Alessio', fra: 'Fra' };
function partita(): Stanza {
  const cambio = transizione(stanza, 'fra', invito, nomi);
  return { ...stanza, ...cambio } as Stanza;
}
const turno = { id: stanza.id, azione: 'turno', revisione: 1, punteggio: 60 } as const;

it('solo l’ospite può accettare, nessun estraneo può abbandonare', () => {
  expect(() => transizione(stanza, 'ale', invito, nomi)).toThrow();
  expect(() => transizione(stanza, 'altro', { ...invito, azione: 'lascia' })).toThrow();
  expect(partita().partita?.origine).toBe('online');
});

it('verifica turno, punteggio, tentativi e versione', () => {
  const s = partita();
  expect(() => transizione(s, 'fra', turno)).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, punteggio: 181 })).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, doppi: -1 })).toThrow();
  const modifica = transizione(s, 'ale', turno);
  expect(statoPartita(modifica.partita!).punteggi[0].rimanente).toBe(110);
  const aggiornata = { ...s, ...modifica } as Stanza;
  expect(() => transizione(aggiornata, 'ale', turno)).toThrow();
  expect(() => transizione(aggiornata, 'fra', turno)).toThrow();
  const ultima = transizione(aggiornata, 'fra', { ...turno, revisione: 2, punteggio: 170 });
  expect(ultima.partita?.vincitoreId).toBe('fra');
  expect(ultima.fase).toBe('finita');
});

it('riconosce bust, chiusure e abbandono', () => {
  const s = partita();
  const bust = transizione(s, 'ale', { ...turno, punteggio: 180 });
  expect(statoPartita(bust.partita!).punteggi[0].rimanente).toBe(170);
  expect(() => transizione(s, 'ale', { ...turno, punteggio: 170, lanciate: 1 })).toThrow();
  const fine = transizione(s, 'ale', { ...turno, azione: 'lascia' });
  expect(fine.partita?.stato).toBe('abbandonata');
  expect(() => transizione({ ...s, ...fine } as Stanza, 'ale', { ...turno, revisione: 2 })).toThrow();
});
