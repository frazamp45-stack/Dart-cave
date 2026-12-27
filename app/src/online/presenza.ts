import type { RealtimeChannel } from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import type { Giocatore } from '@dartcave/core';
import { VERSIONE } from '@/versione';
import { client, type Amico } from './client';
import { aspettoDi, leggiVisto, type Aspetto, type Visto } from './profili';

/**
 * Chi degli amici ha l'app aperta, con quale versione, e con che maglia e
 * soprannome gioca. Ogni amicizia ha il suo canale Realtime, col suo ID che
 * conoscono solo i due amici: passano solo questi dati. Non serve niente
 * sul server, ma arrivano solo quando i due hanno Online aperto insieme.
 */
type Presenze = Record<string, Visto & { online: boolean }>;

const CHIAVE = 'amiciVisti';
/** Prima della 1.6.2 si salvava solo la versione. */
const CHIAVE_VECCHIA = 'versioniAmici';
let presenze: Presenze = {};
let caricate = false;
let mio: Aspetto = {};
const canali = new Map<string, RealtimeChannel>();
const ascoltatori = new Set<() => void>();

function cambia(amico: string, dati: Presenze[string]) {
  presenze = { ...presenze, [amico]: { ...presenze[amico], ...dati } };
  ascoltatori.forEach((f) => f());
}

/** Quello che si è visto di ogni amico vale anche quando è scollegato. */
async function caricaVisti() {
  if (caricate) return;
  caricate = true;
  try {
    const salvati = JSON.parse((await Storage.getItemAsync(CHIAVE)) ?? 'null') as Record<string, unknown> | null;
    const vecchi = salvati ? {} : JSON.parse((await Storage.getItemAsync(CHIAVE_VECCHIA)) ?? '{}') as Record<string, unknown>;
    const tutti = salvati ?? Object.fromEntries(Object.entries(vecchi).map(([id, versione]) => [id, { versione }]));
    for (const [id, dati] of Object.entries(tutti)) cambia(id, { ...leggiVisto(dati), ...(presenze[id] ?? { online: false }) });
  } catch {
    // Senza appunti si aspetta di rivederli online.
  }
}

function salvaVisti() {
  void Storage.setItemAsync(CHIAVE, JSON.stringify(presenze)).catch(() => {});
}

const presentati = (canale: RealtimeChannel) => void canale.track({ versione: VERSIONE, ...mio });

/** Maglia e soprannome miei, da far vedere agli amici: se cambiano arrivano subito a chi è collegato. */
export function presentaMio(g?: Giocatore) {
  const nuovo = g ? aspettoDi(g) : {};
  if (JSON.stringify(nuovo) === JSON.stringify(mio)) return;
  mio = nuovo;
  for (const canale of canali.values()) if (canale.state === 'joined') presentati(canale);
}

/** L'ultimo aspetto visto di ogni amico: serve finché il server non lo tiene lui. */
export async function ultimiVisti(): Promise<Record<string, Visto>> {
  await caricaVisti();
  return presenze;
}

/** Si può richiamare a ogni aggiornamento degli amici: apre e chiude solo i canali cambiati. */
export function seguiPresenze(utente: string, amici: Amico[]) {
  void caricaVisti();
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
        const suo = canale.presenceState()[amico]?.at(-1);
        cambia(amico, suo ? { online: true, colSoprannome: undefined, soprannome: undefined, maglia: undefined, ...leggiVisto(suo) } : { online: false });
        if (suo) void caricaVisti().then(salvaVisti);
      })
      .subscribe((stato) => {
        if (stato === 'SUBSCRIBED') presentati(canale);
        else if (presenze[amico]?.online) cambia(amico, { online: false });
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
  void caricaVisti();
  ascoltatori.add(f);
  return () => { ascoltatori.delete(f); };
};
const leggi = () => presenze;

export function usePresenze(): Presenze {
  return useSyncExternalStore(ascolta, leggi, leggi);
}
