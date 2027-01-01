import { creaAllenamento, type Giocatore, type Partita } from '@dartcave/core';
import { randomUUID } from 'node:crypto';
import { unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let file: string;
let sqlite: DatabaseSync;

// Esegue le query su un vero file SQLite. Solo il ponte nativo di Expo è simulato.
vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => {
    sqlite = new DatabaseSync(file);
    return {
      getFirstAsync: async (sql: string, ...args: string[]) => sqlite.prepare(sql).get(...args) ?? null,
      getAllAsync: async (sql: string) => sqlite.prepare(sql).all(),
      runAsync: async (sql: string, ...args: string[]) => sqlite.prepare(sql).run(...args),
      execAsync: async (sql: string) => sqlite.exec(sql),
      closeAsync: async () => sqlite.close(),
      withTransactionAsync: async (operazione: () => Promise<void>) => {
        sqlite.exec('BEGIN');
        try {
          await operazione();
          sqlite.exec('COMMIT');
        } catch (errore) {
          sqlite.exec('ROLLBACK');
          throw errore;
        }
      },
    };
  },
}));

beforeEach(() => {
  file = join(tmpdir(), `dart-cave-${randomUUID()}.db`);
  vi.resetModules();
});

afterEach(() => {
  if (sqlite?.isOpen) sqlite.close();
  unlinkSync(file);
});

const sponsor = { marchio: 'fuorimuro', principale: 'leg-perso', altri: ['mollica', 'mezzanotte', 'tre-punte'] };
const fra: Giocatore = { sponsor, id: randomUUID(), nome: "D'Amico", creatoIl: '2026-01-01T10:00:00Z' };
const partita: Partita = {
  id: randomUUID(), versioneFormato: 1, creataIl: '2026-01-02T10:00:00Z',
  stato: 'in_corso', origine: 'locale',
  impostazioni: { punteggioIniziale: 501, legPerSet: 3, setPerPartita: 1, formatoScelto: 'primoA' },
  giocatori: [{ id: fra.id, nome: fra.nome }],
  set: [{ legs: [{ iniziaGiocatoreId: fra.id, turni: [{
    giocatoreId: fra.id, punteggio: 180, rimanentePrima: 501, bust: false,
    freccetteLanciate: 3, freccette: Array(3).fill({ settore: 20, moltiplicatore: 3 }),
    freccetteAlDoppio: 0, chiusura: false,
  }] }] }],
};

it('conserva giocatori e partita completa alla riapertura del file', async () => {
  const storage = await import('./index');
  expect(await storage.caricaPartita(partita.id)).toBeUndefined();
  await storage.salvaGiocatore(fra);
  await storage.salvaPartita(partita);
  sqlite.close();
  vi.resetModules();
  const riaperto = await import('./index');
  expect(await riaperto.elencoGiocatori()).toEqual([fra]);
  expect(await riaperto.caricaPartita(partita.id)).toEqual(partita);
});

it('ordina e aggiorna i giocatori senza alterare i nomi storici', async () => {
  const s = await import('./index');
  const altro = { ...fra, id: randomUUID(), nome: 'Anna' };
  const nuovo = { ...fra, nome: 'Zeno', colore: '#123456' };
  await s.salvaPartita(partita);
  await s.salvaGiocatore(fra);
  await s.salvaGiocatore(altro);
  await s.salvaGiocatore(nuovo);
  expect(await s.elencoGiocatori()).toEqual([altro, nuovo]);
  await s.eliminaGiocatore(fra.id);
  expect(await s.elencoGiocatori()).toEqual([altro]);
  expect(await s.elencoPartite()).toEqual([partita]);
});

it('rispetta la sequenza di scritture e letture senza duplicare le partite', async () => {
  const s = await import('./index');
  const seconda = { ...partita, id: randomUUID(), creataIl: '2026-02-01T10:00:00Z', origine: 'online' } as const;
  const aggiornata = { ...partita, stato: 'abbandonata' } as const;
  const [, , , lettura] = await Promise.all([
    s.salvaPartita(partita), s.salvaPartita(seconda), s.salvaPartita(aggiornata), s.caricaPartita(partita.id),
  ]);
  expect(lettura).toEqual(aggiornata);
  expect(await s.elencoPartite()).toEqual([seconda, aggiornata]);
});

it('elimina solo la partita richiesta', async () => {
  const s = await import('./index');
  const altra = { ...partita, id: randomUUID() };
  await s.salvaPartita(partita);
  await s.salvaPartita(altra);
  await s.eliminaPartita(partita.id);
  expect(await s.elencoPartite()).toEqual([altra]);
});

