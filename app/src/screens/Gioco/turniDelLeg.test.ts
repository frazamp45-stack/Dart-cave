import { expect, it } from 'vitest';
import type { Leg, Turno } from '@dartcave/core';
import { turniDelLeg } from './turniDelLeg';

const t = (giocatoreId: string, punteggio: number): Turno => ({
  giocatoreId, punteggio, rimanentePrima: 501, bust: false, freccetteLanciate: 3, chiusura: false,
});
const punti = (leg: Leg) => turniDelLeg(leg, ['a', 'b']).map((g) => g.turni.map((x) => (x === 'attesa' ? '…' : x.punteggio)));

it('a leg nuovo aspettano tutti e due', () => {
  expect(punti({ iniziaGiocatoreId: 'a', turni: [] })).toEqual([['…', '…']]);
});

it('mostra il giro a metà e, quando è completo, apre il successivo', () => {
  expect(punti({ iniziaGiocatoreId: 'a', turni: [t('a', 60)] })).toEqual([[60, '…']]);
  expect(punti({ iniziaGiocatoreId: 'a', turni: [t('a', 60), t('b', 45)] })).toEqual([[60, 45], ['…', '…']]);
});

it('le colonne seguono le schede anche se inizia il secondo', () => {
  expect(punti({ iniziaGiocatoreId: 'b', turni: [t('b', 45), t('a', 60), t('b', 100)] })).toEqual([[60, 45], ['…', 100]]);
});

it('a leg chiuso non apre un giro nuovo', () => {
  expect(punti({ iniziaGiocatoreId: 'a', vincitoreId: 'a', turni: [t('a', 60), t('b', 45), t('a', 110)] })).toEqual([[60, 45], [110, '…']]);
});
