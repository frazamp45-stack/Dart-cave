import { creaAllenamento, creaPartita, registraTurno, type Giocatore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { componi, copieInOrdine, eOra, leggi, nomeCartella, nomeCopia } from './formato';

const fra: Giocatore = { id: 'f', nome: 'Francesco', creatoIl: '2026-12-19T10:00:00Z', colore: '#2F6BFF', canzoneIngresso: { uri: 'file:///x.mp3', nome: 'x' }, voce: { nome: { uri: 'file:///y', nome: 'y' } } };
const partita = registraTurno(creaPartita({
  id: 'p', giocatori: [{ id: 'f', nome: 'Francesco' }],
  impostazioni: { punteggioIniziale: 501, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
}), { tipo: 'totale', punteggio: 100 });
const adesso = new Date(2026, 11, 27, 15, 4, 9);

it('rilegge quello che ha scritto, senza gli audio del telefono', () => {
  const c = leggi(componi([fra], [partita], adesso));
  expect(c.partite).toEqual([partita]);
  expect(c.giocatori).toEqual([{ id: 'f', nome: 'Francesco', creatoIl: fra.creatoIl, colore: '#2F6BFF' }]);
});

it('porta anche gli allenamenti: una copia vecchia non li ha, uno sconosciuto si salta', () => {
  const al = creaAllenamento({ id: 'al', gioco: 'caso', variante: 'facile', giocatori: [{ id: 'f', nome: 'Francesco' }] });
  const nuovo = { ...al, id: 'x', gioco: 'futuro' as never };
  expect(leggi(componi([fra], [partita], adesso, [al, nuovo])).allenamenti).toEqual([al]);
  const { allenamenti: _via, ...vecchia } = JSON.parse(componi([fra], [partita], adesso));
  expect(leggi(JSON.stringify(vecchia))).toMatchObject({ partite: [{ id: 'p' }], allenamenti: [] });
});

it('rifiuta file estranei, tagliati, rovinati o più nuovi', () => {
  const testo = componi([fra], [partita], adesso);
  const cambia = (f: (c: ReturnType<typeof leggi>) => void) => { const c = JSON.parse(testo); f(c); return JSON.stringify(c); };
  expect(() => leggi('')).toThrow('non è una copia');
  expect(() => leggi('null')).toThrow('non è una copia');
  expect(() => leggi('{"partite":[]}')).toThrow('non è una copia');
  expect(() => leggi(testo.slice(0, -20))).toThrow('rovinato');
  expect(() => leggi(cambia((c) => { (c.partite[0] as { set?: unknown }).set = undefined; }))).toThrow('rovinata');
  expect(() => leggi(cambia((c) => { c.partite[0].versioneFormato = 99; }))).toThrow('aggiorna prima');
});

it('riconosce le sue copie in una cartella Android e lascia stare il resto', () => {
  const base = 'content://com.android.externalstorage.documents/tree/primary%3ADocuments%2FDart%20Cave%20Backup';
  const file = (n: string) => `${base}/document/primary%3ADocuments%2FDart%20Cave%20Backup%2F${encodeURIComponent(n)}`;
  const [a, b, c] = [nomeCopia(adesso), 'dart-cave-20261220-090000.json', 'dart-cave-20270103-080000 (1).json'].map(file);
  expect(copieInOrdine([b, file('foto.jpg'), a, file('spesa.json'), c])).toEqual([c, a, b]);
  expect(nomeCopia(adesso)).toBe('dart-cave-20261227-150409.json');
  expect(nomeCartella(base + '/')).toBe('Dart Cave Backup');
});

it('la copia si fa una volta alla settimana', () => {
  const dopo = (giorni: number) => new Date(adesso.getTime() + giorni * 86400000);
  expect(eOra(undefined, adesso)).toBe(true);
  expect(eOra(adesso.toISOString(), dopo(6.9))).toBe(false);
  expect(eOra(adesso.toISOString(), dopo(7))).toBe(true);
  expect(eOra(adesso.toISOString(), dopo(-3))).toBe(true);
  expect(eOra('boh', adesso)).toBe(true);
});
