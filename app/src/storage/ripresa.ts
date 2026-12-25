import type { Freccetta, Partita } from '@dartcave/core';
import Storage from 'expo-sqlite/kv-store';

/**
 * Piccoli appunti per riprendere una partita da dove si era rimasti. Non fanno
 * parte del formato dati: se mancano o non si leggono si gioca lo stesso.
 */
const APERTA = 'ultimaPartitaAperta';
const VISITA = 'visitaInCorso';

const quantiTurni = (p: Partita) => p.set.reduce((n, s) => n + s.legs.reduce((m, l) => m + l.turni.length, 0), 0);

export async function segnaPartitaAperta(id: string): Promise<void> {
  await Storage.setItemAsync(APERTA, id).catch(() => {});
}

export async function ultimaPartitaAperta(): Promise<string | undefined> {
  return (await Storage.getItemAsync(APERTA).catch(() => null)) ?? undefined;
}

/** Le freccette di un turno iniziato e non finito (vuoto = nessuna). */
export async function salvaVisita(p: Partita, freccette: Freccetta[]): Promise<void> {
  await Storage.setItemAsync(`${VISITA}:${p.id}`, JSON.stringify({ turni: quantiTurni(p), freccette })).catch(() => {});
}

/** Valgono solo se la partita è ferma allo stesso turno di quando sono state salvate. */
export async function caricaVisita(p: Partita): Promise<Freccetta[]> {
  try {
    const testo = await Storage.getItemAsync(`${VISITA}:${p.id}`);
    const v = testo ? (JSON.parse(testo) as { turni: number; freccette: Freccetta[] }) : null;
    return v && p.stato === 'in_corso' && v.turni === quantiTurni(p) ? v.freccette : [];
  } catch {
    return [];
  }
}
