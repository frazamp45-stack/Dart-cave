import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import Storage from 'expo-sqlite/kv-store';
import { Platform, Share } from 'react-native';
import { elencoAllenamenti, elencoGiocatori, elencoPartite } from '@/storage';
import { componi, copieInOrdine, DA_TENERE, eOra, leggi, nomeCopia, type Copia } from './formato';

/**
 * Copia di sicurezza di giocatori e partite. Su Android va in una cartella
 * scelta una volta, che resta anche se si toglie l'app: una alla settimana,
 * all'apertura, tenendo le ultime due. Su iPhone il permesso su una cartella
 * finisce quando si chiude l'app, quindi lì la copia si salva a mano.
 */
export const conCartella = Platform.OS === 'android';

export interface StatoCopie {
  /** Indirizzo della cartella scelta. */
  cartella?: string;
  ultima?: string;
  /** L'ultima copia automatica non è riuscita. */
  errore?: boolean;
  /** Ha risposto «Non ora» all'avviso in Home. */
  rimandata?: boolean;
}

const CHIAVE = 'copieDiSicurezza';

export async function statoCopie(): Promise<StatoCopie> {
  try {
    return JSON.parse((await Storage.getItemAsync(CHIAVE)) ?? '{}');
  } catch {
    return {};
  }
}

async function segna(nuovo: Partial<StatoCopie>): Promise<StatoCopie> {
  const stato = { ...(await statoCopie()), ...nuovo };
  await Storage.setItemAsync(CHIAVE, JSON.stringify(stato));
  return stato;
}

export const rimanda = () => segna({ rimandata: true });

/** Fa scegliere la cartella. `undefined` se si torna indietro senza scegliere. */
export async function scegliCartella(): Promise<StatoCopie | undefined> {
  let cartella: string;
  try {
    cartella = (await Directory.pickDirectoryAsync()).uri;
  } catch {
    return undefined;
  }
  return segna({ cartella, errore: false, rimandata: false });
}

const nellaCartella = (cartella: string) => copieInOrdine(new Directory(cartella).list().map((f) => f.uri));

/** L'ultima copia già presente nella cartella, es. dopo aver reinstallato l'app. */
export async function ultimaInCartella(cartella: string): Promise<Copia | undefined> {
  for (const uri of nellaCartella(cartella)) {
    try {
      return leggi(await new File(uri).text());
    } catch {
      // Rovinata: si prova quella prima.
    }
  }
  return undefined;
}

let inCorso: Promise<StatoCopie> | undefined;

/** Scrive una copia nella cartella, la rilegge per sicurezza e poi toglie quelle oltre le ultime due. */
export function copiaInCartella(): Promise<StatoCopie> {
  inCorso ??= scrivi().finally(() => { inCorso = undefined; });
  return inCorso;
}

async function scrivi(): Promise<StatoCopie> {
  const { cartella } = await statoCopie();
  if (!cartella) throw new Error('Scegli prima la cartella.');
  try {
    const adesso = new Date();
    const testo = componi(await elencoGiocatori(), await elencoPartite(), adesso, await elencoAllenamenti());
    const file = new Directory(cartella).createFile(nomeCopia(adesso), 'application/json');
    try {
      await file.write(testo);
      if ((await file.text()) !== testo) throw new Error('Copia incompleta');
    } catch (e) {
      // Una copia a metà non deve prendere il posto di una buona.
      file.delete();
      throw e;
    }
    for (const uri of nellaCartella(cartella).slice(DA_TENERE)) new File(uri).delete();
    return await segna({ ultima: adesso.toISOString(), errore: false });
  } catch {
    await segna({ errore: true });
    throw new Error('Copia non riuscita. Controlla che la cartella ci sia ancora, o sceglila di nuovo.');
  }
}

/** All'apertura dell'app: fa la copia se è passata una settimana. Senza partite non copia niente, per non buttare via quelle buone. */
export async function copiaSettimanale(quantePartite: number): Promise<StatoCopie> {
  const stato = await statoCopie();
  if (!conCartella || !stato.cartella || !quantePartite || !eOra(stato.ultima, new Date())) return stato;
  return copiaInCartella().catch(statoCopie);
}

/** Senza cartella: su iPhone apre la condivisione («Salva su File»), sul web scarica il file. */
export async function esportaCopia(): Promise<void> {
  const adesso = new Date();
  const testo = componi(await elencoGiocatori(), await elencoPartite(), adesso, await elencoAllenamenti());
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    a.download = nomeCopia(adesso);
    a.click();
    URL.revokeObjectURL(a.href);
    return;
  }
  const file = new File(Paths.cache, nomeCopia(adesso));
  await file.write(testo);
  await Share.share({ url: file.uri });
}

/** Fa scegliere un file di copia e lo legge. `undefined` se si torna indietro senza scegliere. */
export async function apriCopia(): Promise<Copia | undefined> {
  const scelta = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  const file = scelta.assets?.[0];
  if (scelta.canceled || !file) return undefined;
  return leggi(Platform.OS === 'web' ? await (await fetch(file.uri)).text() : await new File(file.uri).text());
}
