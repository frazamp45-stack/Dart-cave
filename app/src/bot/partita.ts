import {
  annullaUltimaFreccetta, annullaUltimoTurno, creaPartita, finitaPerResa, nuovoId, statoPartita,
  type Freccetta, type Giocatore, type GiocatorePartita, type ImpostazioniPartita, type Partita,
} from '@dartcave/core';
import { nomeBreve, type Bot } from './livelli';

/** In partita lo spazio è poco: del bot basta il personaggio. */
export const nomeAlTavolo = (g: GiocatorePartita) => (g.bot ? nomeBreve(g.bot.personaggio) : g.nome);

const turni = (p: Partita) => p.set.flatMap((s) => s.legs.flatMap((l) => l.turni));

/** Una partita tra un giocatore e un bot. */
export function preparaControBot(g: Giocatore, { id, nome, dati }: Bot, impostazioni: ImpostazioniPartita): Partita {
  return creaPartita({
    id: nuovoId(),
    giocatori: [{ id: g.id, nome: g.nome }, { id, nome, bot: dati }],
    impostazioni,
  });
}

/** Il bot, se adesso tocca a lui. */
export function botDiTurno(p: Partita): GiocatorePartita | undefined {
  const { giocatoreDiTurnoId } = statoPartita(p);
  return p.giocatori.find((g) => g.bot && g.id === giocatoreDiTurnoId);
}

/** C'è almeno un turno di una persona da poter correggere. */
export function haTiriDaAnnullare(p: Partita): boolean {
  const bot = new Set(p.giocatori.filter((g) => g.bot).map((g) => g.id));
  return finitaPerResa(p) || turni(p).some((t) => !bot.has(t.giocatoreId));
}

/**
 * Annulla l'ultima freccetta di una persona. Se dopo ha tirato un bot, si
 * toglie anche il suo turno: altrimenti si correggerebbe il tiro del bot.
 */
export function annullaTiro(p: Partita): { partita: Partita; freccette: Freccetta[] } {
  if (!haTiriDaAnnullare(p)) return { partita: p, freccette: [] };
  if (finitaPerResa(p)) return annullaUltimaFreccetta(p);
  const eBot = (id?: string) => p.giocatori.some((g) => g.id === id && g.bot);
  let prima = p;
  while (eBot(turni(prima).at(-1)?.giocatoreId)) prima = annullaUltimoTurno(prima);
  return annullaUltimaFreccetta(prima);
}
