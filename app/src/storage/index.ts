import type { Allenamento, Giocatore, Partita } from '@dartcave/core';
import { leggiTrofei, momento, scriviTrofei, segnaPartita, trofeiDi, unisciTrofei } from '@dartcave/stats';
import { sorteggiaSponsor, sponsorValidi, type Sponsor } from '../sponsor';
import { coloreAttuale } from '../ui/tema';
import { idDi } from '../profilo';
import { esegui } from './database';

type Riga = { dati: string };

const SALVA_GIOCATORE = 'INSERT INTO giocatori (id, dati) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET dati = excluded.dati';

export async function elencoGiocatori(): Promise<Giocatore[]> {
  const giocatori = await esegui(async (db) => {
    const letti = (await db.getAllAsync<Riga>('SELECT dati FROM giocatori')).map((r): Giocatore => JSON.parse(r.dati));
    // Chi non ha ancora gli sponsor li sorteggia qui, una volta sola: nuovo, di una versione vecchia o preso da una copia.
    const presi = letti.map((g) => sponsorValidi(g.sponsor)).filter((x): x is Sponsor => !!x);
    for (const g of letti) {
      if (g.sponsor) continue;
      g.sponsor = sorteggiaSponsor(presi);
      presi.push(g.sponsor);
      await db.runAsync(SALVA_GIOCATORE, g.id, JSON.stringify(g));
    }
    return letti;
  });
  // Mantiene l'ordinamento locale anche per nomi accentati.
  return giocatori.map((g) => (g.colore ? { ...g, colore: coloreAttuale(g.colore) } : g)).sort((a, b) => Number(!!b.mio) - Number(!!a.mio) || a.nome.localeCompare(b.nome));
}

/** Il giocatore di chi usa questo telefono. In `elencoGiocatori` è sempre il primo. */
export async function mioGiocatore(): Promise<Giocatore | undefined> {
  return (await elencoGiocatori()).find((g) => g.mio);
}

/**
 * Da adesso chi usa il telefono è `g`, nuovo o già salvato. Le sue partite
 * restano sue. L'account online è della persona: passa dal giocatore di prima.
 */
export async function scegliMio(g: Giocatore): Promise<void> {
  const prima = await mioGiocatore();
  // Un amico ha già il suo account: quello di prima non passa a lui.
  const { amico, ...resto } = g;
  const online = g.mio?.online ?? (amico ? undefined : prima?.mio?.online);
  const nuovo: Giocatore = { ...resto, mio: { ...g.mio, ...(online && { online }) } };
  await esegui((db) => db.withTransactionAsync(async () => {
    if (prima && prima.id !== g.id) {
      const { mio: _mio, ...altro } = prima;
      await db.runAsync(SALVA_GIOCATORE, altro.id, JSON.stringify(altro));
    }
    await db.runAsync(SALVA_GIOCATORE, nuovo.id, JSON.stringify(nuovo));
  }));
}

export async function salvaGiocatore(g: Giocatore): Promise<void> {
  const { id } = g;
  const dati = JSON.stringify(g);
  await esegui((db) => db.runAsync(SALVA_GIOCATORE, id, dati));
}

/** Legge tutti i giocatori e salva quelli che `cambia` restituisce, senza che nel frattempo altri li tocchino. */
export async function aggiornaGiocatori(cambia: (tutti: Giocatore[]) => Giocatore[]): Promise<number> {
  await elencoGiocatori();
  return esegui(async (db) => {
    const righe = await db.getAllAsync<Riga>('SELECT dati FROM giocatori');
    const nuovi = cambia(righe.map((r) => JSON.parse(r.dati)));
    await db.withTransactionAsync(async () => {
      for (const g of nuovi) await db.runAsync(SALVA_GIOCATORE, g.id, JSON.stringify(g));
    });
    return nuovi.length;
  });
}

export class PartitaInComune extends Error {}

/**
 * Due giocatori che sono la stessa persona diventano uno: le partite di `via`
 * passano a `resta`, che tiene il suo aspetto. O tutto o niente.
 */
export async function unisciGiocatori(via: string, resta: string): Promise<void> {
  await esegui((db) => db.withTransactionAsync(async () => {
    const giocatori = (await db.getAllAsync<Riga>('SELECT dati FROM giocatori')).map((r): Giocatore => JSON.parse(r.dati));
    const [a, b] = [via, resta].map((id) => giocatori.find((g) => g.id === id));
    if (!a || !b || a === b) throw new Error('Giocatore assente');
    const sue = async <T extends Partita | Allenamento>(tabella: string) => (await db.getAllAsync<Riga>(`SELECT dati FROM ${tabella}`))
      .map((r): T => JSON.parse(r.dati)).filter((p) => p.giocatori.some((g) => g.id === via));
    const [partite, allenamenti] = [await sue<Partita>('partite'), await sue<Allenamento>('allenamenti')];
    if ([...partite, ...allenamenti].some((p) => p.giocatori.some((g) => g.id === resta))) throw new PartitaInComune('Hanno giocato una partita uno contro l’altro: non sono la stessa persona.');
    // L'id compare in giocatori, turni, chi inizia e vincitori: è unico, quindi si cambia in tutto il testo.
    const conResta = (p: object) => JSON.stringify(p).split(JSON.stringify(via)).join(JSON.stringify(resta));
    for (const p of partite) await db.runAsync('UPDATE partite SET dati = ? WHERE id = ?', conResta(p), p.id);
    for (const al of allenamenti) await db.runAsync('UPDATE allenamenti SET dati = ? WHERE id = ?', conResta(al), al.id);
    const unito: Giocatore = { ...b, canzoneIngresso: b.canzoneIngresso ?? a.canzoneIngresso, voce: { ...a.voce, ...b.voce },
      ...(a.trofei && { trofei: scriviTrofei(unisciTrofei(leggiTrofei(a.trofei), leggiTrofei(b.trofei))) }) };
    await db.runAsync(SALVA_GIOCATORE, unito.id, JSON.stringify(unito));
    await db.runAsync('DELETE FROM giocatori WHERE id = ?', via);
  }));
}

