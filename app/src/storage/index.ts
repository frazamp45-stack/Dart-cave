import type { Giocatore, Partita } from '@dartcave/core';
import { coloreAttuale } from '../ui/tema';
import { esegui } from './database';

type Riga = { dati: string };

export async function elencoGiocatori(): Promise<Giocatore[]> {
  const righe = await esegui((db) => db.getAllAsync<Riga>('SELECT dati FROM giocatori'));
  // Mantiene l'ordinamento locale anche per nomi accentati.
  return righe.map((r): Giocatore => {
    const g: Giocatore = JSON.parse(r.dati);
    return g.colore ? { ...g, colore: coloreAttuale(g.colore) } : g;
  }).sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function salvaGiocatore(g: Giocatore): Promise<void> {
  const { id } = g;
  const dati = JSON.stringify(g);
  await esegui((db) => db.runAsync(
    'INSERT INTO giocatori (id, dati) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET dati = excluded.dati',
    id, dati,
  ));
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
 */
export async function recupera(giocatori: Giocatore[], partite: Partita[]): Promise<void> {
  await esegui((db) => db.withTransactionAsync(async () => {
    for (const g of giocatori) await db.runAsync('INSERT INTO giocatori (id, dati) VALUES (?, ?) ON CONFLICT(id) DO NOTHING', g.id, JSON.stringify(g));
    for (const p of partite) await db.runAsync('INSERT INTO partite (id, creataIl, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING', p.id, p.creataIl, JSON.stringify(p));
  }));
}

/** Tutte le partite, dalla più recente. */
export async function elencoPartite(): Promise<Partita[]> {
  const righe = await esegui((db) => db.getAllAsync<Riga>('SELECT dati FROM partite ORDER BY creataIl DESC'));
  return righe.map((r) => JSON.parse(r.dati));
}
