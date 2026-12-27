import { describe, expect, it } from 'vitest';
import type { Freccetta } from '@dartcave/core';
import { freccettaIn } from '../../bot/motore';
import { puntiDi } from './puntiDi';

const fuori: Freccetta = { settore: 0, moltiplicatore: 1 };
/** Lo spicchio più vicino a un punto fuori dal bersaglio. */
const accanto = ({ x, y }: { x: number; y: number }) => freccettaIn({ x: x * 0.9, y: y * 0.9 }).settore;

describe('puntiDi', () => {
  it('tre freccette uguali stanno in tre punti diversi della loro zona', () => {
    const zone: Freccetta[] = [{ settore: 20, moltiplicatore: 3 }, { settore: 16, moltiplicatore: 2 }, { settore: 5, moltiplicatore: 1 },
      { settore: 25, moltiplicatore: 1 }, { settore: 25, moltiplicatore: 2 }, { settore: 0, moltiplicatore: 1 }];
    for (const f of zone) {
      const punti = puntiDi([f, f, f], 501);
      expect(new Set(punti.map((p) => `${p.x} ${p.y}`)).size).toBe(3);
      for (const p of punti) expect(freccettaIn(p)).toEqual(f);
    }
  });

  it('in chiusura un tiro fuori cade accanto al doppio che serve', () => {
    for (const [resto, doppio] of [[40, 20], [32, 16], [6, 3], [60, 20]]) {
      const punti = puntiDi([fuori, fuori, fuori].slice(0, resto > 40 ? 2 : 3), resto);
      for (const p of punti) {
        expect(freccettaIn(p)).toEqual(fuori);
        expect(accanto(p)).toBe(doppio);
      }
    }
  });

  it('il doppio segue quello che resta dopo ogni freccetta', () => {
    const [primo, , terzo] = puntiDi([fuori, { settore: 16, moltiplicatore: 1 }, fuori], 32);
    expect(accanto(primo)).toBe(16);
    expect(accanto(terzo)).toBe(8);
  });

  it('lontano dalla chiusura, o sul bull, resta in alto', () => {
    expect(puntiDi([fuori], 301)[0]).toEqual({ x: 0, y: -108 });
    expect(puntiDi([{ settore: 20, moltiplicatore: 3 }, { settore: 10, moltiplicatore: 1 }, fuori], 120)[2]).toEqual({ x: 0, y: -108 });
  });
});
