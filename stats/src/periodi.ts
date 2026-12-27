/**
 * Statistiche nel tempo: andamento per mese o settimana, classifica tra
 * giocatori e "settimane in testa". Le date usano l'ora del telefono.
 */
import type { Partita } from '@dartcave/core';
import { statisticheGiocatore, type FiltroStatistiche, type StatisticheGiocatore } from './giocatore';

export type TipoPeriodo = 'mese' | 'settimana';

/** Lunedì 00:00 della settimana della data. */
export function inizioSettimana(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

export function inizioPeriodo(d: Date, tipo: TipoPeriodo): Date {
  return tipo === 'mese' ? new Date(d.getFullYear(), d.getMonth(), 1) : inizioSettimana(d);
}

export function periodoSuccessivo(inizio: Date, tipo: TipoPeriodo): Date {
  return tipo === 'mese'
    ? new Date(inizio.getFullYear(), inizio.getMonth() + 1, 1)
    : new Date(inizio.getFullYear(), inizio.getMonth(), inizio.getDate() + 7);
}

export interface PuntoAndamento {
  /** Primo giorno del periodo. */
  inizio: Date;
  statistiche: StatisticheGiocatore;
}

/**
 * Le statistiche di un giocatore periodo per periodo, dal più vecchio,
 * solo per i periodi in cui ha giocato. Per i grafici.
 */
export function andamento(partite: Partita[], giocatoreId: string, tipo: TipoPeriodo, filtro: FiltroStatistiche = {}): PuntoAndamento[] {
  const inizi = new Map<number, Date>();
  for (const p of partite) {
    if (p.stato !== 'finita' || !p.giocatori.some((g) => g.id === giocatoreId)) continue;
    const i = inizioPeriodo(new Date(p.creataIl), tipo);
    inizi.set(i.getTime(), i);
  }
  return [...inizi.values()]
    .sort((a, b) => a.getTime() - b.getTime())
    .map((inizio) => ({
      inizio,
      statistiche: statisticheGiocatore(partite, giocatoreId, { ...filtro, da: inizio, a: periodoSuccessivo(inizio, tipo) }),
    }))
    .filter((x) => x.statistiche.partiteGiocate > 0);
}

// ---------------------------------------------------------------------------
// Classifica
// ---------------------------------------------------------------------------

export type CategoriaClassifica =
  | 'media'
  | 'mediaPrime9'
  | 'centottanta'
  | 'percentualeChiusura'
  | 'chiusuraMigliore'
  | 'partiteVinte'
  | 'percentualeVittorie';

export interface RigaClassifica {
  giocatoreId: string;
  posizione: number;
  valore: number;
  partite: number;
}

/** Il valore della categoria (più alto = meglio), undefined se non calcolabile. */
export function valoreCategoria(s: StatisticheGiocatore, c: CategoriaClassifica): number | undefined {
  if (s.partiteGiocate === 0) return undefined;
  return s[c];
}

/**
 * Classifica dei giocatori in una categoria. Entra solo chi ha almeno
 * `minimoPartite` partite nel periodo del filtro. A pari valore, stessa posizione.
 */
export function classifica(
  partite: Partita[],
  giocatoriIds: string[],
  categoria: CategoriaClassifica,
  filtro: Omit<FiltroStatistiche, 'avversarioId'> = {},
  minimoPartite = 1,
): RigaClassifica[] {
  const righe = giocatoriIds
    .map((id) => {
      const s = statisticheGiocatore(partite, id, filtro);
      return { giocatoreId: id, valore: valoreCategoria(s, categoria), partite: s.partiteGiocate };
    })
    .filter((r): r is Omit<RigaClassifica, 'posizione'> => r.valore !== undefined && r.partite >= minimoPartite)
    .sort((a, b) => b.valore - a.valore);
  return righe.map((r, i) => ({
    ...r,
    posizione: i > 0 && righe[i - 1].valore === r.valore ? righe.findIndex((x) => x.valore === r.valore) + 1 : i + 1,
  }));
}

/**
 * Quante settimane ogni giocatore è stato primo in una categoria.
 * Ogni settimana si guarda la classifica delle ultime `finestraSettimane`
 * settimane (come il ranking del tennis, ma più corto). In caso di parità
 * la settimana conta per tutti i primi.
 */
export function settimaneInTesta(
  partite: Partita[],
  giocatoriIds: string[],
  categoria: CategoriaClassifica,
  opzioni: { finestraSettimane?: number; minimoPartite?: number; fino?: Date } = {},
): Record<string, number> {
  const finestra = opzioni.finestraSettimane ?? 4;
  const risultato: Record<string, number> = Object.fromEntries(giocatoriIds.map((id) => [id, 0]));
  const finite = partite.filter((p) => p.stato === 'finita');
  if (finite.length === 0) return risultato;

  const prima = inizioSettimana(new Date(Math.min(...finite.map((p) => new Date(p.creataIl).getTime()))));
  const ultima = inizioSettimana(opzioni.fino ?? new Date(Math.max(...finite.map((p) => new Date(p.creataIl).getTime()))));
  for (let s = prima; s <= ultima; s = periodoSuccessivo(s, 'settimana')) {
    const fine = periodoSuccessivo(s, 'settimana');
    const da = new Date(fine.getFullYear(), fine.getMonth(), fine.getDate() - 7 * finestra);
    const c = classifica(finite, giocatoriIds, categoria, { da, a: fine }, opzioni.minimoPartite ?? 1);
    // Tutti a zero (per esempio nei 180): nessuno è in testa.
    for (const r of c) if (r.posizione === 1 && r.valore > 0) risultato[r.giocatoreId]++;
  }
  return risultato;
}
