import { describe, expect, it } from 'vitest';
import { suggerisciChiusura } from './chiusure';
import { etichettaFreccetta, valoreFreccetta } from './freccetta';
import { eChiudibile } from './motore';

const testo = (r: number, n?: 1 | 2 | 3) => suggerisciChiusura(r, n)?.map(etichettaFreccetta).join(' ') ?? null;

describe('suggerimenti di chiusura', () => {
  it('suggerisce le chiusure classiche', () => {
    expect(testo(170)).toBe('T20 T20 BULL');
    expect(testo(167)).toBe('T20 T19 BULL');
    expect(testo(100)).toBe('T20 D20');
    expect(testo(40)).toBe('D20');
    expect(testo(32)).toBe('D16');
    expect(testo(50)).toBe('S10 D20');
    expect(testo(50, 1)).toBe('BULL');
    expect(testo(66)).toBe('T10 D18');
    expect(testo(120)).toBe('T20 S20 D20');
    expect(testo(126)).toBe('T19 T19 D6');
    expect(testo(2)).toBe('D1');
  });

  it('non suggerisce niente se non si può chiudere', () => {
    expect(testo(159)).toBeNull();
    expect(testo(1)).toBeNull();
    expect(testo(171)).toBeNull();
    expect(testo(110, 1)).toBeNull();
  });

  it('tiene conto delle freccette rimaste', () => {
    expect(suggerisciChiusura(100, 2)).toHaveLength(2);
    expect(testo(120, 2)).toBeNull();
  });

  it('trova una chiusura giusta per ogni punteggio chiudibile', () => {
    for (let r = 2; r <= 170; r++) {
      const c = suggerisciChiusura(r);
      expect(c !== null).toBe(eChiudibile(r));
      if (c) {
        expect(c.reduce((s, f) => s + valoreFreccetta(f), 0)).toBe(r);
        expect(c[c.length - 1].moltiplicatore).toBe(2);
      }
    }
  });
});
