import { describe, expect, it } from 'vitest';
import type { Freccetta } from '@dartcave/core';
import { freccettaIn } from '../../bot/motore';
import { puntiDi } from './puntiDi';

describe('puntiDi', () => {
  it('tre freccette uguali stanno in tre punti diversi della loro zona', () => {
    const zone: Freccetta[] = [{ settore: 20, moltiplicatore: 3 }, { settore: 16, moltiplicatore: 2 }, { settore: 5, moltiplicatore: 1 },
      { settore: 25, moltiplicatore: 1 }, { settore: 25, moltiplicatore: 2 }, { settore: 0, moltiplicatore: 1 }];
    for (const f of zone) {
      const punti = puntiDi([f, f, f]);
      expect(new Set(punti.map((p) => `${p.x} ${p.y}`)).size).toBe(3);
      for (const p of punti) expect(freccettaIn(p)).toEqual(f);
    }
  });
});
