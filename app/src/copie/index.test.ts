import type { Partita } from '@dartcave/core';
import { creaPartita } from '@dartcave/core';
import { beforeEach, expect, it, vi } from 'vitest';

// Una cartella Android finta: come quella vera, un permesso perso fa fallire tutto.
const finto = vi.hoisted(() => ({
  file: new Map<string, string>(), memoria: new Map<string, string>(), permesso: true, rovina: false, partite: [] as unknown[],
}));
const CARTELLA = 'content://documents/tree/primary%3ADocuments%2FDart%20Cave%20Backup';

vi.mock('react-native', () => ({ Platform: { OS: 'android' }, Share: {} }));
vi.mock('expo-document-picker', () => ({}));
vi.mock('expo-sqlite/kv-store', () => ({ default: {
  getItemAsync: async (k: string) => finto.memoria.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => { finto.memoria.set(k, v); },
} }));
vi.mock('@/storage', () => ({ elencoGiocatori: async () => [], elencoAllenamenti: async () => [], elencoPartite: async () => finto.partite }));
vi.mock('expo-file-system', () => {
  const controlla = () => { if (!finto.permesso) throw new Error('Permesso perso'); };
  class File {
    constructor(public uri: string) {}
    async text() { controlla(); return finto.file.get(this.uri)!; }
    async write(t: string) { controlla(); finto.file.set(this.uri, finto.rovina ? t.slice(0, 9) : t); }
    delete() { controlla(); finto.file.delete(this.uri); }
  }
  class Directory {
    constructor(public uri: string) {}
    static async pickDirectoryAsync() { return new Directory(CARTELLA); }
    list() { controlla(); return [...finto.file.keys()].map((u) => new File(u)); }
    createFile(nome: string) {
      controlla();
      const f = new File(`${this.uri}/document/${encodeURIComponent('primary:Documents/Dart Cave Backup/' + nome)}`);
      finto.file.set(f.uri, '');
      return f;
    }
  }
  return { File, Directory, Paths: {} };
});

const { copiaInCartella, copiaSettimanale, scegliCartella, statoCopie, ultimaInCartella } = await import('./index');
const partita: Partita = creaPartita({ id: 'p', giocatori: [{ id: 'f', nome: 'Fra' }], impostazioni: { punteggioIniziale: 501, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } });
const nomi = () => [...finto.file.keys()].map((u) => decodeURIComponent(u).split('/').pop());

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 27, 10));
  Object.assign(finto, { permesso: true, rovina: false, partite: [partita] });
  finto.file.clear();
  finto.memoria.clear();
  await scegliCartella();
});

it('una copia alla settimana, restano le ultime due e gli altri file', async () => {
  finto.file.set(`${CARTELLA}/document/${encodeURIComponent('x/foto.jpg')}`, 'foto');
  for (let giorno = 27; giorno <= 27 + 22; giorno++) {
    vi.setSystemTime(new Date(2026, 11, giorno, 10));
    await copiaSettimanale(1);
  }
  expect(nomi()).toEqual(['foto.jpg', 'dart-cave-20270110-100000.json', 'dart-cave-20270117-100000.json']);
  expect((await ultimaInCartella(CARTELLA))?.partite).toEqual([partita]);
});

it('senza partite non copia, per non buttare via le copie buone', async () => {
  await copiaSettimanale(0);
  expect(finto.file.size).toBe(0);
});

it('una copia scritta male non resta e non toglie le altre', async () => {
  await copiaInCartella();
  vi.setSystemTime(new Date(2026, 11, 28, 10));
  await copiaInCartella();
  finto.rovina = true;
  vi.setSystemTime(new Date(2027, 0, 9, 10));
  expect(await copiaSettimanale(1)).toMatchObject({ errore: true });
  expect(nomi()).toEqual(['dart-cave-20261227-100000.json', 'dart-cave-20261228-100000.json']);
});

it('se la cartella non c\'è più lo segna, e riprova dopo', async () => {
  finto.permesso = false;
  expect(await copiaSettimanale(1)).toMatchObject({ errore: true });
  finto.permesso = true;
  expect((await copiaSettimanale(1)).errore).toBe(false);
  expect((await statoCopie()).ultima).toBeDefined();
  expect(finto.file.size).toBe(1);
});
