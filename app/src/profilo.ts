import { nuovoId, type Giocatore } from '@dartcave/core';
import { coloriGiocatori } from './ui/tema';

/** Lo stesso limite del server per il nome online. */
export const MASSIMO_NOME = 28;

/** Il nome con cui un giocatore compare in partita, in classifica e online. */
export function nomeInPartita(g: Pick<Giocatore, 'nome' | 'soprannome' | 'mio' | 'amico'>): string {
  return ((g.mio ?? g.amico)?.colSoprannome && g.soprannome) || g.nome;
}

/** Il soprannome da mostrare accanto al nome, se non è già quello che fa da nome. */
export function soprannomeAccanto(nome: string, soprannome?: string): string | undefined {
  return soprannome && soprannome.toLowerCase() !== nome.toLowerCase() ? soprannome : undefined;
}

/** Gli ID con cui un giocatore compare nelle partite: quello di questo telefono e quello dell'account online. */
export const idDi = (g: Giocatore) => [g.id, g.mio?.online?.utente, g.amico?.utente].filter((id): id is string => !!id);

export const nomeOnline = (g: Giocatore) => nomeInPartita(g).slice(0, MASSIMO_NOME).trim();

/** Cosa fare del nome online quando si entra con un account. */
export type Allineamento = 'niente' | 'collega' | 'chiedi' | 'manda';

/**
 * La prima volta, se i due nomi sono diversi, decide la persona. Dopo si manda
 * al server solo quello che si cambia in Profilo: così due telefoni con lo
 * stesso account non si riscrivono il nome a vicenda.
 */
export function allineamento(g: Giocatore, utente: string, sulServer: string): Allineamento {
  const qui = nomeOnline(g);
  const collegato = g.mio?.online;
  if (collegato?.utente !== utente) return qui === sulServer ? 'collega' : 'chiedi';
  return collegato.nome === qui ? 'niente' : 'manda';
}

export function collega(g: Giocatore, utente: string): Giocatore {
  return { ...g, mio: { ...g.mio, online: { utente, nome: nomeOnline(g) } } };
}

/** Si tiene il nome che gli amici conoscono già: diventa quello del Profilo. */
export function adotta(g: Giocatore, nome: string, utente: string): Giocatore {
  const soprannome = g.soprannome?.toLowerCase() === nome.toLowerCase();
  const nuovo = soprannome
    ? { ...g, soprannome: nome, mio: { ...g.mio, colSoprannome: true } }
    : { ...g, nome, mio: { ...g.mio, colSoprannome: undefined } };
  return collega(nuovo, utente);
}

/** Una scheda vuota, con un colore che nessuno ha ancora. */
export function giocatoreNuovo(altri: Giocatore[]): Giocatore {
  return {
    id: nuovoId(), nome: '', creatoIl: new Date().toISOString(),
    colore: coloriGiocatori.find((c) => !altri.some((g) => g.colore === c)) ?? coloriGiocatori[altri.length % coloriGiocatori.length],
  };
}
