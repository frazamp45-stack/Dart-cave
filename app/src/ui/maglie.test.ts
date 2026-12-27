import { expect, it } from 'vitest';
import { disegni, famiglieDisegni } from './disegni';
import { CONTRASTO_MINIMO, magliaInScheda, magliaValida } from './maglie';
import { coloriGiocatori, contrasto } from './tema';

it('i punti si leggono su ogni coppia di colori, anche a luci spente', () => {
  for (const colore of coloriGiocatori) for (const secondo of coloriGiocatori) for (const attiva of [true, false]) {
    const m = magliaInScheda(colore, { disegno: 'strisce', secondo }, attiva);
    const peggiore = Math.min(contrasto(m.testo, m.colore), contrasto(m.testo, m.secondo));
    expect(peggiore, `${colore} ${secondo} ${attiva}`).toBeGreaterThanOrEqual(CONTRASTO_MINIMO);
  }
});

it('il disegno si vede sempre: i due colori non diventano uguali', () => {
  for (const colore of coloriGiocatori) for (const secondo of coloriGiocatori) {
    const m = magliaInScheda(colore, { disegno: 'strisce', secondo }, true);
    expect(m.secondo.toUpperCase(), `${colore} ${secondo}`).not.toBe(m.colore.toUpperCase());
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

it('ogni disegno sta in una famiglia sola', () => {
  expect(famiglieDisegni.flatMap((f) => f.disegni).sort()).toEqual(Object.keys(disegni).sort());
});
