import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { nuovoId, type AudioLocale } from '@dartcave/core';
import { precaricaWeb, suonaWeb } from './audioWeb';
import { abbinaFile, cercaPerNome, type EventoAbbinato } from './abbina';

/**
 * Suoni personali: file audio scelti dal telefono (Android e iPhone).
 * I file vengono copiati nella memoria dell'app e restano SOLO su quel
 * telefono: niente cloud, niente repo.
 */

/**
 * Momenti a cui si può dare un suono proprio: i pezzi comuni del
 * presentatore (prematch), la freccetta sui tasti e i suoni delle feste.
 */
export type EventoSuono = EventoAbbinato | '180' | 'bigfish' | 'checkout' | 'alti';

/** La voce del presentatore per un giocatore: «Francescooo!» e «Inizia Francesco!». */
export interface Voce {
  nome?: AudioLocale;
  inizia?: AudioLocale;
}

export type ImpostazioniSuoni = Partial<Record<EventoSuono, AudioLocale>> & {
  /** Voci caricate in blocco, per nome (`chiaveNome`): valgono per ogni giocatore che si chiama così. */
  voci?: Record<string, Voce>;
};

/** La voce di un giocatore: quella scelta nel profilo, altrimenti quella col suo nome. */
export function voceDi(suoni: ImpostazioniSuoni | null, nome: string, profilo?: Voce): Voce {
  const voci = suoni?.voci ?? {};
  const comune = voci[cercaPerNome(nome, Object.keys(voci), (k) => [k]) ?? ''];
  return { nome: profilo?.nome ?? comune?.nome, inizia: profilo?.inizia ?? comune?.inizia };
}

const web = Platform.OS === 'web';
const CHIAVE_WEB = 'dartcave-suoni';
/** Sul web gli audio valgono finché la pagina è aperta: questi sono ancora buoni. */
const ancoraBuoni = new Set<string>();

function fileImpostazioni(): File {
  return new File(Paths.document, 'suoni.json');
}

