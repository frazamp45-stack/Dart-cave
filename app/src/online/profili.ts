import type { Giocatore } from '@dartcave/core';
import { cercaPerNome } from '../suoni/abbina';
import { sponsorValidi, type Sponsor } from '../sponsor';
import { magliaValida, type DatiMaglia } from '../ui/maglie';
import { coloriGiocatori } from '../ui/tema';

/** Quello che un amico fa sapere di sé quando ha Online aperto. Resta salvato anche dopo. */
export interface Visto {
  versione?: string;
  colore?: string;
  soprannome?: string;
  maglia?: DatiMaglia;
  sponsor?: Sponsor;
}

/** Arriva dal telefono di un altro: si tiene solo quello che ha la forma giusta. */
export function leggiVisto(dati: unknown): Visto {
  const { versione, colore, soprannome, maglia, sponsor } = (dati && typeof dati === 'object' ? dati : {}) as Record<string, unknown>;
  const pulito = typeof soprannome === 'string' ? soprannome.replace(/\p{Cc}/gu, '').trim().slice(0, 28) : '';
  return {
    ...(typeof versione === 'string' && /^\d+(\.\d+){2}$/.test(versione) && { versione }),
    ...(typeof colore === 'string' && coloriGiocatori.includes(colore) && { colore }),
    ...(pulito && { soprannome: pulito }),
    ...(magliaValida(maglia) && { maglia: magliaValida(maglia) }),
    ...(sponsorValidi(sponsor) && { sponsor: sponsorValidi(sponsor) }),
  };
}

/**
 * Colore, soprannome e audio di chi gioca online. Io ho quelli del mio Profilo,
 * gli altri quelli che hanno scelto loro. Finché non si sono visti, e per gli
 * audio, vale il giocatore di questo telefono con lo stesso nome.
 */
export function profiloOnline(g: { id: string; nome: string }, profili: Giocatore[], visti: Record<string, Visto | undefined>) {
  const io = profili.find((p) => p.mio?.online?.utente === g.id);
  const altri = profili.filter((p) => !p.mio?.online);
  const locale = io ?? cercaPerNome(g.nome, altri, (x) => [x.nome, x.soprannome]);
  const visto = io ? undefined : visti[g.id];
  return { io: !!io, locale, colore: visto?.colore ?? locale?.colore, soprannome: visto?.soprannome ?? locale?.soprannome,
    // Il colore e il disegno vanno insieme: chi ha scelto la tinta unita non prende la maglia segnata qui.
    maglia: visto?.colore ? visto.maglia : magliaValida(locale?.maglia),
    sponsor: visto?.sponsor ?? sponsorValidi(locale?.sponsor) };
}
