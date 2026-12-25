import type { RealtimeChannel } from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import { VERSIONE } from '@/versione';
import { client, type Amico } from './client';

/**
 * Chi degli amici ha l'app aperta e con quale versione. Ogni amicizia ha il
 * suo canale Realtime, col suo ID che conoscono solo i due amici: passa solo
 * il numero di versione. Non serve niente sul server.
 */
type Presenze = Record<string, { online: boolean; versione?: string }>;

const CHIAVE = 'versioniAmici';
let presenze: Presenze = {};
let caricate = false;
const canali = new Map<string, RealtimeChannel>();
const ascoltatori = new Set<() => void>();

function cambia(amico: string, dati: Presenze[string]) {
  presenze = { ...presenze, [amico]: { ...presenze[amico], ...dati } };
  ascoltatori.forEach((f) => f());
}

/** L'ultima versione vista di ogni amico vale anche quando è scollegato. */
async function caricaVersioni() {
  if (caricate) return;
  caricate = true;
  try {
    const salvate = JSON.parse((await Storage.getItemAsync(CHIAVE)) ?? '{}') as Record<string, string>;
    for (const [id, versione] of Object.entries(salvate)) if (!presenze[id]?.versione) cambia(id, { online: !!presenze[id]?.online, versione });
  } catch {
    // Senza appunti si aspetta di rivederli online.
  }
}

function salvaVersioni() {
  const versioni = Object.fromEntries(Object.entries(presenze).flatMap(([id, p]) => (p.versione ? [[id, p.versione]] : [])));
  void Storage.setItemAsync(CHIAVE, JSON.stringify(versioni)).catch(() => {});
}

/** Si può richiamare a ogni aggiornamento degli amici: apre e chiude solo i canali cambiati. */
export function seguiPresenze(utente: string, amici: Amico[]) {
  void caricaVersioni();
  const accettate = amici.filter((a) => a.accettata);
  for (const [id, canale] of canali) {
    if (accettate.some((a) => a.id === id)) continue;
    canali.delete(id);
    void client!.removeChannel(canale);
  }
  for (const a of accettate) {
    if (canali.has(a.id)) continue;
    const amico = a.da === utente ? a.a : a.da;
    const canale = client!.channel('amicizia-' + a.id, { config: { presence: { key: utente } } });
    canali.set(a.id, canale);
    canale
      .on('presence', { event: 'sync' }, () => {
        const suo = canale.presenceState<{ versione?: string }>()[amico]?.at(-1);
        const versione = typeof suo?.versione === 'string' && /^\d+(\.\d+){2}$/.test(suo.versione) ? suo.versione : undefined;
        cambia(amico, { online: !!suo, versione: versione ?? presenze[amico]?.versione });
        if (versione) salvaVersioni();
      })
      .subscribe((stato) => {
        if (stato === 'SUBSCRIBED') void canale.track({ versione: VERSIONE });
        else if (presenze[amico]?.online) cambia(amico, { online: false, versione: presenze[amico].versione });
      });
  }
}

/** All'uscita dall'account. */
export function fermaPresenze() {
  for (const canale of canali.values()) void client!.removeChannel(canale);
  canali.clear();
  presenze = Object.fromEntries(Object.entries(presenze).map(([id, p]) => [id, { ...p, online: false }]));
  ascoltatori.forEach((f) => f());
}

const ascolta = (f: () => void) => {
  ascoltatori.add(f);
  return () => { ascoltatori.delete(f); };
};
const leggi = () => presenze;

export function usePresenze(): Presenze {
  return useSyncExternalStore(ascolta, leggi, leggi);
}
