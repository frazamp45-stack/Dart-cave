/**
 * Salvataggio sul telefono (compito M2, amico).
 *
 * Per ora tiene tutto in memoria (si perde chiudendo l'app), così le schermate
 * funzionano da subito. M2 sostituisce l'interno con un salvataggio vero
 * (es. expo-sqlite), SENZA cambiare i nomi e i parametri delle funzioni:
 * le usano anche le schermate di Claude.
 */
import type { Giocatore, Partita } from '@dartcave/core';

const giocatori = new Map<string, Giocatore>();
const partite = new Map<string, Partita>();

export async function elencoGiocatori(): Promise<Giocatore[]> {
  return [...giocatori.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function salvaGiocatore(g: Giocatore): Promise<void> {
  giocatori.set(g.id, g);
}

export async function eliminaGiocatore(id: string): Promise<void> {
  giocatori.delete(id);
}

/** Salva (o aggiorna) una partita, anche in corso. */
export async function salvaPartita(p: Partita): Promise<void> {
  partite.set(p.id, p);
}

export async function caricaPartita(id: string): Promise<Partita | undefined> {
  return partite.get(id);
}

/** Tutte le partite, dalla più recente. */
export async function elencoPartite(): Promise<Partita[]> {
  return [...partite.values()].sort((a, b) => b.creataIl.localeCompare(a.creataIl));
}
