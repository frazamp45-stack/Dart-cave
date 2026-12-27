import type { Partita } from '@dartcave/core';
import { client } from './client';
import { sfideFinite } from './finite';

const BLOCCO = 50;

/**
 * Le sfide concluse di tutto il gruppo, dalla più recente: le mie e quelle tra
 * i miei amici, e gli amici dei miei amici. Se il server non ha ancora la
 * funzione restano solo le mie.
 */
export async function sfideDelGruppo(utente: string): Promise<{ partite: Partita[]; delGruppo: boolean }> {
  const partite: Partita[] = [];
  let dopo: string | null = null;
  for (;;) {
    const { data, error }: { data: { id: string; partita: Partita }[] | null; error: { code: string } | null } =
      await client!.rpc('dc_sfide_gruppo', { dopo });
    if (error?.code === 'PGRST202') return { partite: ordina(await sfideFinite(utente)), delGruppo: false };
    if (error || !data) throw new Error('Statistiche non disponibili');
    partite.push(...data.map((s) => s.partita));
    if (data.length < BLOCCO) return { partite: ordina(partite), delGruppo: true };
    dopo = data[data.length - 1].id;
  }
}

type Gruppo = Awaited<ReturnType<typeof sfideDelGruppo>>;
let ultime: { utente: string; lette: Promise<Gruppo> } | undefined;

/** Come sopra, ma passando dalla classifica ai numeri di uno non riscarica tutto. */
export function sfideGiaLette(utente: string): Promise<Gruppo> {
  return ultime?.utente === utente ? ultime.lette : rileggiSfide(utente);
}

export function rileggiSfide(utente: string): Promise<Gruppo> {
  const lette = sfideDelGruppo(utente);
  ultime = { utente, lette };
  // Dopo un errore si riparte da capo.
  lette.catch(() => { if (ultime?.lette === lette) ultime = undefined; });
  return lette;
}

const ordina = (partite: Partita[]) => partite.sort((a, b) => b.creataIl.localeCompare(a.creataIl));
