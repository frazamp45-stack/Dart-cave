import type { Giocatore } from '@dartcave/core';
import { adotta, allineamento, collega, nomeOnline } from '@/profilo';
import { mioGiocatore, salvaGiocatore } from '@/storage';
import { operazione } from './client';

const invia = (g: Giocatore) => operazione('dc_profilo', { nickname: nomeOnline(g) });

/** Crea il profilo online, o gli dà il nome del Profilo, e collega i due. */
export async function usaNomeDelProfilo(g: Giocatore, utente: string): Promise<void> {
  await invia(g);
  await salvaGiocatore(collega(g, utente));
}

/** Il contrario: il Profilo prende il nome che gli amici conoscono già. */
export const tieniNomeOnline = (g: Giocatore, nome: string, utente: string) => salvaGiocatore(adotta(g, nome, utente));

/** Manda al server un nome cambiato in Profilo. Se non è ancora collegato non fa niente. */
export async function mandaNome(g: Giocatore, utente: string): Promise<void> {
  if (g.mio?.online?.utente !== utente || allineamento(g, utente, '') !== 'manda') return;
  await invia(g);
  // Intanto il Profilo può essere cambiato ancora: si segna solo il nome mandato.
  const adesso = await mioGiocatore();
  if (adesso?.mio) await salvaGiocatore({ ...adesso, mio: { ...adesso.mio, online: { utente, nome: nomeOnline(g) } } });
}