it('azzera le partite e conserva i giocatori', async () => {
  const s = await import('./index');
  await s.salvaGiocatore(fra);
  await s.salvaPartita(partita);
  await s.salvaPartita({ ...partita, id: randomUUID() });
  await s.eliminaTutteLePartite();
  expect(await s.elencoPartite()).toEqual([]);
  expect(await s.elencoGiocatori()).toEqual([fra]);
});

it('azzerando le partite restano i trofei già vinti', async () => {
  const s = await import('./index');
  await s.salvaGiocatore(fra);
  const turno = { giocatoreId: fra.id, punteggio: 180, rimanentePrima: 501, bust: false, freccetteLanciate: 3, chiusura: false } as const;
  await s.salvaPartita({ ...partita, stato: 'finita', giocatori: [{ id: fra.id, nome: fra.nome }, { id: 'altro', nome: 'Altro' }], set: [{ legs: [{ iniziaGiocatoreId: fra.id, turni: [turno] }] }] });
  await s.eliminaTutteLePartite();
  expect(await s.elencoPartite()).toEqual([]);
  expect((await s.elencoGiocatori())[0].trofei).toContain('p180.');
});

it('cancellando una partita riaperta spariscono i trofei che aveva già dato', async () => {
  const s = await import('./index');
  const quando = Math.floor(Date.parse(partita.creataIl) / 1000).toString(36);
  await s.salvaGiocatore({ ...fra, trofei: `leg.tle2k0.1;p180.${quando}.1` });
  await s.salvaPartita({ ...partita, giocatori: [{ id: fra.id, nome: fra.nome }, { id: 'altro', nome: 'Altro' }] });
  await s.eliminaPartita(partita.id);
  expect(await s.caricaPartita(partita.id)).toBeUndefined();
  expect((await s.elencoGiocatori())[0].trofei).toBe(`leg.tle2k0.1;x${quando}.${quando}.1`);
});

it('recupera da una copia senza toccare quello che c\'è già', async () => {
  const s = await import('./index');
  const adesso = { ...partita, stato: 'abbandonata' } as const;
  await s.salvaPartita(adesso);
  await s.salvaGiocatore({ ...fra, nome: 'Fra' });
  const vecchia = { ...partita, id: randomUUID(), creataIl: '2026-01-01T10:00:00Z' };
  const anna = { ...fra, id: randomUUID(), nome: 'Anna' };
  await s.recupera([fra, anna], [partita, vecchia]);
  expect(await s.elencoPartite()).toEqual([adesso, vecchia]);
  expect((await s.elencoGiocatori()).map((g) => g.nome)).toEqual(['Anna', 'Fra']);
  // Una partita senza data non entra, e nemmeno il resto della copia.
  await expect(s.recupera([], [{ ...partita, id: randomUUID() }, { ...partita, id: randomUUID(), creataIl: null as never }])).rejects.toThrow();
  expect(await s.elencoPartite()).toHaveLength(2);
});

it('chi usa il telefono è uno solo, sta in cima e si porta dietro l’account', async () => {
  const s = await import('./index');
  const anna: Giocatore = { ...fra, id: randomUUID(), nome: 'Anna' };
  await s.salvaGiocatore(fra);
  await s.salvaGiocatore(anna);
  expect(await s.mioGiocatore()).toBeUndefined();
  const online = { utente: 'u', nome: fra.nome };
  await s.scegliMio({ ...fra, mio: { online } });
  expect((await s.elencoGiocatori()).map((g) => g.id)).toEqual([fra.id, anna.id]);
  await s.scegliMio(anna);
  expect(await s.elencoGiocatori()).toEqual([{ ...anna, mio: { online } }, fra]);
});

it('una copia riporta chi sono solo se qui non l’ho ancora detto', async () => {
  const s = await import('./index');
  const mia: Giocatore = { ...fra, mio: {} };
  const altra: Giocatore = { ...fra, id: randomUUID(), nome: 'Zeno', mio: {} };
  await s.recupera([mia], []);
  expect((await s.mioGiocatore())?.id).toBe(fra.id);
  await s.recupera([altra], []);
  expect((await s.elencoGiocatori()).filter((g) => g.mio).map((g) => g.id)).toEqual([fra.id]);
});

it('propaga gli errori senza bloccare la coda o perdere dati', async () => {
  const s = await import('./index');
  await s.salvaPartita(partita);
  sqlite.exec('PRAGMA query_only = ON');
  await expect(s.salvaPartita({ ...partita, stato: 'finita' })).rejects.toThrow();
  sqlite.exec('PRAGMA query_only = OFF');
  expect(await s.caricaPartita(partita.id)).toEqual(partita);
});

