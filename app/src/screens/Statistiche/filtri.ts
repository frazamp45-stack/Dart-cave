import type { GiocatorePartita, Partita, PunteggioIniziale } from '@dartcave/core';
import { inizioPeriodo, periodoSuccessivo, type FiltroStatistiche } from '@dartcave/stats';

/** «sempre», un anno («2026») o un mese («2026-12»). */
export type Periodo = string;
export type Punteggio = PunteggioIniziale | 'tutti';
export const punteggi: readonly Punteggio[] = ['tutti', 501, 301, 170];

const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
export const meseBreve = (d: Date) => MESI[d.getMonth()].slice(0, 3);

const chiaveMese = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const meseCorrente = () => chiaveMese(new Date());

/** I periodi da scegliere, dal più recente: il mese di oggi c'è sempre, gli altri solo se si è giocato. */
export function periodi(partite: Partita[], oggi = new Date()): Periodo[] {
  const date = [oggi, ...partite.filter((p) => p.stato === 'finita').map((p) => new Date(p.creataIl))];
  const mesi = [...new Set(date.map(chiaveMese))].sort().reverse();
  const anni = [...new Set(date.map((d) => String(d.getFullYear())))].sort().reverse();
  return [...mesi, ...anni, 'sempre'];
}

export function nomePeriodo(p: Periodo): string {
  if (p === 'sempre') return 'Sempre';
  const [anno, mese] = p.split('-');
  return mese ? `${MESI[Number(mese) - 1]} ${anno}` : `Anno ${anno}`;
}

export function filtroDi(periodo: Periodo, punteggio: Punteggio): FiltroStatistiche {
  const punteggioIniziale = punteggio === 'tutti' ? undefined : punteggio;
  if (periodo === 'sempre') return { punteggioIniziale };
  const [anno, mese] = periodo.split('-').map(Number);
  if (!mese) return { anno, punteggioIniziale };
  const da = inizioPeriodo(new Date(anno, mese - 1, 1), 'mese');
  return { da, a: periodoSuccessivo(da, 'mese'), punteggioIniziale };
}

export const nomePunteggio = (p: Punteggio) => (p === 'tutti' ? 'Tutti' : String(p));

// I profili attivi hanno precedenza. Per i profili eliminati vale l'ultimo nome salvato.
export function partecipanti(profili: GiocatorePartita[], partite: Partita[]) {
  const nomi = new Map(profili.map((g) => [g.id, g.nome]));
  for (const p of partite) {
    if (p.stato !== 'finita') continue;
    for (const g of p.giocatori) if (!g.bot && !nomi.has(g.id)) nomi.set(g.id, g.nome);
  }
  return nomi;
}
