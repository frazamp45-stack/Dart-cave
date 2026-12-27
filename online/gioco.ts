import { annullaUltimoTurno, creaPartita, registraTurno, statoPartita, type Freccetta, type Partita, type PunteggioIniziale } from '@dartcave/core';

export type Stanza = {
  id: string; host: string; ospite: string; punti: PunteggioIniziale;
  leg: number; set_vittoria: number; fase: Partita['stato'] | 'invito';
  revisione: number; partita: Partita | null; aggiornata: string;
};

export type Comando = {
  id: string; revisione: number; azione: 'accetta' | 'lascia' | 'turno' | 'annulla';
  punteggio?: number; lanciate?: 1 | 2 | 3; doppi?: number;
  /** Le freccette una per una. Se ci sono valgono loro; il totale resta per i server che non le conoscono. */
  freccette?: Freccetta[];
};

export function transizione(s: Stanza, utente: string, c: Comando, nomi: Record<string, string> = {}) {
  if (utente !== s.host && utente !== s.ospite) throw new Error('Accesso negato');
  if (s.id !== c.id || s.revisione !== c.revisione) throw new Error('Partita aggiornata. Controlla il tabellone.');
  if (c.azione === 'annulla') {
    // Anche a partita finita: una chiusura segnata per sbaglio si può togliere.
    if (!s.partita || (s.fase !== 'in_corso' && s.fase !== 'finita')) throw new Error('Non c’è un tiro da correggere');
    const ultimo = s.partita.set.flatMap((x) => x.legs.flatMap((l) => l.turni)).at(-1);
    if (ultimo?.giocatoreId !== utente) throw new Error('Puoi correggere solo il tuo ultimo tiro, finché l’altro non invia il suo.');
    const partita = annullaUltimoTurno(s.partita);
    return { revisione: s.revisione + 1, aggiornata: new Date().toISOString(), fase: partita.stato, partita };
  }
  if (s.fase !== 'invito' && s.fase !== 'in_corso') throw new Error('Stanza conclusa');
  const aggiornata = new Date().toISOString();
  const base = { revisione: s.revisione + 1, aggiornata };
  if (c.azione === 'lascia') {
    return { ...base, fase: 'abbandonata', partita: s.partita && {
      ...s.partita, stato: 'abbandonata', finitaIl: aggiornata,
    } };
  }
  if (s.fase === 'invito') {
    if (c.azione !== 'accetta' || utente !== s.ospite || !nomi[s.host] || !nomi[s.ospite]) {
      throw new Error('Solo l’invitato può accettare');
    }
    const partita = creaPartita({
      id: s.id, origine: 'online',
      giocatori: [s.host, s.ospite].map((id) => ({ id, nome: nomi[id] })),
      impostazioni: { punteggioIniziale: s.punti, legPerSet: s.leg, setPerPartita: s.set_vittoria, formatoScelto: 'primoA' },
    });
    return { ...base, fase: partita.stato, partita };
  }
  if (c.azione !== 'turno' || !s.partita) throw new Error('Azione non valida');
  const stato = statoPartita(s.partita);
  if (stato.giocatoreDiTurnoId !== utente) throw new Error('Turno dell’avversario');
  if (c.freccette !== undefined) {
    if (!Array.isArray(c.freccette)) throw new Error('Freccette non valide');
    const freccette = c.freccette.map((f) => {
      if (!Number.isInteger(f?.settore) || !(f.settore === 25 || (f.settore >= 0 && f.settore <= 20)) || ![1, 2, 3].includes(f.moltiplicatore)) {
        throw new Error('Freccetta non valida');
      }
      return { settore: f.settore, moltiplicatore: f.moltiplicatore };
    });
    const partita = registraTurno(s.partita, { tipo: 'freccette', freccette });
    return { ...base, fase: partita.stato, partita };
  }
  if (typeof c.punteggio !== 'number') throw new Error('Punteggio mancante');
  const chiude = stato.punteggi.find((g) => g.giocatoreId === utente)!.rimanente === c.punteggio;
  const lanciate = c.lanciate ?? 3;
  const doppi = c.doppi ?? (chiude ? 1 : 0);
  if (![1, 2, 3].includes(lanciate) || (!chiude && lanciate !== 3) ||
    !Number.isInteger(doppi) || doppi < (chiude ? 1 : 0) || doppi > lanciate) {
    throw new Error('Controlla freccette lanciate e tentativi al doppio');
  }
  const partita = registraTurno(s.partita, {
    tipo: 'totale', punteggio: c.punteggio, freccetteLanciate: lanciate, freccetteAlDoppio: doppi,
  });
  return { ...base, fase: partita.stato, partita };
}
