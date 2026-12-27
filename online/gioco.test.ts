import { expect, it } from 'vitest';
import { statoPartita } from '@dartcave/core';
import { transizione, type Comando, type Stanza } from './gioco';

const stanza: Stanza = {
  id: 'stanza', host: 'ale', ospite: 'fra', fase: 'invito', revisione: 0,
  punti: 170, leg: 1, set_vittoria: 1, partita: null, aggiornata: '',
};
const invito = { id: stanza.id, azione: 'accetta', revisione: 0 } as const;
const nomi = { ale: 'Alessio', fra: 'Fra' };
function partita(): Stanza {
  const cambio = transizione(stanza, 'fra', invito, nomi, () => 0);
  return { ...stanza, ...cambio } as Stanza;
}
const turno = { id: stanza.id, azione: 'turno', revisione: 1, punteggio: 60 } as const;

it('solo l’ospite può accettare, nessun estraneo può abbandonare', () => {
  expect(() => transizione(stanza, 'ale', invito, nomi)).toThrow();
  expect(() => transizione(stanza, 'altro', { ...invito, azione: 'lascia' })).toThrow();
  expect(partita().partita?.origine).toBe('online');
});

it('verifica turno, punteggio, tentativi e versione', () => {
  const s = partita();
  expect(() => transizione(s, 'fra', turno)).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, punteggio: 181 })).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, doppi: -1 })).toThrow();
  const modifica = transizione(s, 'ale', turno);
  expect(statoPartita(modifica.partita!).punteggi[0].rimanente).toBe(110);
  const aggiornata = { ...s, ...modifica } as Stanza;
  expect(() => transizione(aggiornata, 'ale', turno)).toThrow();
  expect(() => transizione(aggiornata, 'fra', turno)).toThrow();
  const ultima = transizione(aggiornata, 'fra', { ...turno, revisione: 2, punteggio: 170 });
  expect(ultima.partita?.vincitoreId).toBe('fra');
  expect(ultima.fase).toBe('finita');
});

it('riconosce bust, chiusure e abbandono', () => {
  const s = partita();
  const bust = transizione(s, 'ale', { ...turno, punteggio: 180 });
  expect(statoPartita(bust.partita!).punteggi[0].rimanente).toBe(170);
  expect(() => transizione(s, 'ale', { ...turno, punteggio: 170, lanciate: 1 })).toThrow();
  const fine = transizione(s, 'ale', { ...turno, azione: 'lascia' });
  expect(fine.partita?.stato).toBe('abbandonata');
  expect(() => transizione({ ...s, ...fine } as Stanza, 'ale', { ...turno, revisione: 2 })).toThrow();
});

it('registra le freccette una per una e respinge quelle impossibili', () => {
  const s = partita();
  const t20 = { settore: 20, moltiplicatore: 3 } as const;
  const bull = { settore: 25, moltiplicatore: 2 } as const;
  const chiuso = transizione(s, 'ale', { ...turno, punteggio: 170, freccette: [t20, t20, bull] });
  expect(chiuso.fase).toBe('finita');
  expect(chiuso.partita!.set[0].legs[0].turni[0].freccette).toEqual([t20, t20, bull]);
  const sballo = transizione(s, 'ale', { ...turno, punteggio: 180, freccette: [t20, t20, t20] });
  expect(sballo.partita!.set[0].legs[0].turni[0].bust).toBe(true);
  expect(() => transizione(s, 'ale', { ...turno, freccette: [t20] })).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, freccette: [{ settore: 25, moltiplicatore: 3 }, t20, t20] })).toThrow();
  expect(() => transizione(s, 'ale', { ...turno, freccette: [{ settore: 99, moltiplicatore: 1 } as never, t20, t20] })).toThrow();
});

