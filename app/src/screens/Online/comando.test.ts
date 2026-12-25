import { expect, it } from 'vitest';
import { creaPartita, registraTurno, statoPartita, type Freccetta, type Partita } from '@dartcave/core';
import { transizione, type Stanza } from '../../../../online/gioco';
import { comandoTurno } from './comando';

const f = (settore: number, moltiplicatore = 1) => ({ settore, moltiplicatore }) as Freccetta;

/** Partita in cui tocca ad `a`, con questo rimanente. */
function aQuota(rimanente: number): Partita {
  const p = creaPartita({
    id: 's', origine: 'online', giocatori: [{ id: 'a', nome: 'Ale' }, { id: 'b', nome: 'Fra' }],
    impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'primoA' },
  });
  const turno = (giocatoreId: string, punteggio: number) => ({
    giocatoreId, punteggio, rimanentePrima: 501, bust: false, freccetteLanciate: 3 as const, chiusura: false,
  });
  p.set[0].legs[0].turni = [turno('a', 501 - rimanente), turno('b', 0)];
  return p;
}

const stanza = (partita: Partita): Stanza => ({
  id: 's', host: 'a', ospite: 'b', fase: 'in_corso', revisione: 3, punti: 501, leg: 2, set_vittoria: 1, partita, aggiornata: '',
});

it.each<[string, number, Freccetta[]]>([
  ['turno normale', 501, [f(20, 3), f(20), f(5)]],
  ['tutte fuori', 40, [f(0), f(0), f(0)]],
  ['chiusura con una freccetta', 40, [f(20, 2)]],
  ['chiusura con due', 60, [f(20), f(20, 2)]],
  ['chiusura con tre e doppi sbagliati', 32, [f(16), f(8), f(4, 2)]],
  ['Big Fish', 170, [f(20, 3), f(20, 3), f(25, 2)]],
  ['sballo a zero senza doppio', 20, [f(20)]],
  ['sballo a uno', 21, [f(20)]],
  ['sballo oltre', 10, [f(5), f(20)]],
  ['sballo da 180 esatti', 180, [f(20, 3), f(20, 3), f(20, 3)]],
])('%s: il server di oggi e quello nuovo danno lo stesso punteggio del telefono', (_, rimanente, freccette) => {
  const partita = aQuota(rimanente);
  const input = { tipo: 'freccette', freccette } as const;
  const atteso = statoPartita(registraTurno(partita, input));
  const comando = comandoTurno(stanza(partita), partita, input);
  const { freccette: _f, ...vecchio } = comando;
  expect(statoPartita(transizione(stanza(partita), 'a', vecchio).partita as Partita)).toEqual(atteso);
  expect(statoPartita(transizione(stanza(partita), 'a', comando).partita as Partita)).toEqual(atteso);
});

it('il totale passa con freccette lanciate e al doppio', () => {
  const partita = aQuota(40);
  expect(comandoTurno(stanza(partita), partita, { tipo: 'totale', punteggio: 40, freccetteLanciate: 2, freccetteAlDoppio: 2 }))
    .toEqual({ id: 's', revisione: 3, azione: 'turno', punteggio: 40, lanciate: 2, doppi: 2 });
});
