import { expect, it } from 'vitest';
import { creaPartita } from '@dartcave/core';
import type { Stanza } from '../../../../online/gioco';
import { rivincita } from './rivincita';

const giocatori = [{ id: 'a', nome: 'Ale' }, { id: 'b', nome: 'Fra' }];
const stanza: Stanza = {
  id: '1', fase: 'finita', host: 'a', ospite: 'b', punti: 170, leg: 3, set_vittoria: 2,
  revisione: 2, aggiornata: '2026-12-24T11:00:00Z',
  partita: { ...creaPartita({ id: '1', origine: 'online', giocatori,
    impostazioni: { punteggioIniziale: 170, legPerSet: 3, setPerPartita: 2, formatoScelto: 'primoA' } }),
    stato: 'finita', vincitoreId: 'b' },
};

const amici = [{ id: '1', da: 'b', a: 'a', nome: 'Fra', accettata: true }];

it('propone lo stesso formato a entrambi senza riutilizzare i turni', () => {
  for (const [utente, amico] of [['a', 'b'], ['b', 'a']]) {
    expect(rivincita(stanza, utente, amici, [])).toMatchObject({
      tipo: 'invito', parametri: { amico, punteggio: 170, numero_leg: 3, numero_set: 2 },
    });
  }
});

it('mostra la stanza esistente anche quando ha invitato il rivale', () => {
  for (const fase of ['invito', 'in_corso'] as const) {
    const nuova = { ...stanza, id: '2', host: 'b', ospite: 'a', fase };
    expect(rivincita(stanza, 'a', amici, [{ ...nuova, host: 'c' }, nuova]))
      .toEqual({ tipo: 'stanza', stanza: nuova });
  }
});

it('esclude abbandoni, estranei, amicizie rimosse e richieste in sospeso', () => {
  expect(rivincita({ ...stanza, fase: 'abbandonata' }, 'a', amici, [])).toBeNull();
  expect(rivincita(stanza, 'c', amici, [])).toBeNull();
  expect(rivincita(stanza, 'a', [], [])).toBeNull();
  expect(rivincita(stanza, 'a', [{ ...amici[0], accettata: false }], [])).toBeNull();
});
