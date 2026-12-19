import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { anniGiocati, bilancioAvversari, statisticheGiocatore, testaATesta } from './giocatore';

const tot = (punteggio: number, extra: object = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });
const fr = (...f: [number, 1 | 2 | 3][]): InputTurno => ({ tipo: 'freccette', freccette: f.map(([settore, moltiplicatore]) => ({ settore, moltiplicatore }) as Freccetta) });

function gioca(id: string, data: string, avversario: string, turni: InputTurno[], punteggioIniziale: 501 | 301 | 170 = 301): Partita {
  let p = creaPartita({
    id,
    creataIl: data,
    impostazioni: { punteggioIniziale, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
    giocatori: [{ id: 'io', nome: 'Io' }, { id: avversario, nome: avversario.toUpperCase() }],
  });
  for (const t of turni) p = registraTurno(p, t);
  return p;
}

// 2025: vinco contro luca (301: 180, 81, chiudo 40 con D20 al secondo tentativo)
const p1 = gioca('1', '2025-06-01T20:00:00Z', 'luca', [tot(180), tot(60), tot(81), tot(60), fr([0, 1], [20, 2])]);
// 2026: perdo contro luca (170: lui chiude subito... ma inizio io)
const p2 = gioca('2', '2026-03-01T20:00:00Z', 'luca', [tot(100), tot(170)], 170);
// 2026: vinco contro marco: 140 e chiudo 161 (301)
const p3 = gioca('3', '2026-05-01T20:00:00Z', 'marco', [tot(140), tot(45), tot(161, { freccetteAlDoppio: 1 })]);
// partita in corso: non deve contare
const p4 = gioca('4', '2026-06-01T20:00:00Z', 'marco', [tot(180)]);
const tutte = [p1, p2, p3, p4];

describe('statistiche giocatore', () => {
  it('conta partite, vittorie e leg', () => {
    const s = statisticheGiocatore(tutte, 'io');
    expect(s.partiteGiocate).toBe(3);
    expect(s.partiteVinte).toBe(2);
    expect(s.partitePerse).toBe(1);
    expect(s.percentualeVittorie).toBeCloseTo(2 / 3);
    expect(s.legGiocati).toBe(3);
    expect(s.legVinti).toBe(2);
  });

  it('calcola medie, punteggi alti e chiusure', () => {
    const s = statisticheGiocatore(tutte, 'io');
    // turni: 180, 81, 40(2 freccette) | 100 | 140, 161 → 702 punti in 3+3+2+3+3+3 = 17 freccette
    expect(s.freccetteTotali).toBe(17);
    expect(s.media).toBeCloseTo((702 / 17) * 3);
    expect(s.centottanta).toBe(1);
    expect(s.piu140).toBe(2);
    expect(s.piu100).toBe(1);
    expect(s.chiusuraMigliore).toBe(161);
    expect(s.chiusureDa100).toBe(1);
    expect(s.turnoMigliore).toBe(180);
    expect(s.legMigliore).toBe(6);
    // al doppio: 2 freccette nel leg 1 (MISS e D20 da 40) + 1 nella 161 → 2 chiusure su 3
    expect(s.percentualeChiusura).toBeCloseTo(2 / 3);
    expect(s.chiusurePerDoppio).toEqual({ D20: 1 });
  });

  it('filtra per anno, tipo di partita e avversario', () => {
    expect(statisticheGiocatore(tutte, 'io', { anno: 2025 }).partiteGiocate).toBe(1);
    expect(statisticheGiocatore(tutte, 'io', { anno: 2026 }).partiteGiocate).toBe(2);
    expect(statisticheGiocatore(tutte, 'io', { punteggioIniziale: 170 }).partitePerse).toBe(1);
    expect(statisticheGiocatore(tutte, 'io', { avversarioId: 'marco' }).partiteVinte).toBe(1);
    expect(statisticheGiocatore(tutte, 'io', { anno: 2024 }).media).toBe(0);
  });

  it('elenca anni e avversari', () => {
    expect(anniGiocati(tutte, 'io')).toEqual([2026, 2025]);
    expect(bilancioAvversari(tutte, 'io')).toEqual([
      { id: 'luca', nome: 'LUCA', partite: 2, vinte: 1, perse: 1 },
      { id: 'marco', nome: 'MARCO', partite: 1, vinte: 1, perse: 0 },
    ]);
  });
});

describe('testa a testa', () => {
  it('conta le sfide tra due giocatori, dalla più recente', () => {
    const t = testaATesta(tutte, 'io', 'luca');
    expect(t.partite).toBe(2);
    expect(t.vinteA).toBe(1);
    expect(t.vinteB).toBe(1);
    expect(t.ultime).toEqual(['luca', 'io']);
    expect(t.mediaA).toBeGreaterThan(0);
  });

  it('senza precedenti è tutto a zero', () => {
    const t = testaATesta(tutte, 'luca', 'marco');
    expect(t.partite).toBe(0);
    expect(t.ultime).toEqual([]);
  });
});
