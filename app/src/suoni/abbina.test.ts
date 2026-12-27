import { describe, expect, it } from 'vitest';
import { abbinaFile, cercaPerNome, chiaveNome } from './abbina';

describe('abbinaFile', () => {
  it('riconosce i pezzi comuni', () => {
    expect(abbinaFile('benvenuto.m4a')).toEqual({ tipo: 'evento', evento: 'presentazione' });
    expect(abbinaFile('Primo Sfidante.mp3')).toEqual({ tipo: 'evento', evento: 'primoSfidante' });
    expect(abbinaFile('Freccetta.mp3')).toEqual({ tipo: 'evento', evento: 'tasto' });
    expect(abbinaFile('game-on (1).m4a')).toEqual({ tipo: 'evento', evento: 'gameOn' });
  });

  it('riconosce le voci dei giocatori', () => {
    expect(abbinaFile('nome-francesco.m4a')).toEqual({ tipo: 'voce', quale: 'nome', chi: 'francesco' });
    expect(abbinaFile('inizia-Giada.m4a')).toEqual({ tipo: 'voce', quale: 'inizia', chi: 'giada' });
  });

  it('ignora gli altri file', () => {
    expect(abbinaFile('WhatsApp Audio 2026-12-19.m4a')).toBeNull();
    expect(abbinaFile('nome-.m4a')).toBeNull();
    expect(abbinaFile('constructor.m4a')).toBeNull();
  });

  it('confronta i nomi senza accenti né maiuscole', () => {
    expect(chiaveNome(' Nicolò B ')).toBe('nicolo-b');
  });
});

describe('cercaPerNome', () => {
  const gruppo = [{ n: 'Francesco', s: 'Bulletpruf' }, { n: 'Alessio', s: 'Barato' }, { n: 'Alice', s: 'Doc' }, { n: 'Giada', s: 'The Queen of the Cave' }];
  const cerca = (nome: string) => cercaPerNome(nome, gruppo, (g) => [g.n, g.s])?.n;

  it('riconosce nomi, soprannomi e abbreviazioni', () => {
    expect(['francesco', 'Fra', 'Fra 🎯', 'BARATO', 'Ale', 'Francesco Z'].map(cerca)).toEqual(['Francesco', 'Francesco', 'Francesco', 'Alessio', 'Alessio', 'Francesco']);
  });

  it('nel dubbio non sceglie nessuno', () => {
    expect(['Al', 'Marco', '', '🎯'].map(cerca)).toEqual([undefined, undefined, undefined, undefined]);
    expect(cercaPerNome('Ale', ['Alessio', 'Alessandra'], (n) => [n])).toBeUndefined();
  });
});
