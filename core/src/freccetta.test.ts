import { describe, expect, it } from 'vitest';
import { eDoppio, eValida, etichettaFreccetta, valoreFreccetta } from './freccetta';

describe('freccetta', () => {
  it('calcola i punti', () => {
    expect(valoreFreccetta({ settore: 20, moltiplicatore: 3 })).toBe(60);
    expect(valoreFreccetta({ settore: 25, moltiplicatore: 2 })).toBe(50);
    expect(valoreFreccetta({ settore: 0, moltiplicatore: 1 })).toBe(0);
  });

  it('riconosce i doppi, bull compreso', () => {
    expect(eDoppio({ settore: 16, moltiplicatore: 2 })).toBe(true);
    expect(eDoppio({ settore: 25, moltiplicatore: 2 })).toBe(true);
    expect(eDoppio({ settore: 20, moltiplicatore: 3 })).toBe(false);
  });

  it('scarta il triplo bull', () => {
    expect(eValida({ settore: 25, moltiplicatore: 3 })).toBe(false);
    expect(eValida({ settore: 19, moltiplicatore: 3 })).toBe(true);
  });

  it('crea le etichette', () => {
    expect(etichettaFreccetta({ settore: 20, moltiplicatore: 3 })).toBe('T20');
    expect(etichettaFreccetta({ settore: 25, moltiplicatore: 2 })).toBe('BULL');
    expect(etichettaFreccetta({ settore: 0, moltiplicatore: 1 })).toBe('MISS');
  });
});
