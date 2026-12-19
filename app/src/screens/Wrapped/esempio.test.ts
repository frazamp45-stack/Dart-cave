import { describe, expect, it } from 'vitest';
import { wrapped } from '@dartcave/stats';
import { partiteEsempio } from './esempio';

describe('partite di esempio del Wrapped', () => {
  it('sono partite finite e danno un Wrapped completo', () => {
    const partite = partiteEsempio(2026);
    expect(partite.length).toBeGreaterThan(30);
    const w = wrapped(partite, 'esempio-francesco', 2026)!;
    expect(w.statistiche.partiteGiocate).toBeGreaterThan(10);
    expect(w.statistiche.media).toBeGreaterThan(30);
    expect(w.rivale).toBeDefined();
  });
});
