import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, type InputTurno } from '@dartcave/core';
import { riepilogoPartita } from './partita';

const tot = (punteggio: number, extra: object = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });

describe('riepilogo partita', () => {
  it('calcola media, migliori e % doppi', () => {
    let p = creaPartita({
      id: 'x',
      impostazioni: { punteggioIniziale: 301, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
      giocatori: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }],
    });
    // a: 180, 81 (resta 40), 0 con 2 al doppio, poi chiude 40 con 1 freccetta
    for (const t of [tot(180), tot(60), tot(81), tot(60), tot(0, { freccetteAlDoppio: 2 }), tot(60), tot(40, { freccetteLanciate: 1, freccetteAlDoppio: 1 })]) {
      p = registraTurno(p, t);
    }
    const [a, b] = riepilogoPartita(p);
    expect(a.freccette).toBe(10);
    expect(a.media).toBeCloseTo((301 / 10) * 3);
    expect(a.turnoMigliore).toBe(180);
    expect(a.centottanta).toBe(1);
    expect(a.chiusuraMigliore).toBe(40);
    expect(a.percentualeDoppi).toBeCloseTo(1 / 3);
    expect(a.legVinti).toBe(1);
    expect(b.media).toBe(60);
    expect(b.percentualeDoppi).toBeUndefined();
  });
});
