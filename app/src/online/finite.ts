import type { Partita } from '@dartcave/core';
import { client } from './client';

/** Tutte le sfide concluse dell'account, a blocchi di 50. */
export async function sfideFinite(utente: string): Promise<Partita[]> {
  const partite: Partita[] = [];
  let dopo = '';
  for (;;) {
    const richiesta = client!.from('dc_stanze').select('id,partita').eq('fase', 'finita')
      .or('host.eq.' + utente + ',ospite.eq.' + utente).order('id').limit(50);
    if (dopo) richiesta.gt('id', dopo);
    const { data, error } = await richiesta;
    if (error) throw error;
    partite.push(...data.map((s) => s.partita));
    if (data.length < 50) return partite;
    dopo = data[data.length - 1].id;
  }
}

/** La mia ultima sfida conclusa, senza scaricarle tutte. */
export async function ultimaSfida(utente: string): Promise<Partita | undefined> {
  const { data, error } = await client!.from('dc_stanze').select('partita').eq('fase', 'finita').not('partita', 'is', null)
    .or('host.eq.' + utente + ',ospite.eq.' + utente).order('aggiornata', { ascending: false }).limit(1);
  if (error) throw error;
  return data[0]?.partita;
}
