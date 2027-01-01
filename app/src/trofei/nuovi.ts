import type { Allenamento, Giocatore, Partita } from '@dartcave/core';
import { momento, trofeiDi, type Traguardo, type Trofei } from '@dartcave/stats';
import { idDi } from '../profilo';
import { TRAGUARDI_APP } from './catalogo';

export interface NuoviDi { g: Giocatore; vinti: Trofei; nuovi: string[] }

/** Prima le coppe, poi i più difficili. */
const peso = (chiave: string) => TRAGUARDI_APP[chiave as Traguardo]?.difficolta ?? 9;

/** Chi ha vinto in questa partita dei trofei per la prima volta, e quali. */
export function trofeiNuovi(partita: Partita, giocatori: Giocatore[], partite: Partita[], allenamenti: Allenamento[] = []): NuoviDi[] {
  return nuoviIn(partita, giocatori, [...partite.filter((p) => p.id !== partita.id), partita], allenamenti);
}

/** Lo stesso per un allenamento appena finito. */
export function trofeiNuoviAllenamento(al: Allenamento, giocatori: Giocatore[], partite: Partita[], allenamenti: Allenamento[]): NuoviDi[] {
  return nuoviIn(al, giocatori, partite, [...allenamenti.filter((x) => x.id !== al.id), al]);
}

function nuoviIn(finita: Partita | Allenamento, giocatori: Giocatore[], partite: Partita[], allenamenti: Allenamento[]): NuoviDi[] {
  if (finita.stato !== 'finita') return [];
  const quando = momento(finita);
  return finita.giocatori.filter((x) => !x.bot).flatMap((x) => {
    const g = giocatori.find((y) => idDi(y).includes(x.id)) ?? { id: x.id, nome: x.nome, creatoIl: '' };
    const { vinti } = trofeiDi(partite, idDi(g), g.trofei, allenamenti);
    const nuovi = Object.keys(vinti).filter((k) => vinti[k].quando === quando).sort((a, b) => peso(b) - peso(a));
    return nuovi.length ? [{ g, vinti, nuovi }] : [];
  });
}

/** Un avviso: un trofeo, oppure quanti altri ce ne sono. */
export type Annuncio = { id: number; g: Giocatore; vinti: Trofei } & ({ chiave: string } | { altri: number });
type SenzaNumero<T> = T extends unknown ? Omit<T, 'id'> : never;

/** Di più stancherebbero: gli altri si vedono tutti nel riepilogo. */
const MASSIMO = 3;

/** Gli avvisi da mostrare, dal più importante. `visti` sono quelli già annunciati: dopo un tiro corretto non si ripetono. */
export function annunciDi(gruppi: NuoviDi[], partitaId: string, visti: Set<string>): SenzaNumero<Annuncio>[] {
  return gruppi.flatMap(({ g, vinti, nuovi }) => {
    const firma = (k: string) => [partitaId, g.id, k].join('/');
    const freschi = nuovi.filter((k) => !visti.has(firma(k)));
    freschi.forEach((k) => visti.add(firma(k)));
    const altri = freschi.length - MASSIMO;
    return [...freschi.slice(0, MASSIMO).map((chiave) => ({ g, vinti, chiave })), ...(altri > 0 ? [{ g, vinti, altri }] : [])];
  });
}
