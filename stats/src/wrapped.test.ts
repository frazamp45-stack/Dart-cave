import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { wrapped } from './wrapped';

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

// 2025: vinco contro luca
const a1 = gioca('a1', '2025-06-01T12:00:00Z', 'luca', [tot(180), tot(60), tot(81), tot(60), fr([0, 1], [20, 2])]);
// 2026 marzo: vinco con Big Fish (170) contro luca, poi perdo con luca lo stesso giorno
const b1 = gioca('b1', '2026-03-07T12:00:00Z', 'luca', [fr([20, 3], [20, 3], [25, 2])], 170);
const b2 = gioca('b2', '2026-03-07T15:00:00Z', 'luca', [tot(100), tot(170)], 170);
// 2026 maggio: perdo due volte con marco, poi vinco con un 180
const c1 = gioca('c1', '2026-05-02T12:00:00Z', 'marco', [tot(0), tot(170)], 170);
const c2 = gioca('c2', '2026-05-03T12:00:00Z', 'marco', [tot(0), tot(170)], 170);
const c3 = gioca('c3', '2026-05-04T12:00:00Z', 'marco', [tot(180), tot(0), tot(121, { freccetteAlDoppio: 1 })]);
const tutte = [a1, b1, b2, c1, c2, c3];

describe('wrapped', () => {
  it('niente wrapped se in quell\'anno non ha giocato', () => {
    expect(wrapped(tutte, 'io', 2024)).toBeUndefined();
  });

  it('raccoglie i numeri dell\'anno', () => {
    const w = wrapped(tutte, 'io', 2026)!;
    expect(w.nome).toBe('Io');
    expect(w.statistiche.partiteGiocate).toBe(5);
    expect(w.statistiche.partiteVinte).toBe(2);
    expect(w.annoPrima?.partiteGiocate).toBe(1);
    expect(w.bigFish).toBe(1);
    expect(w.doppioPreferito).toEqual({ doppio: 'BULL', volte: 1 });
    expect(w.primo180?.data).toBe('2026-05-04');
    expect(w.primo180?.avversario).toBe('MARCO');
    expect(w.giornoPiuLungo).toEqual({ data: '2026-03-07', partite: 2 });
    expect(w.meseConPiuPartite).toEqual({ mese: 4, partite: 3 });
    expect(w.meseMigliore?.mese).toBe(2);
    expect(w.serieVittorie).toBe(1);
    // Avanti e indietro a ogni turno, mai meno di un turno ogni tre freccette.
    expect(w.metriAPiedi).toBeGreaterThanOrEqual((w.statistiche.freccetteTotali / 3) * 4.74 - 0.01);
    expect(w.metriInFila).toBeCloseTo(w.statistiche.freccetteTotali * 0.15);
  });

  it('trova rivale e bestia nera', () => {
    const w = wrapped(tutte, 'io', 2026)!;
    expect(w.rivale?.id).toBe('marco');
    expect(w.bestiaNera?.id).toBe('marco');
  });
});
