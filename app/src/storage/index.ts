import type { Giocatore, Partita } from '@dartcave/core';
import { sorteggiaSponsor, sponsorValidi, type Sponsor } from '../sponsor';
import { coloreAttuale } from '../ui/tema';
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
  const online = g.mio?.online ?? prima?.mio?.online;
  const nuovo: Giocatore = { ...g, mio: { ...g.mio, ...(online && { online }) } };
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

/** Cancella per sempre una partita (per esempio una in corso che non si finirà). */
export async function eliminaPartita(id: string): Promise<void> {
  await esegui((db) => db.runAsync('DELETE FROM partite WHERE id = ?', id));
}

/** Cancella per sempre tutte le partite del telefono. I giocatori restano. */
export async function eliminaTutteLePartite(): Promise<void> {
  await esegui((db) => db.runAsync('DELETE FROM partite'));
}

export async function caricaPartita(id: string): Promise<Partita | undefined> {
  const riga = await esegui((db) => db.getFirstAsync<Riga>('SELECT dati FROM partite WHERE id = ?', id));
  return riga ? JSON.parse(riga.dati) : undefined;
}

/**
 * Aggiunge giocatori e partite di una copia di sicurezza. Quello che c'è già
 * sul telefono non cambia: la copia può essere più vecchia. O entra tutto o niente.
 * Se qui si è già detto chi si è, resta quello.
 */
export async function recupera(giocatori: Giocatore[], partite: Partita[]): Promise<void> {
  const conMio = !!(await mioGiocatore());
  await esegui((db) => db.withTransactionAsync(async () => {
    for (const { mio, ...altro } of giocatori) {
      const g = mio && !conMio ? { ...altro, mio } : altro;
      await db.runAsync('INSERT INTO giocatori (id, dati) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', g.id, JSON.stringify(g));
    }
    for (const p of partite) await db.runAsync('INSERT INTO partite (id, creataIl, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING', p.id, p.creataIl, JSON.stringify(p));
  }));
}

/** Tutte le partite, dalla più recente. */
export async function elencoPartite(): Promise<Partita[]> {
  const righe = await esegui((db) => db.getAllAsync<Riga>('SELECT dati FROM partite ORDER BY creataIl DESC'));
  return righe.map((r) => JSON.parse(r.dati));
}