export async function eliminaGiocatore(id: string): Promise<void> {
  await esegui((db) => db.runAsync('DELETE FROM giocatori WHERE id = ?', id));
}

/** Salva (o aggiorna) una partita, anche in corso. */
export async function salvaPartita(p: Partita): Promise<void> {
  const { id, creataIl } = p;
  const dati = JSON.stringify(p);
  await esegui((db) => db.runAsync(
    `INSERT INTO partite (id, creataIl, dati) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET creataIl = excluded.creataIl, dati = excluded.dati`,
    id, creataIl, dati,
  ));
}

/**
 * Cancella per sempre una partita (per esempio una in corso che non si finirà).
 * Se era finita, e riaperta per correggerla, i trofei già salvati da lì non valgono più.
 */
export async function eliminaPartita(id: string): Promise<void> {
  await esegui((db) => db.withTransactionAsync(async () => {
    const riga = await db.getFirstAsync<Riga>('SELECT dati FROM partite WHERE id = ?', id);
    if (!riga) return;
    const partita: Partita = JSON.parse(riga.dati);
    const quando = momento(partita);
    for (const { dati } of await db.getAllAsync<Riga>('SELECT dati FROM giocatori')) {
      const g: Giocatore = JSON.parse(dati);
      if (!partita.giocatori.some((x) => idDi(g).includes(x.id)) || !Object.values(leggiTrofei(g.trofei)).some((t) => t.quando === quando)) continue;
      await db.runAsync(SALVA_GIOCATORE, g.id, JSON.stringify({ ...g, trofei: segnaPartita([], idDi(g), g.trofei, quando, false) }));
    }
    await db.runAsync('DELETE FROM partite WHERE id = ?', id);
  }));
}

/** Cancella per sempre tutte le partite del telefono. I giocatori restano, con i trofei già vinti, e anche gli allenamenti. */
export async function eliminaTutteLePartite(): Promise<void> {
  await esegui((db) => db.withTransactionAsync(async () => {
    const leggi = async <T>(tabella: string) => (await db.getAllAsync<Riga>(`SELECT dati FROM ${tabella}`)).map((r): T => JSON.parse(r.dati));
    const partite = await leggi<Partita>('partite');
    for (const g of await leggi<Giocatore>('giocatori')) {
      const trofei = scriviTrofei(trofeiDi(partite, idDi(g), g.trofei).daSalvare);
      if (trofei && trofei !== g.trofei) await db.runAsync(SALVA_GIOCATORE, g.id, JSON.stringify({ ...g, trofei }));
    }
    await db.runAsync('DELETE FROM partite');
  }));
}

export async function caricaPartita(id: string): Promise<Partita | undefined> {
  const riga = await esegui((db) => db.getFirstAsync<Riga>('SELECT dati FROM partite WHERE id = ?', id));
  return riga ? JSON.parse(riga.dati) : undefined;
}

/**
 * Aggiunge giocatori, partite e allenamenti di una copia di sicurezza. Quello che c'è già
 * sul telefono non cambia: la copia può essere più vecchia. O entra tutto o niente.
 * Se qui si è già detto chi si è, resta quello.
 */
export async function recupera(giocatori: Giocatore[], partite: Partita[], allenamenti: Allenamento[] = []): Promise<void> {
  const conMio = !!(await mioGiocatore());
  await esegui((db) => db.withTransactionAsync(async () => {
    for (const { mio, ...altro } of giocatori) {
      const g = mio && !conMio ? { ...altro, mio } : altro;
      await db.runAsync('INSERT INTO giocatori (id, dati) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', g.id, JSON.stringify(g));
    }
    for (const p of partite) await db.runAsync('INSERT INTO partite (id, creataIl, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING', p.id, p.creataIl, JSON.stringify(p));
    for (const al of allenamenti) await db.runAsync('INSERT INTO allenamenti (id, creataIl, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING', al.id, al.creataIl, JSON.stringify(al));
  }));
}

/** Tutte le partite, dalla più recente. */
export async function elencoPartite(): Promise<Partita[]> {
  const righe = await esegui((db) => db.getAllAsync<Riga>('SELECT dati FROM partite ORDER BY creataIl DESC'));
  return righe.map((r) => JSON.parse(r.dati));
}

/** Salva (o aggiorna) un allenamento, anche a metà. */
export async function salvaAllenamento(al: Allenamento): Promise<void> {
  const { id, creataIl } = al;
  const dati = JSON.stringify(al);
  await esegui((db) => db.runAsync(
    'INSERT INTO allenamenti (id, creataIl, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET dati = excluded.dati',
    id, creataIl, dati,
  ));
}

export async function eliminaAllenamento(id: string): Promise<void> {
  await esegui((db) => db.runAsync('DELETE FROM allenamenti WHERE id = ?', id));
}

export async function caricaAllenamento(id: string): Promise<Allenamento | undefined> {
  const riga = await esegui((db) => db.getFirstAsync<Riga>('SELECT dati FROM allenamenti WHERE id = ?', id));
  return riga ? JSON.parse(riga.dati) : undefined;
}

/** Tutti gli allenamenti, dal più recente. */
export async function elencoAllenamenti(): Promise<Allenamento[]> {
  const righe = await esegui((db) => db.getAllAsync<Riga>('SELECT dati FROM allenamenti ORDER BY creataIl DESC'));
  return righe.map((r) => JSON.parse(r.dati));
}
