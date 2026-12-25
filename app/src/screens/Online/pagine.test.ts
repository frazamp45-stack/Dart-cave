import { expect, it } from 'vitest';
import { creaPartita } from '@dartcave/core';
import type { Stanza } from '../../../../online/gioco';
import { pagina, sintesi } from './pagine';

const giocatori = [{ id: 'a', nome: 'Ale' }, { id: 'b', nome: 'Fra' }];
const stanza: Stanza = {
  id: '1', fase: 'finita', host: 'a', ospite: 'b', punti: 170, leg: 1, set_vittoria: 1,
  revisione: 2, aggiornata: '2026-12-24T11:00:00Z',
  partita: { ...creaPartita({ id: '1', origine: 'online', giocatori,
    impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } }),
    stato: 'finita', vincitoreId: 'b' },
};

it('distingue il risultato visto dai due giocatori e gli abbandoni', () => {
  expect(sintesi(stanza, 'a')).toEqual({ rivale: 'Fra', esito: 'Persa' });
  expect(sintesi(stanza, 'b')).toEqual({ rivale: 'Ale', esito: 'Vinta' });
  expect(sintesi({ ...stanza, fase: 'abbandonata' }, 'a').esito).toBe('Abbandonata');
});

it('usa la decima riga come cursore conservando i pari data', () => {
  const righe = Array.from({ length: 11 }, (_, i) => ({ ...stanza, id: String(20 - i) }));
  const p = pagina(righe);
  expect(p.partite).toEqual(righe.slice(0, 10));
  expect(p.dopo).toEqual({ id: '11', aggiornata: stanza.aggiornata });
  expect(pagina(righe.slice(0, 10)).dopo).toBeUndefined();
  expect(pagina([])).toEqual({ partite: [], dopo: undefined });
});
