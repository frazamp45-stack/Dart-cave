import { describe, expect, it } from 'vitest';
import { abbinaFile, chiaveNome } from './abbina';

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
