import 'react-native-url-polyfill/auto';
import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import type { Comando, Stanza } from '../../../online/gioco';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chiave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Le sessioni possono superare i limiti del portachiavi di iOS.
const portachiavi = {
  async getItem(key: string) {
    const n = Number(await SecureStore.getItemAsync(key));
    if (!n) return null;
    const parti = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(key + '.' + i)));
    return parti.includes(null) ? null : parti.join('');
  },
  async removeItem(key: string) {
    const n = Number(await SecureStore.getItemAsync(key));
    await SecureStore.deleteItemAsync(key);
    await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.deleteItemAsync(key + '.' + i)));
  },
  async setItem(key: string, value: string) {
    await portachiavi.removeItem(key);
    const parti = value.match(/[\s\S]{1,450}/gu) ?? [];
    await Promise.all(parti.map((v, i) => SecureStore.setItemAsync(key + '.' + i, v)));
    await SecureStore.setItemAsync(key, String(parti.length));
  },
};

export const client = url && chiave?.startsWith('sb_publishable_') ? createClient(url, chiave, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : portachiavi,
    persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
  },
}) : null;

if (client && Platform.OS !== 'web') {
  AppState.addEventListener('change', (stato) => {
    if (stato === 'active') client.auth.startAutoRefresh();
    else client.auth.stopAutoRefresh();
  });
}

export type Profilo = { id: string; nome: string; codice: string; /** Manca se il server è prima della 1.6.2. */ dati?: unknown };
export type Amico = { id: string; da: string; a: string; accettata: boolean; nome: string };
export type Dati = { profilo: Profilo | null; amici: Amico[]; stanze: Stanza[] };

export async function leggi(stanza: string): Promise<Dati> {
  const db = client!;
  const stanze = db.from('dc_stanze').select('*').order('aggiornata', { ascending: false });
  const [p, a, visibili] = await Promise.all([
    db.from('dc_profili').select('*').maybeSingle<Profilo>(),
    db.rpc('dc_contatti'),
    stanza ? stanze.or('fase.in.(invito,in_corso),id.eq.' + stanza) : stanze.in('fase', ['invito', 'in_corso']),
  ]);
  if (p.error || a.error || visibili.error) throw new Error('Connessione non disponibile');
  return { profilo: p.data, amici: a.data, stanze: visibili.data as Stanza[] };
}

export async function operazione(nome: string, parametri: Record<string, unknown>) {
  const { error } = await client!.rpc(nome, parametri);
  if (error?.code === '23505') throw new Error('Richiesta o sfida già presente.');
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'Operazione non riuscita. Aggiorna e riprova.');
}

/** Toglie il mio ultimo turno. Le funzioni del server pubblicate prima della 1.6.0 non lo sanno fare. */
export async function correggi(id: string, revisione: number) {
  try {
    await invia({ id, revisione, azione: 'annulla' });
  } catch (e) {
    const vecchio = e instanceof Error && (e.message === 'Azione non valida' || e.message === 'Stanza conclusa');
    throw vecchio ? new Error('Il server va ancora aggiornato: per ora il tiro non si può correggere.') : e;
  }
}

export async function invia(comando: Comando) {
  const { error } = await client!.functions.invoke('partita', { body: comando });
  if (!error) return;
  if (error instanceof FunctionsHttpError) {
    const dati = await error.context.json().catch(() => null);
    if (dati?.messaggio) throw new Error(dati.messaggio);
  }
  throw new Error('Invio non riuscito. Controlla e riprova.');
}