it('rifiuta uno schema futuro senza sovrascriverlo', async () => {
  const s = await import('./index');
  sqlite = new DatabaseSync(file);
  sqlite.exec('PRAGMA user_version = 99');
  sqlite.close();
  await expect(s.elencoPartite()).rejects.toThrow('non supportata');
  sqlite = new DatabaseSync(file);
  expect(sqlite.prepare('PRAGMA user_version').get()?.user_version).toBe(99);
});

it('gli sponsor si sorteggiano una volta sola, anche per chi c’era già', async () => {
  const s = await import('./index');
  const { sponsor: _sponsor, ...senza } = fra;
  await s.salvaGiocatore(senza);
  await s.salvaGiocatore({ ...senza, id: randomUUID(), nome: 'Anna' });
  const [prima, insieme] = await Promise.all([s.elencoGiocatori(), s.elencoGiocatori()]);
  expect(insieme).toEqual(prima);
  expect(prima[0].sponsor!.principale).not.toBe(prima[1].sponsor!.principale);
  sqlite.close();
  vi.resetModules();
  expect(await (await import('./index')).elencoGiocatori()).toEqual(prima);
});

it('unisce due giocatori che sono la stessa persona, senza perdere partite', async () => {
  const { salvaGiocatore, salvaPartita, unisciGiocatori, elencoGiocatori, elencoPartite } = await import('./index');
  const amico: Giocatore = { ...fra, id: randomUUID(), nome: 'Fra', amico: { utente: 'u' } };
  await salvaGiocatore({ ...fra, canzoneIngresso: { nome: 'x', uri: 'y' } });
  await salvaGiocatore(amico);
  await salvaPartita(partita);
  await unisciGiocatori(fra.id, amico.id);
  expect(await elencoGiocatori()).toEqual([{ ...amico, canzoneIngresso: { nome: 'x', uri: 'y' }, voce: {} }]);
  const [p] = await elencoPartite();
  expect(p.giocatori[0].id).toBe(amico.id);
  expect(p.set[0].legs[0]).toMatchObject({ iniziaGiocatoreId: amico.id, turni: [{ giocatoreId: amico.id }] });
  expect(JSON.stringify(p)).not.toContain(fra.id);
});

it('non unisce due che si sono sfidati', async () => {
  const { salvaGiocatore, salvaPartita, unisciGiocatori, elencoGiocatori, elencoPartite } = await import('./index');
  const altro: Giocatore = { ...fra, id: randomUUID(), nome: 'Fra' };
  const sfida = { ...partita, giocatori: [...partita.giocatori, { id: altro.id, nome: altro.nome }] };
  await salvaGiocatore(fra);
  await salvaGiocatore(altro);
  await salvaPartita(sfida);
  await expect(unisciGiocatori(fra.id, altro.id)).rejects.toThrow('uno contro l’altro');
  expect(await elencoGiocatori()).toHaveLength(2);
  expect(await elencoPartite()).toEqual([sfida]);
});

it('gli allenamenti si salvano anche in un database di prima, e seguono il giocatore', async () => {
  const s = await import('./index');
  await s.salvaPartita(partita);
  // Com'era prima della 1.6.15: stessa versione, senza la tabella.
  sqlite.exec('DROP TABLE allenamenti');
  sqlite.close();
  vi.resetModules();
  const r = await import('./index');
  const al = creaAllenamento({ id: 'al', gioco: 'doppi', variante: 'corto', giocatori: [{ id: fra.id, nome: fra.nome }] });
  await r.salvaAllenamento(al);
  expect(await r.caricaAllenamento('al')).toEqual(al);
  expect(await r.elencoPartite()).toEqual([partita]);
  const amico: Giocatore = { ...fra, id: randomUUID(), amico: { utente: 'u' } };
  await r.salvaGiocatore(fra);
  await r.salvaGiocatore(amico);
  await r.unisciGiocatori(fra.id, amico.id);
  expect((await r.elencoAllenamenti())[0].giocatori[0].id).toBe(amico.id);
  // Una copia aggiunge solo quelli che mancano.
  await r.recupera([], [], [{ ...al, stato: 'finita' }, { ...al, id: 'altro' }]);
  expect((await r.elencoAllenamenti()).map((x) => [x.id, x.stato]).sort()).toEqual([['al', 'in_corso'], ['altro', 'in_corso']]);
  await r.eliminaAllenamento('al');
  expect(await r.elencoAllenamenti()).toHaveLength(1);
});
