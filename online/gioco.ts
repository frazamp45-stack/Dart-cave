import {
  annullaUltimoTurno, creaPartita, registraTurno, scegliChiInizia, sorteggiaChiInizia, statoPartita,
  type Freccetta, type Partita, type PunteggioIniziale,
} from '@dartcave/core';

/** Dove è caduta una freccetta: centro 0,0 e raggio 100 = filo esterno del doppio. */
export type PuntoBull = { x: number; y: number };

/**
 * Come si decide chi inizia. C'è solo nelle sfide accettate da un server che lo sa fare:
 * senza, si parte da chi è scritto nella partita.
 */
export type Avvio = {
  modo?: 'bull' | 'sorte';
  /** Sale a ogni pari: dice a quale tiro al bull si è. */
  giro: number;
  tiri: Record<string, PuntoBull>;
  /** Deciso. */
  inizia?: string;
};
export type PartitaOnline = Partita & { avvio?: Avvio };

export type Stanza = {
  id: string; host: string; ospite: string; punti: PunteggioIniziale;
  leg: number; set_vittoria: number; fase: Partita['stato'] | 'invito';
  revisione: number; partita: PartitaOnline | null; aggiornata: string;
};

export type Comando = {
  id: string; revisione: number; azione: 'accetta' | 'lascia' | 'turno' | 'annulla' | 'avvio';
  punteggio?: number; lanciate?: 1 | 2 | 3; doppi?: number;
  /** Le freccette una per una. Se ci sono valgono loro; il totale resta per i server che non le conoscono. */
  freccette?: Freccetta[];
  /** Con 'avvio': come decidere chi inizia, oppure il proprio tiro al bull. */
  modo?: 'bull' | 'sorte';
  tiro?: PuntoBull;
  giro?: number;
};

const RAGGIO_BULL = 3.7;
/** Oltre il triplo la distanza non si segna più: conta come lontano. */
export const RAGGIO_MASSIMO = 62;

/** Chi è più vicino al centro. Tutti e due nel bull, tutti e due lontani o alla stessa distanza: si ritira. */
export function piuVicino(tiri: Record<string, PuntoBull>): string | undefined {
  const [a, b] = Object.entries(tiri).map(([id, p]) => {
    const r = Math.hypot(p.x, p.y);
    return { id, r: r <= RAGGIO_BULL ? 0 : Math.min(r, RAGGIO_MASSIMO) };
  });
  return Math.abs(a.r - b.r) < 0.5 ? undefined : a.r < b.r ? a.id : b.id;
}

function decidiAvvio(p: PartitaOnline, utente: string, c: Comando, caso: () => number): PartitaOnline {
  const avvio = p.avvio;
  if (!avvio || avvio.inizia || p.set[0].legs[0].turni.length) throw new Error('Chi inizia è già deciso');
  const parte = (id: string, dati: Avvio): PartitaOnline => ({ ...scegliChiInizia(p, id), avvio: { ...dati, inizia: id } });
  if (c.tiro) {
    const { x, y } = c.tiro;
    if (avvio.modo !== 'bull' || c.giro !== avvio.giro || avvio.tiri[utente] || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tiro al bull non valido');
    }
    const tiri = { ...avvio.tiri, [utente]: { x, y } };
    if (Object.keys(tiri).length < p.giocatori.length) return { ...p, avvio: { ...avvio, tiri } };
    const primo = piuVicino(tiri);
    return primo ? parte(primo, { ...avvio, tiri }) : { ...p, avvio: { modo: 'bull', giro: avvio.giro + 1, tiri: {} } };
  }
  // Al sorteggio si può passare anche dopo aver scelto il bull, se l'altro non tira.
  if (c.modo === 'sorte') {
    const { giocatori } = p;
    return parte(giocatori[Math.floor(caso() * giocatori.length)].id, { modo: 'sorte', giro: avvio.giro, tiri: {} });
  }
  if (c.modo !== 'bull' || avvio.modo) throw new Error('Scelta non valida');
  return { ...p, avvio: { ...avvio, modo: 'bull' } };
}

export function transizione(s: Stanza, utente: string, c: Comando, nomi: Record<string, string> = {}, caso: () => number = Math.random) {
  if (utente !== s.host && utente !== s.ospite) throw new Error('Accesso negato');
  // I due tiri al bull arrivano quasi insieme: ognuno vale anche se nel frattempo è arrivato l'altro.
  if (s.id !== c.id || (s.revisione !== c.revisione && !(c.azione === 'avvio' && c.tiro))) throw new Error('Partita aggiornata. Controlla il tabellone.');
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
    // Si parte già sorteggiati: vale per chi ha un'app che non sa scegliere.
    const partita: PartitaOnline = sorteggiaChiInizia(creaPartita({
      id: s.id, origine: 'online',
      giocatori: [s.host, s.ospite].map((id) => ({ id, nome: nomi[id] })),
      impostazioni: { punteggioIniziale: s.punti, legPerSet: s.leg, setPerPartita: s.set_vittoria, formatoScelto: 'primoA' },
    }), caso);
    partita.avvio = { giro: 0, tiri: {} };
    return { ...base, fase: partita.stato, partita };
  }
  if (c.azione === 'avvio' && s.partita) {
    const partita = decidiAvvio(s.partita, utente, c, caso);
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
