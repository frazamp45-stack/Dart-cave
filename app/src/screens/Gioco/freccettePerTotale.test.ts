import { describe, expect, it } from 'vitest';
import { freccettePerTotale } from './freccettePerTotale';

describe('freccette per un totale', () => {
  it('fanno sempre il totale, da 90 a 180', () => {
    for (let t = 90; t <= 180; t++) {
      if ([163, 166, 169, 172, 173, 175, 176, 178, 179].includes(t)) continue;
      const f = freccettePerTotale(t);
      expect(f.reduce((n, x) => n + x.settore * x.moltiplicatore, 0)).toBe(t);
    }
  });

  it('preferiscono il T20', () => {
    expect(freccettePerTotale(140)).toEqual([
      { settore: 20, moltiplicatore: 3 },
      { settore: 20, moltiplicatore: 3 },
      { settore: 20, moltiplicatore: 1 },
    ]);
  });
});
