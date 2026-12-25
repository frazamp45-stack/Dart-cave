import { describe, expect, it } from 'vitest';
import { leggiTiri } from './diretta';

const f = (settore: unknown, moltiplicatore: unknown) => ({ settore, moltiplicatore });

describe('leggiTiri', () => {
  it('accetta da zero a tre freccette vere', () => {
    for (const freccette of [[], [f(20, 3)], [f(0, 1), f(25, 2), f(16, 2)]]) {
      expect(leggiTiri({ revisione: 4, freccette })).toEqual({ revisione: 4, freccette });
    }
  });

  it('tiene solo i dati che servono', () => {
    expect(leggiTiri({ revisione: 1, freccette: [{ ...f(20, 1), altro: 'x' }], altro: 1 })).toEqual({ revisione: 1, freccette: [f(20, 1)] });
  });

  it('scarta tutto il resto', () => {
    const sbagliati = [null, 'x', {}, { revisione: 1 }, { revisione: 1.5, freccette: [] }, { revisione: 1, freccette: Array(4).fill(f(1, 1)) },
      ...[f(21, 1), f(25, 3), f(0, 2), f(20, 4), f('20', 1), f(-1, 1), null].map((x) => ({ revisione: 1, freccette: [x] }))];
    for (const s of sbagliati) expect(leggiTiri(s)).toBeNull();
  });
});
