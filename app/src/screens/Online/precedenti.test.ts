import { creaPartita, registraTurno, type Partita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { confronto } from './precedenti';

function sfida(n: number, rivale = 'a', vinta = true): Partita {
  const partita = creaPartita({
    id: String(n), origine: 'online',
    giocatori: [{ id: 'io', nome: 'Io' }, { id: rivale, nome: 'Fra' }],
    impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
  });
  const prima = vinta ? partita : registraTurno(partita, { tipo: 'totale', punteggio: 60, freccetteLanciate: 3 });
  const fine = registraTurno(prima, { tipo: 'totale', punteggio: 170, freccetteLanciate: 3, freccetteAlDoppio: 1 });
  return { ...fine, creataIl: new Date(n * 1000).toISOString() };
}

it('separa gli omonimi e le medie delle sole sfide reciproche', () => {
  const partite = [sfida(1), sfida(2, 'b', false)];
  const c = confronto(partite, 'io', 170, 'b');
  expect(c.avversari).toHaveLength(2);
  expect(c.totale.partiteVinte).toBe(1);
  expect(c.dettaglio?.righe[0]).toEqual(['Vittorie', 0, 1]);
  expect(c.dettaglio?.righe[2]).toEqual(['Media a 3', '60.00', '170.00']);
});

it('esclude locali, abbandonate, altri giocatori e altri punteggi', () => {
  const partita = sfida(1);
  const dati: Partita[] = [{ ...partita, origine: 'locale' }, { ...partita, stato: 'abbandonata' }];
  expect(confronto(dati, 'io', 'Tutti', '').dettaglio).toBeUndefined();
  expect(confronto([partita], 'io', 301, 'a').avversari).toHaveLength(0);
  expect(confronto([partita], 'altro', 'Tutti', '').totale.partiteGiocate).toBe(0);
});

it('mostra solo cinque esiti, dal più recente, anche se le partite arrivano in ordine casuale', () => {
  const partite = [2, 1, 5, 6, 4, 3].map(n => sfida(n, 'a', n >= 4));
  expect(confronto(partite, 'io', 'Tutti', 'assente').dettaglio?.ultime).toEqual(['V','V','V','P','P']);
});
