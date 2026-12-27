import { expect, it } from 'vitest';
import { generici, marchi, nomeSponsor, principali, sorteggiaSponsor, sponsorValidi, type Sponsor } from './sponsor';

it('sono 10 marchi, 10 principali e 20 generici, tutti diversi', () => {
  const elenchi = [marchi, principali, generici];
  expect(elenchi.map((e) => Object.keys(e).length)).toEqual([10, 10, 20]);
  expect(new Set(elenchi.flatMap((e) => Object.values(e).map(nomeSponsor))).size).toBe(40);
});

it('finché ce n’è, due giocatori non hanno sponsor uguali; poi si ricomincia', () => {
  const tutti: Sponsor[] = [];
  for (let i = 0; i < 12; i++) {
    tutti.push(sorteggiaSponsor(tutti));
    expect(sponsorValidi(tutti[i])).toEqual(tutti[i]);
  }
  expect(new Set(tutti.slice(0, 10).map((s) => s.principale)).size).toBe(10);
  expect(new Set(tutti.slice(0, 10).map((s) => s.marchio)).size).toBe(10);
  expect(new Set(tutti.slice(0, 6).flatMap((s) => s.altri)).size).toBe(18);
});

it('scarta quello che non conosce', () => {
  const buono = sorteggiaSponsor([]);
  for (const s of [undefined, null, 'x', {}, { ...buono, marchio: 'toString' }, { ...buono, principale: 'boh' }, { ...buono, altri: ['mollica'] }, { ...buono, altri: ['mollica', 'mollica', 'mezzanotte'] }]) {
    expect(sponsorValidi(s)).toBeUndefined();
  }
});
