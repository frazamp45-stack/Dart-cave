import { finitaPerResa, type Leg, type Partita } from '@dartcave/core';
import { partiteFiltrate, type FiltroStatistiche } from './giocatore';
import { mediaTreFreccette, turniPartita } from './partita';

/** Un record con la partita in cui è stato fatto. */
export interface RecordPartita {
  valore: number;
  partitaId: string;
  data: string;
}

/** I tiri a un doppio. Il doppio mirato è quello che chiude il punteggio rimasto. */
export interface TiriAlDoppio {
  tiri: number;
  centri: number;
}

/** Le statistiche dei tornei che non stanno già in `StatisticheGiocatore`. */
export interface StatisticheTorneo {
  /** Leg vinti iniziando il leg. Solo partite in due. */
  legIniziatiVinti: number;
  legIniziati: number;
  /** Leg vinti quando iniziava l'avversario ("break"). Solo partite in due. */
  break: number;
  legIniziatiDaAltri: number;
  /** Leg vinti meno leg vinti dagli avversari. */
  differenzaLeg: number;
  /** Partite vinte senza lasciare neanche un leg (almeno due leg vinti). */
  cappotti: number;
  serieVittorieMigliore: number;
  /** Vittorie di fila fino all'ultima partita. */
  serieVittorieAttuale: number;
  mediaMigliorePartita?: RecordPartita;
  piu180InPartita?: RecordPartita;
  /** Leg da 501 chiusi in 9 freccette. */
  legDa9Freccette: number;
}

export interface StatisticheSimpatiche {
  /** Più errori al doppio in un leg poi chiuso. */
  piuErroriPrimaDiChiudere?: RecordPartita;
  /** Leg persi dopo aver avuto almeno una freccetta per chiudere. */
  legButtati: number;
  /** Turni finiti con 2 punti rimasti. */
  volteRimastoA2: number;
  sballi: number;
  /** Turni da 26: il classico 20, 5 e 1. */
  ventisei: number;
  /** Punti di svantaggio recuperati in un leg vinto, contati a turni pari. */
  rimontaMigliore?: RecordPartita;
  /** Freccette fuori dal bersaglio. Solo turni inseriti freccetta per freccetta. */
  fuoriBersaglio: number;
  /** Tiri e centri per ogni doppio, es. { D20: { tiri: 12, centri: 4 } }. Solo freccetta per freccetta. */
  perDoppio: Record<string, TiriAlDoppio>;
  /** Il doppio con la percentuale più alta, tra quelli con abbastanza tiri. */
  doppioDelCuore?: string;
  /** Il doppio con la percentuale più bassa, tra quelli con abbastanza tiri. */
  doppioMaledetto?: string;
}

/** Tiri minimi perché un doppio possa essere "del cuore" o "maledetto". */
export const TIRI_MINIMI_DOPPIO = 10;

/** Partite finite con almeno un avversario, dalla più vecchia. */
function sfide(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche): Partita[] {
  return partiteFiltrate(partite, giocatoreId, filtro)
    .filter((p) => p.giocatori.length > 1)
    .sort((a, b) => a.creataIl.localeCompare(b.creataIl));
}

const legFiniti = (p: Partita): Leg[] => p.set.flatMap((s) => s.legs).filter((l) => l.vincitoreId !== undefined);

/** Il record più alto; a parità resta il primo fatto. Zero non è un record. */
function migliore(attuale: RecordPartita | undefined, valore: number, p: Partita): RecordPartita | undefined {
  return valore > (attuale?.valore ?? 0) ? { valore, partitaId: p.id, data: p.creataIl } : attuale;
}

export function statisticheTorneo(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche = {}): StatisticheTorneo {
  const s: StatisticheTorneo = {
    legIniziatiVinti: 0, legIniziati: 0, break: 0, legIniziatiDaAltri: 0, differenzaLeg: 0,
    cappotti: 0, serieVittorieMigliore: 0, serieVittorieAttuale: 0, legDa9Freccette: 0,
  };
  for (const p of sfide(partite, giocatoreId, filtro)) {
    const legs = legFiniti(p);
    const vinti = legs.filter((l) => l.vincitoreId === giocatoreId);
    s.differenzaLeg += vinti.length - (legs.length - vinti.length);
    if (p.giocatori.length === 2) {
      for (const l of legs) {
        const vinto = l.vincitoreId === giocatoreId;
        if (l.iniziaGiocatoreId === giocatoreId) {
          s.legIniziati++;
          if (vinto) s.legIniziatiVinti++;
        } else {
          s.legIniziatiDaAltri++;
          if (vinto) s.break++;
        }
      }
    }
    if (p.vincitoreId === giocatoreId) {
      s.serieVittorieAttuale++;
      s.serieVittorieMigliore = Math.max(s.serieVittorieMigliore, s.serieVittorieAttuale);
      if (vinti.length > 1 && vinti.length === legs.length) s.cappotti++;
    } else {
      s.serieVittorieAttuale = 0;
    }
  }
  // I record valgono anche per le partite giocate da soli.
  for (const p of partiteFiltrate(partite, giocatoreId, filtro).sort((a, b) => a.creataIl.localeCompare(b.creataIl))) {
    const turni = turniPartita(p).filter((t) => t.giocatoreId === giocatoreId);
    // Una resa può arrivare dopo pochi tiri: la media non fa record.
    if (!finitaPerResa(p)) s.mediaMigliorePartita = migliore(s.mediaMigliorePartita, mediaTreFreccette(turni), p);
    s.piu180InPartita = migliore(s.piu180InPartita, turni.filter((t) => t.punteggio === 180).length, p);
    if (p.impostazioni.punteggioIniziale !== 501) continue;
    s.legDa9Freccette += legFiniti(p).filter(
      (l) => l.vincitoreId === giocatoreId
        && l.turni.filter((t) => t.giocatoreId === giocatoreId).reduce((n, t) => n + t.freccetteLanciate, 0) === 9,
    ).length;
  }
  return s;
}