function cartellaSuoni(): Directory {
  const d = new Directory(Paths.document, 'suoni');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

function salvateWeb(): ImpostazioniSuoni {
  try {
    // Un audio di una visita precedente non si apre più: lo si toglie.
    return JSON.parse(globalThis.localStorage?.getItem(CHIAVE_WEB) ?? '{}', (_, v) =>
      typeof v?.uri === 'string' && !ancoraBuoni.has(v.uri) ? undefined : v,
    ) as ImpostazioniSuoni;
  } catch {
    return {};
  }
}

/**
 * L'anteprima web può avere già dentro gli audio del presentatore
 * (`anteprima-web.py --audio`): la pagina ne elenca gli indirizzi in
 * `__dcAudio`. Quelli scelti a mano vincono.
 */
function conPreinstallati(suoni: ImpostazioniSuoni): ImpostazioniSuoni {
  const indirizzi = (globalThis as { __dcAudio?: string[] }).__dcAudio ?? [];
  const tutti: ImpostazioniSuoni = { ...suoni, voci: { ...suoni.voci } };
  for (const uri of indirizzi) {
    const nome = uri.slice(uri.lastIndexOf('/') + 1);
    const posto = abbinaFile(nome);
    if (posto?.tipo === 'evento') tutti[posto.evento] ??= { uri, nome };
    else if (posto) tutti.voci![posto.chi] = { [posto.quale]: { uri, nome }, ...tutti.voci![posto.chi] };
  }
  precaricaWeb([
    ...Object.entries(tutti).flatMap(([chiave, a]) => (chiave === 'voci' ? [] : [(a as AudioLocale).uri])),
    ...Object.values(tutti.voci!).flatMap((v) => [v.nome, v.inizia].flatMap((a) => (a ? [a.uri] : []))),
  ]);
  return tutti;
}

export async function caricaImpostazioniSuoni(): Promise<ImpostazioniSuoni> {
  try {
    if (web) return conPreinstallati(salvateWeb());
    const f = fileImpostazioni();
    if (!f.exists) return {};
    return JSON.parse(await f.text()) as ImpostazioniSuoni;
  } catch {
    return {};
  }
}

export async function salvaImpostazioniSuoni(impostazioni: ImpostazioniSuoni): Promise<void> {
  const testo = JSON.stringify(impostazioni);
  if (web) {
    globalThis.localStorage?.setItem(CHIAVE_WEB, testo);
    return;
  }
  const f = fileImpostazioni();
  if (!f.exists) f.create();
  await f.write(testo);
}

/**
 * Apre il selettore file del telefono per scegliere un audio (mp3, m4a, wav...)
 * e lo copia nella memoria dell'app. Null se l'utente annulla.
 */
export async function scegliAudio(): Promise<AudioLocale | null> {
  const scelta = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
  if (scelta.canceled || !scelta.assets?.[0]) return null;
  return copia(scelta.assets[0]);
}

async function copia(asset: DocumentPicker.DocumentPickerAsset): Promise<AudioLocale> {
  const nome = asset.name ?? 'audio';
  // Sul web non c'è memoria permanente: l'audio vale solo finché la pagina è aperta.
  if (web) {
    ancoraBuoni.add(asset.uri);
    return { uri: asset.uri, nome };
  }
  const estensione = nome.includes('.') ? nome.slice(nome.lastIndexOf('.')) : '.mp3';
  const destinazione = new File(cartellaSuoni(), `${nuovoId()}${estensione}`);
  await new File(asset.uri).copy(destinazione);
  return { uri: destinazione.uri, nome };
}

/**
 * Sceglie più audio in una volta e li mette al loro posto dal nome del file
 * (vedi `abbinaFile`). Quelli che non riconosce non vengono copiati e
 * tornano in `ignorati`. Null se l'utente annulla.
 */
export async function caricaInBlocco(suoni: ImpostazioniSuoni): Promise<{ suoni: ImpostazioniSuoni; caricati: number; ignorati: string[] } | null> {
  const scelta = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: true });
  if (scelta.canceled || !scelta.assets?.length) return null;
  const nuovi: ImpostazioniSuoni = { ...suoni, voci: { ...suoni.voci } };
  const sostituiti: (AudioLocale | undefined)[] = [];
  const ignorati: string[] = [];
  let caricati = 0;
  for (const asset of scelta.assets) {
    const posto = abbinaFile(asset.name ?? '');
    if (!posto) {
      ignorati.push(asset.name ?? 'audio');
      continue;
    }
    const audio = await copia(asset);
    if (posto.tipo === 'evento') {
      sostituiti.push(nuovi[posto.evento]);
      nuovi[posto.evento] = audio;
    } else {
      sostituiti.push(nuovi.voci![posto.chi]?.[posto.quale]);
      nuovi.voci![posto.chi] = { ...nuovi.voci![posto.chi], [posto.quale]: audio };
    }
    caricati++;
  }
  // I vecchi file si cancellano solo quando i nuovi sono salvati.
  await salvaImpostazioniSuoni(nuovi);
  sostituiti.forEach(eliminaAudio);
  return { suoni: nuovi, caricati, ignorati };
}

/** Cancella dal telefono un audio copiato con scegliAudio. */
export function eliminaAudio(audio: AudioLocale | undefined): void {
  if (!audio || web) return;
  try {
    const f = new File(audio.uri);
    if (f.exists && f.uri.includes('/suoni/')) f.delete();
  } catch {
    // Se il file non c'è più va bene lo stesso.
  }
}

// ---------------------------------------------------------------------------
// Riproduzione: un solo audio personale alla volta.
// ---------------------------------------------------------------------------

let corrente: AudioPlayer | null = null;
let fermaWeb: (() => void) | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let modoImpostato = false;

function impostaModo(): void {
  if (modoImpostato) return;
  modoImpostato = true;
  // Su iPhone suona anche con il tasto silenzioso attivo.
  void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
}

/**
 * `remove()` da solo non basta: il lettore resta nella memoria del telefono, e
 * dopo una partita ce ne sono così tanti che Android non ne apre più. I nuovi
 * vanno in errore e la presentazione passa muta. `release()` lo chiude davvero.
 */
