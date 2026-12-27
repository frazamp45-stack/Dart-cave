import { expect, it } from 'vitest';
import { disegni } from './disegni';
import { magliaInScheda, magliaValida } from './maglie';
import { coloriGiocatori, coloriSecondi } from './tema';

it('usa i colori scelti, e li spegne per chi non tira', () => {
  const m = { disegno: 'strisce', secondo: '#17171A' };
  expect(magliaInScheda('#F2B705', m)).toEqual({ ...m, colore: '#F2B705' });
  expect(magliaInScheda('#F2B705', m, false).colore).not.toBe('#F2B705');
});

it('il disegno si vede sempre: i due colori non sono mai uguali', () => {
  for (const colore of coloriGiocatori) for (const secondo of coloriSecondi) for (const attiva of [true, false]) {
    const m = magliaInScheda(colore, { disegno: 'strisce', secondo }, attiva);
    expect(m.secondo, `${colore} ${secondo}`).not.toBe(m.colore);
  }
});

it('scarta disegni e colori che non conosce', () => {
  expect(magliaValida({ disegno: 'strisce', secondo: '#17171A' })).toEqual({ disegno: 'strisce', secondo: '#17171A' });
  for (const m of [undefined, null, 3, {}, { disegno: 'unita', secondo: '#17171A' }, { disegno: 'toString', secondo: '#17171A' }, { disegno: 'strisce', secondo: 'red' }]) {
    expect(magliaValida(m)).toBeUndefined();
  }
});

it('i disegni sono forme valide', () => {
  for (const [id, { forme }] of Object.entries(disegni)) for (const f of forme) expect(f.d, id).toMatch(/^M[^a-zA-Z]*[\s\S]*$/);
  expect(Object.values(disegni).flatMap((d) => d.forme.map((f) => f.d)).join('')).not.toMatch(/NaN|undefined/);
});
