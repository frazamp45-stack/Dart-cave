import type { Allenamento, Partita } from '@dartcave/core';
import { useSyncExternalStore } from 'react';
import { client } from '@/online/client';
import { sfideRecenti } from '@/online/gruppo';
import { elencoAllenamenti, elencoGiocatori, elencoPartite } from '@/storage';
import { annunciDi, trofeiNuovi, trofeiNuoviAllenamento, type Annuncio, type NuoviDi } from './nuovi';

let coda: Annuncio[] = [];
let numero = 0;
const visti = new Set<string>();
const ascoltatori = new Set<() => void>();
const cambia = (nuova: Annuncio[]) => {
  coda = nuova;
  ascoltatori.forEach((f) => f());
};

/** Con la rete lenta l'avviso non aspetta: bastano le partite del telefono e i trofei già salvati. */
const ATTESA_MS = 2000;
async function online(): Promise<Partita[]> {
  const utente = (await client?.auth.getSession())?.data.session?.user.id;
  if (!utente) return [];
  return Promise.race([sfideRecenti(utente).then((s) => s.partite), new Promise<Partita[]>((fatto) => setTimeout(() => fatto([]), ATTESA_MS))]);
}

/** A partita appena finita. `soloId`: online si annunciano i miei, quelli dell'altro li vede lui. */
export async function annunciaTrofei(partita: Partita, soloId?: string): Promise<void> {
  try {
    const [giocatori, partite, sfide] = await Promise.all([elencoGiocatori(), elencoPartite(), online().catch(() => [])]);
    const gruppi = trofeiNuovi(partita, giocatori, [...partite, ...sfide])
      .filter(({ g }) => !soloId || g.id === soloId || g.mio?.online?.utente === soloId);
    accoda(gruppi, partita.id);
  } catch {
    // Senza avviso i trofei restano comunque nel riepilogo e nel Profilo.
  }
}

/** Ad allenamento appena finito. Gli altri trofei non servono, quindi non si aspetta la rete. */
export async function annunciaTrofeiAllenamento(al: Allenamento): Promise<void> {
  try {
    const [giocatori, partite, allenamenti] = await Promise.all([elencoGiocatori(), elencoPartite(), elencoAllenamenti()]);
    accoda(trofeiNuoviAllenamento(al, giocatori, partite, allenamenti), al.id);
  } catch {
    // Come sopra.
  }
}

function accoda(gruppi: NuoviDi[], id: string) {
  const nuovi = annunciDi(gruppi, id, visti).map((a): Annuncio => ({ ...a, id: ++numero }));
  if (nuovi.length) cambia([...coda, ...nuovi]);
}

/** Questo è passato: avanti il prossimo. */
export const togliAnnuncio = (id: number) => cambia(coda.filter((a) => a.id !== id));
/** Si è aperto un trofeo: gli altri non si mettono davanti alla sua pagina. */
export const svuotaAnnunci = () => cambia([]);

const ascolta = (f: () => void) => {
  ascoltatori.add(f);
  return () => { ascoltatori.delete(f); };
};
const primo = () => coda[0];
export const useAnnuncio = () => useSyncExternalStore(ascolta, primo, primo);
