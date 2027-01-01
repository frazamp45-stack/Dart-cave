import {
  annullaUltimaFreccetta, annullaUltimoTurno, creaPartita, finitaPerResa, nuovoId, statoPartita, valoreFreccetta,
  type Freccetta, type Giocatore, type GiocatorePartita, type ImpostazioniPartita, type Partita,
} from '@dartcave/core';
import { nomeInPartita } from '../profilo';
import { nomeBreve, type Bot } from './livelli';
import { dadoDa, tira, type Tiro } from './motore';

/** In partita lo spazio è poco: del bot basta il personaggio. */
export const nomeAlTavolo = (g: GiocatorePartita) => (g.bot ? nomeBreve(g.bot.personaggio) : g.nome);

const turni = (p: Partita) => p.set.flatMap((s) => s.legs.flatMap((l) => l.turni));

/** Una partita tra un giocatore e un bot. */
export function preparaControBot(g: Giocatore, { id, nome, dati }: Bot, impostazioni: ImpostazioniPartita): Partita {
  return creaPartita({
    id: nuovoId(),
    giocatori: [{ id: g.id, nome: nomeInPartita(g) }, { id, nome, bot: dati }],
    impostazioni,
  });
}

/** L'ultimo bot sfidato da un giocatore e, per ogni personaggio, l'ultimo grado. Contano anche le partite non finite. */
export function ultimeSfide(partite: Partita[], giocatoreId?: string): { personaggio?: string; gradi: Record<string, number> } {
  const bot = partite.filter((p) => p.giocatori.some((g) => g.id === giocatoreId))
    .sort((a, b) => a.creataIl.localeCompare(b.creataIl))
    .flatMap((p) => p.giocatori.flatMap((g) => g.bot ?? []));
  return { personaggio: bot.at(-1)?.personaggio, gradi: Object.fromEntries(bot.map((b) => [b.personaggio, b.grado])) };
}

/** Il bot, se adesso tocca a lui. */
export function botDiTurno(p: Partita): GiocatorePartita | undefined {
  const { giocatoreDiTurnoId } = statoPartita(p);
  return p.giocatori.find((g) => g.bot && g.id === giocatoreDiTurnoId);
}

/**
 * La prossima freccetta del bot di turno, dopo quelle già tirate in questo giro.
 * Il caso dipende solo dalla partita e dal punto in cui si è: se si torna
 * indietro a correggere un punteggio, il bot ripete le stesse freccette, anche
 * dopo essere usciti e rientrati.
 */
export function tiroDelBot(p: Partita, bot: GiocatorePartita, tirate: Freccetta[]): Tiro {
  const set = p.set.at(-1)!;
  const giro = set.legs.at(-1)!.turni.filter((t) => t.giocatoreId === bot.id).length;
  const prima = statoPartita(p).punteggi.find((x) => x.giocatoreId === bot.id)!.rimanente;
  const resto = tirate.reduce((r, f) => r - valoreFreccetta(f), prima);
  const caso = dadoDa([p.id, p.set.length, set.legs.length, giro, tirate.length].join('/'));
  return tira(bot.bot!, resto, (3 - tirate.length) as 1 | 2 | 3, giro, caso);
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
