import type { Partita } from '@dartcave/core';
import { rileggiSfide, sfideGiaLette } from '@/online/gruppo';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { nomeInPartita } from '@/profilo';
import { partecipanti } from './filtri';

export type Origine = 'online' | 'telefono';

export interface Dati {
  partite: Partita[];
  nomi: Map<string, string>;
  /** Il server è ancora quello vecchio: arrivano solo le mie sfide. */
  soloMie: boolean;
  /** Chi usa il telefono, con l'ID che ha in queste partite. */
  io?: string;
}

/** Le partite di una delle due parti, nella stessa forma: da qui in poi le schermate sono le stesse. */
export async function leggiDati(origine: Origine, utente?: string, giaLette = false): Promise<Dati> {
  if (origine === 'telefono') {
    const [profili, partite] = await Promise.all([elencoGiocatori(), elencoPartite()]);
    const conNome = profili.map((g) => ({ id: g.id, nome: nomeInPartita(g) }));
    return { partite, nomi: partecipanti(conNome, partite), soloMie: false, io: profili.find((g) => g.mio)?.id };
  }
  if (!utente) return { partite: [], nomi: new Map(), soloMie: false };
  const { partite, delGruppo } = await (giaLette ? sfideGiaLette : rileggiSfide)(utente);
  // Le più recenti sono davanti: di ognuno vale l'ultimo nome usato.
  return { partite, nomi: partecipanti([], partite), soloMie: !delGruppo, io: utente };
}