it('chi ha tirato può correggere finché l’altro non invia', () => {
  const s = partita();
  const annulla = { id: s.id, azione: 'annulla' } as const;
  expect(() => transizione(s, 'ale', { ...annulla, revisione: 1 })).toThrow();
  const dopo = { ...s, ...transizione(s, 'ale', turno) } as Stanza;
  expect(() => transizione(dopo, 'fra', { ...annulla, revisione: 2 })).toThrow();
  expect(() => transizione(dopo, 'ale', { ...annulla, revisione: 1 })).toThrow();
  const prima = transizione(dopo, 'ale', { ...annulla, revisione: 2 });
  expect(prima).toMatchObject({ fase: 'in_corso', revisione: 3 });
  expect(statoPartita(prima.partita!)).toEqual(statoPartita(s.partita!));
  const risposto = { ...dopo, ...transizione(dopo, 'fra', { ...turno, revisione: 2 }) } as Stanza;
  expect(() => transizione(risposto, 'ale', { ...annulla, revisione: 3 })).toThrow();
});

it('una chiusura sbagliata riapre la partita, un abbandono no', () => {
  const s = partita();
  const annulla = { id: s.id, azione: 'annulla', revisione: 2 } as const;
  const vinta = { ...s, ...transizione(s, 'ale', { ...turno, punteggio: 170 }) } as Stanza;
  expect(vinta.fase).toBe('finita');
  expect(() => transizione(vinta, 'fra', annulla)).toThrow();
  const riaperta = transizione(vinta, 'ale', annulla);
  expect(riaperta.fase).toBe('in_corso');
  expect(riaperta.partita!.vincitoreId).toBeUndefined();
  expect(statoPartita(riaperta.partita!).giocatoreDiTurnoId).toBe('ale');
  const lasciata = { ...s, ...transizione(s, 'ale', { ...turno, azione: 'lascia' }) } as Stanza;
  expect(() => transizione(lasciata, 'ale', annulla)).toThrow();
});

it('accettando si sorteggia già chi inizia', () => {
  const inizia = (n: number) => transizione(stanza, 'fra', invito, nomi, () => n).partita!.set[0].legs[0].iniziaGiocatoreId;
  expect([inizia(0), inizia(0.9)]).toEqual(['ale', 'fra']);
});

it('tiro al bull: inizia il più vicino, col pari si ritira', () => {
  let s = partita();
  const fai = (utente: string, c: Partial<Comando>) => {
    s = { ...s, ...transizione(s, utente, { id: s.id, revisione: s.revisione, azione: 'avvio', ...c }) } as Stanza;
  };
  expect(() => fai('ale', { tiro: { x: 0, y: 0 }, giro: 0 })).toThrow();
  fai('fra', { modo: 'bull' });
  expect(() => fai('ale', { modo: 'bull' })).toThrow();
  fai('ale', { tiro: { x: 1, y: 2 }, giro: 0 });
  expect(() => fai('ale', { tiro: { x: 0, y: 0 }, giro: 0 })).toThrow();
  // L'altro aveva ancora la revisione di prima: il tiro vale lo stesso.
  fai('fra', { tiro: { x: 0, y: 1 }, giro: 0, revisione: 0 });
  expect(s.partita!.avvio).toEqual({ modo: 'bull', giro: 1, tiri: {} });
  expect(() => fai('ale', { tiro: { x: 0, y: 0 }, giro: 0 })).toThrow();
  fai('ale', { tiro: { x: 20, y: 0 }, giro: 1 });
  fai('fra', { tiro: { x: 0, y: 9 }, giro: 1 });
  expect(s.partita!.avvio!.inizia).toBe('fra');
  expect(statoPartita(s.partita!).giocatoreDiTurnoId).toBe('fra');
  expect(() => fai('ale', { modo: 'sorte' })).toThrow();
  const giocato = transizione(s, 'fra', { ...turno, revisione: s.revisione });
  expect(statoPartita(giocato.partita!).giocatoreDiTurnoId).toBe('ale');
});

it('dal bull si può passare al sorteggio, a partita cominciata no', () => {
  const s = partita();
  const avvio = { id: s.id, azione: 'avvio', revisione: 1 } as const;
  const bull = { ...s, ...transizione(s, 'ale', { ...avvio, modo: 'bull' }) } as Stanza;
  const deciso = transizione(bull, 'ale', { ...avvio, revisione: 2, modo: 'sorte' }, {}, () => 0.9);
  expect(deciso.partita!.set[0].legs[0].iniziaGiocatoreId).toBe('fra');
  const iniziata = { ...s, ...transizione(s, 'ale', turno) } as Stanza;
  expect(() => transizione(iniziata, 'ale', { ...avvio, revisione: 2, modo: 'sorte' })).toThrow();
});
