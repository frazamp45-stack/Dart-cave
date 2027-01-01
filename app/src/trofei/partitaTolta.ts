import type { Giocatore, Partita } from '@dartcave/core';
import { momento, segnaPartita } from '@dartcave/stats';
import { sfideGiaLette } from '@/online/gruppo';
import { sincronizza } from '@/online/nome';
import { client } from '@/online/client';
import { idDi } from '@/profilo';
import { aggiornaGiocatori, elencoPartite } from '@/storage';

/** Dei trofei di un amico con il suo account decide lui: qui solo quelli delle partite giocate su questo telefono. */
export const puoTogliere = (g: Giocatore, quando: number, partite: Partita[]) => !g.amico
  || partite.some((p) => p.origine === 'locale' && momento(p) === quando && p.giocatori.some((x) => idDi(g).includes(x.id)));

/** Una partita con un punteggio scritto male non conta più per i trofei di uno, oppure torna a contare. */
export async function segnaPerTrofei(g: Giocatore, quando: number, conta: boolean): Promise<void> {
  const utente = (await client?.auth.getSession())?.data.session?.user.id;
  const [partite, online] = await Promise.all([elencoPartite(), utente ? sfideGiaLette(utente).then((s) => s.partite, () => []) : []]);
  const fatti = await aggiornaGiocatori((tutti) => tutti.filter((x) => x.id === g.id)
    .map((x) => ({ ...x, trofei: segnaPartita([...partite, ...online], idDi(x), x.trofei, quando, conta) })));
  if (!fatti) throw new Error('Giocatore assente');
  // Agli amici arriva subito; senza rete, al prossimo giro.
  if (g.mio) void sincronizza(true).catch(() => {});
}
