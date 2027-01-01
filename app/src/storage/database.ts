import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

// La versione dello schema SQLite è indipendente da VERSIONE_FORMATO di core.
const VERSIONE_SCHEMA = 1;

async function apriDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('dart-cave.db');
  try {
    const versione = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (!versione || versione.user_version > VERSIONE_SCHEMA) {
      throw new Error('Versione del database Dart Cave non supportata');
    }

    if (versione.user_version === 0) {
      await db.withTransactionAsync(async () => {
        // I nomi storici dei giocatori restano nella partita anche dopo una cancellazione.
        await db.execAsync(`
          CREATE TABLE giocatori (
            id TEXT PRIMARY KEY NOT NULL,
            dati TEXT NOT NULL
          );
          CREATE TABLE partite (
            id TEXT PRIMARY KEY NOT NULL,
            creataIl TEXT NOT NULL,
            dati TEXT NOT NULL
          );
          CREATE INDEX partite_per_data ON partite(creataIl DESC);
          PRAGMA user_version = 1;
        `);
      });
    }
    // Aggiunta dopo: senza alzare la versione, così un'app più vecchia apre ancora lo stesso file.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS allenamenti (
        id TEXT PRIMARY KEY NOT NULL,
        creataIl TEXT NOT NULL,
        dati TEXT NOT NULL
      );
    `);
    return db;
  } catch (errore) {
    await db.closeAsync();
    throw errore;
  }
}

let database: SQLiteDatabase | undefined;
let coda = Promise.resolve();

// Una lettura richiesta da FinePartita deve attendere il salvataggio di Gioco.
// Un errore viene restituito al chiamante senza bloccare le operazioni successive.
export function esegui<T>(operazione: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const risultato = coda.then(async () => {
    database ??= await apriDatabase();
    return operazione(database);
  });
  coda = risultato.then(() => undefined, () => undefined);
  return risultato;
}
