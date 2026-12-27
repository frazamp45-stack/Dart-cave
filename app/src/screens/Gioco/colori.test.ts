import { describe, expect, it } from 'vitest';
import { assegnaColori } from './colori';

const T = ['#A', '#B', '#C'];

describe('assegnaColori', () => {
  it('usa la tavolozza se nessuno ha scelto', () => {
    expect(assegnaColori([undefined, undefined], T)).toEqual(['#A', '#B']);
  });
  it('usa il colore del profilo', () => {
    expect(assegnaColori(['#FF0000', undefined], T)).toEqual(['#FF0000', '#A']);
  });
  it('lo stesso colore resta a chi usa il telefono', () => {
    expect(assegnaColori(['#B', '#b'], T, 1)).toEqual(['#A', '#b']);
    expect(assegnaColori(['#B', undefined], T, 1)).toEqual(['#B', '#A']);
  });
  it('evita i doppioni', () => {
    expect(assegnaColori(['#B', '#b'], T)).toEqual(['#B', '#A']);
    expect(assegnaColori([undefined, '#A'], T)).toEqual(['#B', '#A']);
  });
});
