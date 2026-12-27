import type { Partita } from '@dartcave/core';
import { rileggiSfide, sfideGiaLette } from '@/online/gruppo';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { partecipanti } from './filtri';

export type Origine = 'online' | 'telefono';

export interface Dati {
  partite: Partita[];
  nomi: Map<string, string>;
  /** Il server è ancora quello vecchio: arrivano solo le mie sfide. */
  soloMie: boolean;
}

/** Le partite di una delle due parti, nella stessa forma: da qui in poi le schermate sono le stesse. */
export async function leggiDati(origine: Origine, utente?: string, giaLette = false): Promise<Dati> {
  if (origine === 'telefono') {
    const [profili, partite] = await Promise.all([elencoGiocatori(), elencoPartite()]);
    return { partite, nomi: partecipanti(profili, partite), soloMie: false };
  }
  if (!utente) return { partite: [], nomi: new Map(), soloMie: false };
  const { partite, delGruppo } = await (giaLette ? sfideGiaLette : rileggiSfide)(utente);
  // Le più recenti sono davanti: di ognuno vale l'ultimo nome usato.
  return { partite, nomi: partecipanti([], partite), soloMie: !delGruppo };
}
