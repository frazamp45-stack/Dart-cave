import { andamentoDi, statoPartita, VARIANTI, VERSIONE_FORMATO, type Allenamento, type Giocatore, type Partita } from '@dartcave/core';

/** Quanto passa tra una copia automatica e l'altra, e quante se ne tengono. */
const OGNI_MS = 7 * 24 * 60 * 60 * 1000;
export const DA_TENERE = 2;

/** Quello che c'è in un file di copia: tutto ciò che è salvato sul telefono, tranne gli audio. */
export interface Copia {
  app: 'dart-cave';
  versioneCopia: 1;
  creataIl: string;
  giocatori: Giocatore[];
  partite: Partita[];
  /** Nelle copie prima della 1.6.15 non c'è. */
  allenamenti?: Allenamento[];
}

/** Gli audio puntano a file di questo telefono: altrove non esistono, quindi non si copiano. */
export function componi(giocatori: Giocatore[], partite: Partita[], adesso: Date, allenamenti: Allenamento[] = []): string {
  const copia: Copia = {
    app: 'dart-cave',
    versioneCopia: 1,
    creataIl: adesso.toISOString(),
    giocatori: giocatori.map(({ canzoneIngresso: _canzone, voce: _voce, ...g }) => g),
    partite,
    allenamenti,
  };
  return JSON.stringify(copia);
}

/** Legge un file di copia. Lancia un errore, da mostrare, se non è una copia intera e leggibile. */
export function leggi(testo: string): Copia {
  let c: Partial<Copia> | null;
  try {
    c = JSON.parse(testo);
  } catch {
    throw new Error('Il file non è una copia di Dart Cave, o è rovinato.');
  }
  if (c?.app !== 'dart-cave' || !Array.isArray(c.giocatori) || !Array.isArray(c.partite) || typeof c.creataIl !== 'string') {
    throw new Error('Il file non è una copia di Dart Cave.');
  }
  if (c.versioneCopia !== 1 || c.partite.some((p) => p?.versioneFormato > VERSIONE_FORMATO)) {
    throw new Error('La copia viene da una versione più nuova: aggiorna prima l’app.');
  }
  if (!c.giocatori.every((g) => g?.id && typeof g.nome === 'string') || !c.partite.every(leggibile)) {
    throw new Error('La copia è rovinata: provane un’altra.');
  }
  // Un minigioco che questa versione non conosce si salta: il resto della copia vale lo stesso.
  return { ...(c as Copia), allenamenti: Array.isArray(c.allenamenti) ? c.allenamenti.filter(giocabile) : [] };
}

function leggibile(p: Partita): boolean {
  try {
    return !!p.id && !Number.isNaN(Date.parse(p.creataIl)) && statoPartita(p).punteggi.every((x) => Number.isFinite(x.rimanente));
  } catch {
    return false;
  }
}

function giocabile(al: Allenamento): boolean {
  try {
    return !!al.id && !Number.isNaN(Date.parse(al.creataIl)) && (VARIANTI[al.gioco] as readonly string[]).includes(al.variante) && andamentoDi(al).giocatori.length > 0;
  } catch {
    return false;
  }
}

const NOME = /dart-cave-(\d{8}-\d{6})[^/]*\.json$/;

/** Il nome porta data e ora, così in ordine alfabetico sono anche in ordine di tempo. */
export function nomeCopia(d: Date): string {
  const due = (n: number) => String(n).padStart(2, '0');
  return `dart-cave-${d.getFullYear()}${due(d.getMonth() + 1)}${due(d.getDate())}-${due(d.getHours())}${due(d.getMinutes())}${due(d.getSeconds())}.json`;
}

/** Solo le nostre copie, dalla più recente: gli altri file della cartella non si toccano mai. */
export function copieInOrdine(indirizzi: string[]): string[] {
  const quando = (uri: string) => NOME.exec(decodeURIComponent(uri))?.[1];
  return indirizzi.filter(quando).sort((a, b) => quando(b)!.localeCompare(quando(a)!));
}

/** Tocca fare la copia? Se l'orologio è tornato indietro si fa, invece di aspettare. */
export function eOra(ultima: string | undefined, adesso: Date): boolean {
  const passato = ultima ? adesso.getTime() - Date.parse(ultima) : NaN;
  return !(passato >= 0 && passato < OGNI_MS);
}

/** Il nome della cartella da mostrare, ricavato dal suo indirizzo Android. */
export function nomeCartella(uri: string): string {
  return decodeURIComponent(uri).replace(/\/+$/, '').split(/[/:]/).pop() || 'Cartella scelta';
}
