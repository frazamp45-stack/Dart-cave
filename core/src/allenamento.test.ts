import { describe, expect, it } from 'vitest';
import { andamentoDi, annullaAllenamento, classificaAllenamento, creaAllenamento, tiraAllenamento, type Allenamento, type Minigioco } from './allenamento';
import type { Freccetta, Settore } from './types';

const f = (e: string): Freccetta => (e === '-' ? { settore: 0, moltiplicatore: 1 }
  : { settore: Number(e.slice(1)) as Settore, moltiplicatore: ('SDT'.indexOf(e[0]) + 1) as 1 | 2 | 3 });
const nuovo = (gioco: Minigioco, variante: string, quanti = 1) => creaAllenamento({
  id: 'a', gioco, variante, caso: () => 0, giocatori: ['io', 'lui', 'lei'].slice(0, quanti).map((id) => ({ id, nome: id })),
});
const tira = (al: Allenamento, tiri: string) => tiri.split(' ').reduce((a, e) => tiraAllenamento(a, f(e)), al);
const ripeti = (s: string, n: number) => Array(n).fill(s).join(' ');
const io = (al: Allenamento) => andamentoDi(al).giocatori[0];

describe('giri', () => {
  it('si resta sul numero finché non si prende, qualunque anello', () => {
    const al = tira(nuovo('giro', 'corto'), 'S1 - D2 T3');
    expect(io(al)).toMatchObject({ passo: 3, passi: 10, obiettivo: { settore: 4 }, perPasso: [1, 2, 1] });
    expect(andamentoDi(al).inMano).toHaveLength(1);
  });
  it('nel giro dei doppi vale solo il doppio, e finisce a metà turno', () => {
    const al = tira(nuovo('doppi', 'corto'), 'S20 D20 D16 D12 D10 D8 D4 D2');
    expect(al.stato).toBe('finita');
    expect(io(al)).toMatchObject({ risultato: 8, prese: 7 });
    expect(tiraAllenamento(al, f('S1'))).toBe(al);
  });
  it('in compagnia, quando uno finisce gli altri completano il turno', () => {
    const turno1 = ['S1 S2 S3', '- - -', 'S4 S5 S6', '- - S1', 'S7 S8 S9', 'S2 - -', 'S10'];
    const al = tira(nuovo('giro', 'corto', 2), turno1.join(' '));
    expect(al.stato).toBe('in_corso');
    expect(andamentoDi(al).attivoId).toBe('lui');
    const fine = tira(al, '- - -');
    expect(fine.stato).toBe('finita');
    expect(classificaAllenamento(fine)).toMatchObject([{ giocatoreId: 'io', posto: 1, risultato: 10 }, { giocatoreId: 'lui', posto: 2, passo: 2 }]);
    expect(classificaAllenamento(fine)[1].risultato).toBeUndefined();
  });
  it('se finisce chi tira per ultimo, il gioco finisce subito', () => {
    const al = tira(nuovo('giro', 'corto', 2), '- - - S1 S2 S3 - - - S4 S5 S6 - - - S7 S8 S9 - - - S10');
    expect(al.stato).toBe('finita');
  });
});

describe('il 27', () => {
  it('somma ogni doppio preso e toglie il valore se sono tutte fuori', () => {
    expect(io(tira(nuovo('ventisette', 'facile'), 'D1 - D1 - - -'))).toMatchObject({ punti: 27, passo: 2, obiettivo: { settore: 3 } });
    expect(io(tira(nuovo('ventisette', 'facile'), 'S1 - -')).punti).toBe(25);
  });
  it('tutto preso fa 1437, e nel facile ci si ferma a zero e si va fino in fondo', () => {
    const tutti = [...Array.from({ length: 20 }, (_, i) => i + 1), 25].map((n) => ripeti(`D${n}`, 3)).join(' ');
    expect(io(tira(nuovo('ventisette', 'classico'), tutti)).risultato).toBe(1437);
    expect(io(tira(nuovo('ventisette', 'facile'), ripeti('-', 63)))).toMatchObject({ risultato: 0, finito: true, eliminato: false });
  });
  it('nel classico sotto zero si è fuori', () => {
    // 27 - 2 - 4 - 6 - 8 = 7, poi il doppio 5 porta a -3.
    const al = tira(nuovo('ventisette', 'classico'), ripeti('-', 15));
    expect(io(al)).toMatchObject({ eliminato: true, risultato: -3 });
    expect(al.stato).toBe('finita');
    expect(andamentoDi(al).esito).toBe('eliminato');
  });
});

