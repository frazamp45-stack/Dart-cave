import { creaPartita, registraTurno, type Partita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { confronto } from './confronto';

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

it('conta solo le sfide tra i due, anche con nomi uguali', () => {
  const c = confronto([sfida(1), sfida(2, 'b', false)], 'io', 'b');
  expect([c.vinteA, c.vinteB]).toEqual([0, 1]);
  expect(c.righe[0]).toEqual({ voce: 'Media', a: 60, b: 170, testoA: '60,0', testoB: '170,0' });
  expect(c.righe[2]).toMatchObject({ voce: 'Al doppio', testoA: '–', testoB: '100%' });
});

it('mostra solo cinque esiti, dal più recente, dal punto di vista del primo', () => {
  const partite = [2, 1, 5, 6, 4, 3].map((n) => sfida(n, 'a', n >= 4));
  expect(confronto(partite, 'io', 'a').ultime).toEqual(['V', 'V', 'V', 'P', 'P']);
  expect(confronto(partite, 'a', 'io').ultime).toEqual(['P', 'P', 'P', 'V', 'V']);
});