function chiudi(p: AudioPlayer): void {
  try {
    p.pause();
    p.remove();
  } catch {
    // già fermo
  }
  // Fuori dall'avviso di fine brano, che arriva dal lettore stesso.
  setTimeout(() => {
    try {
      p.release();
    } catch {
      // già chiuso
    }
  }, 0);
}

/**
 * Suona un audio locale. Si ferma da solo dopo `massimoMs` (se dato) e
 * chiama `allaFine` quando il brano finisce o viene fermato dal timer.
 */
export function suona(audio: AudioLocale, opzioni: { massimoMs?: number; allaFine?: () => void } = {}): void {
  ferma();
  if (web) {
    let finito = false;
    const fine = () => {
      if (finito) return;
      finito = true;
      ferma();
      opzioni.allaFine?.();
    };
    fermaWeb = suonaWeb(audio.uri, fine);
    if (opzioni.massimoMs) timer = setTimeout(fine, opzioni.massimoMs);
    return;
  }
  impostaModo();
  const player = createAudioPlayer({ uri: audio.uri });
  corrente = player;
  let finito = false;
  const fine = () => {
    if (finito) return;
    finito = true;
    if (corrente === player) ferma();
    opzioni.allaFine?.();
  };
  player.addListener('playbackStatusUpdate', (stato) => {
    // Un file che non si apre non deve bloccare la fila.
    if (stato.didJustFinish || stato.error) fine();
  });
  player.play();
  if (opzioni.massimoMs) timer = setTimeout(fine, opzioni.massimoMs);
}

/**
 * Suona più audio uno dopo l'altro (es. «Il primo sfidante...» e poi il nome).
 * Gli audio mancanti si saltano. `allaFine` arriva dopo l'ultimo.
 */
export function suonaInFila(audio: (AudioLocale | undefined)[], opzioni: { massimoUltimoMs?: number; allaFine?: () => void } = {}): void {
  const fila = audio.filter((a): a is AudioLocale => !!a);
  const prossimo = (i: number) => {
    if (i >= fila.length) {
      opzioni.allaFine?.();
      return;
    }
    const ultimo = i === fila.length - 1;
    suona(fila[i], { massimoMs: ultimo ? (opzioni.massimoUltimoMs ?? 60000) : 15000, allaFine: () => prossimo(i + 1) });
  };
  prossimo(0);
}

/** Ferma l'audio personale in corso, se c'è. */
export function ferma(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  fermaWeb?.();
  fermaWeb = undefined;
  const p = corrente;
  corrente = null;
  if (p) chiudi(p);
}

// ---------------------------------------------------------------------------
// La freccetta sui tasti: parte subito, si può sovrapporre a sé stessa e non
// ferma gli altri audio.
// ---------------------------------------------------------------------------

export interface SuonoTasto {
  suona: () => void;
  libera: () => void;
}

/** Un colpo è breve: se il file è lungo se ne sente solo l'inizio. */
export const TASTO_MS = 1500;

/** Prepara l'audio dei tasti. Tre lettori a turno, così anche toccando in fretta si sente ogni colpo. */
export function preparaSuonoTasto(audio: AudioLocale): SuonoTasto {
  if (web) {
    precaricaWeb([audio.uri]);
    return {
      suona: () => {
        const ferma = suonaWeb(audio.uri, () => {});
        setTimeout(ferma, TASTO_MS);
      },
      libera: () => {},
    };
  }
  impostaModo();
  const lettori = [0, 1, 2].map(() => ({ player: createAudioPlayer({ uri: audio.uri }), timer: undefined as ReturnType<typeof setTimeout> | undefined }));
  let turno = 0;
  return {
    suona: () => {
      const l = lettori[turno++ % lettori.length];
      clearTimeout(l.timer);
      void l.player.seekTo(0).catch(() => {});
      l.player.play();
      l.timer = setTimeout(() => l.player.pause(), TASTO_MS);
    },
    // Il colpo che ha chiuso la partita finisce di suonare.
    libera: () => {
      setTimeout(() => lettori.forEach((l) => { clearTimeout(l.timer); chiudi(l.player); }), TASTO_MS);
    },
  };
}
