import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type Stato = { didJustFinish?: boolean; error?: string };
const finto = vi.hoisted(() => ({ lettori: [] as { avvisa: (s: object) => void; chiuso: boolean }[] }));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-document-picker', () => ({}));
vi.mock('expo-file-system', () => ({}));
vi.mock('expo-audio', () => ({
  setAudioModeAsync: async () => {},
  createAudioPlayer: () => {
    const l = {
      avvisa: (_: Stato) => {}, chiuso: false,
      addListener: (_: string, f: (s: Stato) => void) => { l.avvisa = f; },
      play: () => {}, pause: () => {}, remove: () => {}, seekTo: async () => {},
      release: () => { l.chiuso = true; },
    };
    finto.lettori.push(l);
    return l;
  },
}));

const { ferma, preparaSuonoTasto, suonaInFila, TASTO_MS } = await import('./index');
const audio = { uri: 'file:///a.m4a', nome: 'a.m4a' };

beforeEach(() => { finto.lettori.length = 0; vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it('ogni pezzo della presentazione chiude il suo lettore, anche in errore o se si salta', () => {
  const fine = vi.fn();
  suonaInFila([audio, undefined, audio, audio], { allaFine: fine });
  finto.lettori[0].avvisa({ didJustFinish: true });
  finto.lettori[1].avvisa({ error: 'non si apre' });
  expect(fine).not.toHaveBeenCalled();
  ferma();
  vi.runAllTimers();
  expect(finto.lettori.map((l) => l.chiuso)).toEqual([true, true, true]);
});

it('i lettori dei tasti si chiudono uscendo dalla partita', () => {
  preparaSuonoTasto(audio).libera();
  vi.advanceTimersByTime(TASTO_MS + 1);
  expect(finto.lettori.map((l) => l.chiuso)).toEqual([true, true, true]);
});
