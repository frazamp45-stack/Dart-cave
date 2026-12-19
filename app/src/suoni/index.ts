import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { nuovoId, type AudioLocale } from '@dartcave/core';

/**
 * Suoni personali: file audio scelti dal telefono (Android e iPhone).
 * I file vengono copiati nella memoria dell'app e restano SOLO su quel
 * telefono: niente cloud, niente repo.
 */

/**
 * Momenti a cui si può dare un suono proprio: i pezzi comuni del
 * presentatore (prematch) e i suoni delle feste.
 */
export type EventoSuono =
  | 'presentazione' // «Benvenuti nella Dart Cave!»
  | 'primoSfidante'
  | 'avversario'
  | 'ancora'
  | 'precedenti'
  | 'gameOn'
  | '180'
  | 'bigfish'
  | 'checkout'
  | 'alti';

export type ImpostazioniSuoni = Partial<Record<EventoSuono, AudioLocale>>;

const web = Platform.OS === 'web';
const CHIAVE_WEB = 'dartcave-suoni';

function fileImpostazioni(): File {
  return new File(Paths.document, 'suoni.json');
}

function cartellaSuoni(): Directory {
  const d = new Directory(Paths.document, 'suoni');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export async function caricaImpostazioniSuoni(): Promise<ImpostazioniSuoni> {
  try {
    if (web) return JSON.parse(globalThis.localStorage?.getItem(CHIAVE_WEB) ?? '{}') as ImpostazioniSuoni;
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
  const asset = scelta.assets[0];
  const nome = asset.name ?? 'audio';
  // Sul web non c'è memoria permanente: l'audio vale solo finché la pagina è aperta.
  if (web) return { uri: asset.uri, nome };
  const estensione = nome.includes('.') ? nome.slice(nome.lastIndexOf('.')) : '.mp3';
  const destinazione = new File(cartellaSuoni(), `${nuovoId()}${estensione}`);
  await new File(asset.uri).copy(destinazione);
  return { uri: destinazione.uri, nome };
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
let timer: ReturnType<typeof setTimeout> | undefined;
let modoImpostato = false;

/**
 * Suona un audio locale. Si ferma da solo dopo `massimoMs` (se dato) e
 * chiama `allaFine` quando il brano finisce o viene fermato dal timer.
 */
export function suona(audio: AudioLocale, opzioni: { massimoMs?: number; allaFine?: () => void } = {}): void {
  ferma();
  if (!modoImpostato) {
    modoImpostato = true;
    // Su iPhone suona anche con il tasto silenzioso attivo.
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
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
    if (stato.didJustFinish) fine();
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
    suona(fila[i], { massimoMs: ultimo ? opzioni.massimoUltimoMs : 15000, allaFine: () => prossimo(i + 1) });
  };
  prossimo(0);
}

/** Ferma l'audio personale in corso, se c'è. */
export function ferma(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  const p = corrente;
  corrente = null;
  if (p) {
    try {
      p.pause();
      p.remove();
    } catch {
      // già fermo
    }
  }
}