describe('chiusure', () => {
  it('sorteggia dieci punteggi diversi nella fascia', () => {
    const { chiusure } = creaAllenamento({ id: 'a', gioco: 'caso', variante: 'media', giocatori: [{ id: 'io', nome: 'Io' }] });
    expect(new Set(chiusure).size).toBe(10);
    expect(chiusure!.every((n) => n >= 41 && n <= 80)).toBe(true);
  });
  it('due turni a testa, il bust finisce il turno e ridà i punti', () => {
    // Con `caso` a zero escono 41, 42, 43…
    let al = tira(nuovo('caso', 'media'), 'S9 S20');
    expect(io(al).obiettivo).toEqual({ tipo: 'chiusura', rimanente: 12 });
    al = tira(al, 'S20');
    expect(andamentoDi(al)).toMatchObject({ esito: 'bust', inMano: [] });
    expect(io(al)).toMatchObject({ turniRimasti: 1, obiettivo: { rimanente: 41 } });
    al = tira(al, 'S9 D16');
    expect(andamentoDi(al).esito).toBe('chiuso');
    expect(io(al)).toMatchObject({ prese: 1, passo: 1, turniRimasti: 2, obiettivo: { rimanente: 42 }, tentativi: [{ punti: 41, chiuso: true }], perPasso: [5] });
    al = tira(al, 'S10 - - - - -');
    expect(andamentoDi(al).esito).toBe('mancata');
    expect(io(al).tentativi[1]).toEqual({ punti: 42, chiuso: false });
  });
  it('a zero senza doppio è bust', () => {
    expect(andamentoDi(tira(nuovo('caso', 'facile'), 'S2')).esito).toBe('bust');
  });
  it('la scala sale di uno, scende di uno e non va sotto la partenza', () => {
    let al = tira(nuovo('scala', '41'), ripeti('-', 9));
    expect(io(al).obiettivo).toEqual({ tipo: 'chiusura', rimanente: 41 });
    al = tira(al, 'S9 D16 S10 D16');
    expect(io(al).obiettivo).toEqual({ tipo: 'chiusura', rimanente: 43 });
    al = tira(al, ripeti('-', 9));
    expect(io(al).obiettivo).toEqual({ tipo: 'chiusura', rimanente: 42 });
    al = tira(al, ripeti('-', 9 * 6));
    expect(io(al)).toMatchObject({ finito: true, risultato: 42 });
  });
});

describe('punti, Shanghai e Dimezza', () => {
  it('conta i punti di cinque turni', () => {
    const al = tira(nuovo('punti', '5'), ripeti('T20 S5 -', 5));
    expect(io(al)).toMatchObject({ risultato: 325, prese: 10 });
  });
  it('da soli lo Shanghai si conta e si va avanti, tra persone vince subito', () => {
    const solo = tira(nuovo('shanghai', 'bassi'), 'T1 S1 D1 - S2 S1');
    expect(io(solo)).toMatchObject({ shanghai: 1, punti: 8, passo: 2 });
    const due = tira(nuovo('shanghai', 'bassi', 2), 'T1 T1 T1 S1 D1 T1');
    expect(due.stato).toBe('finita');
    expect(classificaAllenamento(due)[0]).toMatchObject({ giocatoreId: 'lui', shanghai: 1 });
  });
  it('dimezza arrotondando in su, e vale ogni doppio o triplo nel suo turno', () => {
    const al = tira(nuovo('dimezza', 'classico'), 'S15 S1 - - - - D3 S20 D20');
    // 40 + 15 = 55, dimezzato 28, più 6 e 40.
    expect(io(al)).toMatchObject({ punti: 74, passo: 3, obiettivo: { settore: 17 } });
    expect(io(tira(nuovo('dimezza', 'classico'), ripeti('-', 27))).risultato).toBe(1);
  });
});

it('annulla toglie una freccetta alla volta e riapre un gioco finito', () => {
  const quasi = tira(nuovo('doppi', 'corto'), 'D20 D16 D12 D10 D8 D4');
  const fine = tira(quasi, 'D2');
  expect(annullaAllenamento(fine)).toEqual(quasi);
  let al = fine;
  for (let i = 0; i < 9; i++) al = annullaAllenamento(al);
  expect(al.turni).toEqual([]);
});