/** Quanto era indietro il giocatore, al massimo, quando tutti avevano tirato lo stesso numero di turni. */
function svantaggioMassimo(l: Leg, p: Partita, giocatoreId: string): number {
  const rimasti = new Map(p.giocatori.map((g) => [g.id, p.impostazioni.punteggioIniziale as number]));
  let massimo = 0;
  l.turni.forEach((t, i) => {
    rimasti.set(t.giocatoreId, rimasti.get(t.giocatoreId)! - t.punteggio);
    if ((i + 1) % p.giocatori.length !== 0) return;
    const altri = p.giocatori.filter((g) => g.id !== giocatoreId).map((g) => rimasti.get(g.id)!);
    massimo = Math.max(massimo, rimasti.get(giocatoreId)! - Math.min(...altri));
  });
  return massimo;
}

/** Il doppio che chiude quel punteggio con una freccetta, se c'è. */
function doppioPer(rimasto: number): string | undefined {
  if (rimasto === 50) return 'BULL';
  return rimasto >= 2 && rimasto <= 40 && rimasto % 2 === 0 ? `D${rimasto / 2}` : undefined;
}

export function statisticheSimpatiche(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche = {}): StatisticheSimpatiche {
  const s: StatisticheSimpatiche = { legButtati: 0, volteRimastoA2: 0, sballi: 0, ventisei: 0, fuoriBersaglio: 0, perDoppio: {} };
  for (const p of partiteFiltrate(partite, giocatoreId, filtro).sort((a, b) => a.creataIl.localeCompare(b.creataIl))) {
    for (const l of legFiniti(p)) {
      const turni = l.turni.filter((t) => t.giocatoreId === giocatoreId);
      const alDoppio = turni.reduce((n, t) => n + (t.freccetteAlDoppio ?? 0), 0);
      if (l.vincitoreId === giocatoreId) {
        s.piuErroriPrimaDiChiudere = migliore(s.piuErroriPrimaDiChiudere, alDoppio - 1, p);
        if (p.giocatori.length > 1) s.rimontaMigliore = migliore(s.rimontaMigliore, svantaggioMassimo(l, p, giocatoreId), p);
      } else if (alDoppio > 0) {
        s.legButtati++;
      }
      for (const t of turni) {
        if (t.bust) s.sballi++;
        if (t.punteggio === 26) s.ventisei++;
        if (!t.bust && t.rimanentePrima - t.punteggio === 2) s.volteRimastoA2++;
        let rimasto = t.rimanentePrima;
        for (const f of t.freccette ?? []) {
          if (f.settore === 0) s.fuoriBersaglio++;
          const punti = f.settore * f.moltiplicatore;
          const doppio = doppioPer(rimasto);
          // Da 50, un 10 o un 18 singolo è quasi sempre una preparazione, non un bull sbagliato.
          const prepara = rimasto === 50 && f.moltiplicatore === 1 && (f.settore === 10 || f.settore === 18);
          if (doppio && !prepara) {
            const d = (s.perDoppio[doppio] ??= { tiri: 0, centri: 0 });
            d.tiri++;
            if (f.moltiplicatore === 2 && punti === rimasto) d.centri++;
          }
          rimasto -= punti;
        }
      }
    }
  }
  const classifica = Object.entries(s.perDoppio)
    .filter(([, d]) => d.tiri >= TIRI_MINIMI_DOPPIO)
    .sort(([, a], [, b]) => b.centri / b.tiri - a.centri / a.tiri || b.tiri - a.tiri);
  // Con un doppio solo non c'è un confronto da fare.
  if (classifica.length > 1) {
    s.doppioDelCuore = classifica[0][0];
    s.doppioMaledetto = classifica[classifica.length - 1][0];
  }
  return s;
}
