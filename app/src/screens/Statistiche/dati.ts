import type { Partita } from '@dartcave/core';
import { rileggiSfide, sfideGiaLette } from '@/online/gruppo';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { nomeInPartita } from '@/profilo';
import { conAltriId, partecipanti } from './filtri';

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

/**
 * Le sfide di chi usa l'app giocate dall'altra parte, con gli ID di questa:
 * servono a contare il totale con chi si affronta sia online che sul telefono.
 * Vale solo per chi ha il profilo collegato a un account.
 */
export async function leggiAltrove(origine: Origine, utente?: string): Promise<Partita[]> {
  if (!utente) return [];
  const [profili, altre] = await Promise.all([elencoGiocatori(), leggiDati(origine === 'online' ? 'telefono' : 'online', utente, true)]);
  const coppie = profili.flatMap((g) => {
    const account = g.mio ? utente : g.amico?.utente;
    return account ? [[g.id, account] as const] : [];
  });
  return conAltriId(altre.partite, new Map(origine === 'online' ? coppie : coppie.map(([locale, account]) => [account, locale])));
}
