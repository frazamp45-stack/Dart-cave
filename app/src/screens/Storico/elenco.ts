import type { Partita } from '@dartcave/core';

export const provenienze = ['Tutte', 'Online', 'Locale', 'Bot'] as const;
export type Provenienza = typeof provenienze[number];

/** Chi usa l'app: nelle partite online ha l'ID dell'account, nelle altre quello del telefono. */
export interface Io { telefono?: string; utente?: string }

export interface RigaStorico {
  p: Partita;
  provenienza: Exclude<Provenienza, 'Tutte'>;
  /** Gli altri, se c'è chi usa l'app; altrimenti tutti. */
  nomi: string[];
  /** Manca se non ha giocato chi usa l'app, o se la partita non ha un risultato. */
  esito?: 'V' | 'P';
  /** Leg, o set se si giocava a più set: prima i miei, o quelli di chi ha vinto. */
  risultato?: string;
}

export function riga(p: Partita, io: Io): RigaStorico {
  const mioId = p.origine === 'online' ? io.utente : io.telefono;
  const mio = p.giocatori.find((g) => g.id === mioId);
  const altri = p.giocatori.filter((g) => g !== mio);
  const vinti = p.impostazioni.setPerPartita > 1 ? p.set : p.set.flatMap((s) => s.legs);
  const quanti = (id: string) => vinti.filter((v) => v.vincitoreId === id).length;
  const primo = mio ?? p.giocatori.find((g) => g.id === p.vincitoreId);
  const ordine = primo ? [primo, ...p.giocatori.filter((g) => g !== primo)] : p.giocatori;
  const finita = p.stato === 'finita';
  return {
    p,
    provenienza: p.origine === 'online' ? 'Online' : p.giocatori.some((g) => g.bot) ? 'Bot' : 'Locale',
    nomi: (mio && altri.length ? altri : ordine).map((g) => g.nome),
    esito: finita && mio && altri.length ? (p.vincitoreId === mio.id ? 'V' : 'P') : undefined,
    risultato: finita && ordine.length > 1 ? ordine.map((g) => quanti(g.id)).join('–') : undefined,
  };
}

/** Le partite del telefono e le mie sfide online in un elenco solo, dalla più recente. */
export function unisci(locali: Partita[], online: Partita[], io: Io): RigaStorico[] {
  const mie = online.filter((p) => p.giocatori.some((g) => g.id === io.utente));
  return [...locali, ...mie].sort((a, b) => b.creataIl.localeCompare(a.creataIl)).map((p) => riga(p, io));
}

export function filtra(righe: RigaStorico[], provenienza: Provenienza, avversario?: string) {
  return righe.filter((r) => (provenienza === 'Tutte' || r.provenienza === provenienza) && (!avversario || r.nomi.includes(avversario)));
}

/** «Oggi», «Ieri» o la data: una voce per ogni giorno, nell'ordine dell'elenco. */
export function perGiorno(righe: RigaStorico[], oggi = new Date()): { giorno: string; righe: RigaStorico[] }[] {
  const ieri = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - 1);
  const giorni: { giorno: string; righe: RigaStorico[] }[] = [];
  for (const r of righe) {
    const data = new Date(r.p.creataIl);
    const giorno = data.toDateString() === oggi.toDateString() ? 'Oggi' : data.toDateString() === ieri.toDateString() ? 'Ieri'
      : data.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', ...(data.getFullYear() !== oggi.getFullYear() && { year: 'numeric' }) });
    if (giorni.at(-1)?.giorno === giorno) giorni.at(-1)!.righe.push(r);
    else giorni.push({ giorno, righe: [r] });
  }
  return giorni;
}
