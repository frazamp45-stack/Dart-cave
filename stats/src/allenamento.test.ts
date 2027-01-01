import { creaAllenamento, tiraAllenamento, type Allenamento, type Freccetta, type Minigioco, type Settore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { proveDi, recordDi, traguardiAllenamento } from './allenamento';
import { calcolaTrofei, leggiTrofei, scriviTrofei, trofeiDi } from './trofei';

const fuori: Freccetta = { settore: 0, moltiplicatore: 1 };
let giorno = 0;
const prova = (gioco: Minigioco, variante: string, freccette: Freccetta[], giocatori = ['io']): Allenamento => freccette.reduce(
  (a, f) => tiraAllenamento(a, f),
  creaAllenamento({ id: `a${++giorno}`, gioco, variante, giocatori: giocatori.map((id) => ({ id, nome: id })), creataIl: new Date(Date.UTC(2027, 0, giorno)).toISOString() }),
);
const giro = (errori: number, ...chi: string[]) => prova('giro', 'corto', [...Array(errori).fill(fuori), ...Array.from({ length: 10 }, (_, i): Freccetta => ({ settore: (i + 1) as Settore, moltiplicatore: 1 }))], chi.length ? chi : undefined);
const punti = (quanti: number) => prova('punti', '5', Array.from({ length: 15 }, (_, i): Freccetta => (i < quanti ? { settore: 20, moltiplicatore: 1 } : fuori)));
const doppi: Freccetta[] = [...Array.from({ length: 20 }, (_, i): Freccetta => ({ settore: (i + 1) as Settore, moltiplicatore: 2 })), { settore: 25, moltiplicatore: 2 }];

it('il record è il più basso nei giri e il più alto negli altri, a pari risultato il primo', () => {
  const tutte = [giro(3), giro(1), giro(1), giro(5), punti(3), punti(9)];
  expect(recordDi(proveDi(tutte, ['io'], 'giro', 'corto'))).toMatchObject({ al: { id: tutte[1].id }, a: { risultato: 11 } });
  expect(recordDi(proveDi(tutte, ['io'], 'punti', '5'))).toMatchObject({ a: { risultato: 180 } });
  expect(recordDi(proveDi(tutte, ['io'], 'giro', 'intero'))).toBeUndefined();
  expect(proveDi(tutte, ['altro'])).toEqual([]);
});

it('i trofei dell’allenamento, e cinque prove di fila ne danno uno', () => {
  const cinque = Array.from({ length: 5 }, () => giro(0));
  const { vinti, progressi } = traguardiAllenamento([...cinque, prova('doppi', 'intero', doppi)], ['io']);
  expect(vinti).toMatchObject({ al5: { volte: 1, quando: Date.parse(cinque[4].creataIl) / 1000 }, gdd: { valore: 21 } });
  expect(vinti.al30).toBeUndefined();
  expect(progressi.al30).toBe(6);
  const ventisette = doppi.flatMap((d) => [d, fuori, fuori]);
  expect(traguardiAllenamento([prova('ventisette', 'classico', ventisette)], ['io']).vinti.v27).toMatchObject({ valore: 27 + 420 + 50 });
  expect(traguardiAllenamento([prova('ventisette', 'facile', ventisette)], ['io']).vinti.v27).toBeUndefined();
});

it('si sommano a quelli delle partite, si salvano e non toccano il resto', () => {
  const al = prova('doppi', 'intero', doppi);
  const { vinti } = trofeiDi([], ['io'], undefined, [al]);
  expect(leggiTrofei(scriviTrofei(vinti))).toEqual(vinti);
  // Salvato, resta anche senza la prova; corretta dopo, non vale più.
  expect(trofeiDi([], ['io'], scriviTrofei(vinti)).vinti.gdd).toBeDefined();
  expect(trofeiDi([], ['io'], scriviTrofei(vinti), [{ ...al, stato: 'in_corso' }]).vinti.gdd).toBeUndefined();
  expect(calcolaTrofei([], ['io']).vinti).toEqual({});
});
