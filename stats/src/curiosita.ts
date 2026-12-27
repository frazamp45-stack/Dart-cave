import type { Leg, Partita, Turno } from '@dartcave/core';
import { bilancioAvversari, partiteFiltrate, type Avversario, type FiltroStatistiche } from './giocatore';
import { mediaTreFreccette } from './partita';
import type { RecordPartita } from './torneo';

/** Le altre statistiche simpatiche: si affiancano a `statisticheSimpatiche`. */
export interface Curiosita {
  /** Due T20 e poi la terza sbagliata. Solo freccetta per freccetta. */
  fantasmiDel180: number;
  /** Freccette finite nell'1 o nel 5 quando si tirava per fare punti. Solo freccetta per freccetta. */
  viciniDiCasa: number;
  /** La differenza più grande tra un turno e quello dopo, nello stesso leg e lontano dalla chiusura. */
  ascensore?: RecordPartita & { prima: number; dopo: number };
  /** Il punteggio più basso senza sballare, lontano dalla chiusura. */
  turnoDellaVergogna?: RecordPartita;
  /** L'avversario contro cui ha perso di più. */
  bestiaNera?: Avversario;
  /** Leg vinti mentre un avversario era già su un doppio. */
  legRubati: number;
  /** Freccette al doppio nei leg decisivi, quelli che valgono la partita per tutti e due. */
  sangueFreddo: { tiri: number; centri: number };
  /** Più leg di fila chiusi alla prima freccetta al doppio. */
  cecchino: number;
  /** Media nel primo e nell'ultimo leg delle partite con almeno due leg. */
  partenza?: { primo: number; ultimo: number };
  /** Strada tra pedana e bersaglio, andata e ritorno, per riprendere le freccette. */
  metri: number;
}

/** Dalla pedana al bersaglio ci sono 2,37 metri. */
const METRI_A_TURNO = 2 * 2.37;
/** Sopra 170 non si può chiudere: si tira solo per fare punti. */
const CHIUSURA_MASSIMA = 170;

const perPunti = (t: Turno) => t.rimanentePrima > CHIUSURA_MASSIMA && !t.bust;
const suUnDoppio = (rimasto: number) => rimasto === 50 || (rimasto >= 2 && rimasto <= 40 && rimasto % 2 === 0);

/** L'ultimo leg, se chiunque lo vincesse tra almeno due giocatori vinceva la partita. */
function legDecisivo(p: Partita): Leg | undefined {
  const { legPerSet, setPerPartita } = p.impostazioni;
  if (legPerSet === 1 && setPerPartita === 1) return undefined;
  const ultimoSet = p.set.at(-1)!;
  const leg = ultimoSet.legs.at(-1)!;
  const vicini = p.giocatori.filter((g) =>
    ultimoSet.legs.slice(0, -1).filter((l) => l.vincitoreId === g.id).length === legPerSet - 1
    && p.set.slice(0, -1).filter((s) => s.vincitoreId === g.id).length === setPerPartita - 1);
  return vicini.length > 1 ? leg : undefined;
}

export function curiosita(partite: Partita[], giocatoreId: string, filtro: FiltroStatistiche = {}): Curiosita {
  const c: Curiosita = { fantasmiDel180: 0, viciniDiCasa: 0, legRubati: 0, sangueFreddo: { tiri: 0, centri: 0 }, cecchino: 0, metri: 0 };
  const scelte = partiteFiltrate(partite, giocatoreId, filtro).sort((a, b) => a.creataIl.localeCompare(b.creataIl));
  const miei = (l: Leg) => l.turni.filter((t) => t.giocatoreId === giocatoreId);
  const primi: Turno[] = [];
  const ultimi: Turno[] = [];
  let diFila = 0;
  let turniTirati = 0;

  for (const p of scelte) {
    const dove = { partitaId: p.id, data: p.creataIl };
    const legs = p.set.flatMap((s) => s.legs).filter((l) => l.vincitoreId !== undefined);
    if (legs.length > 1) {
      primi.push(...miei(legs[0]));
      ultimi.push(...miei(legs[legs.length - 1]));
    }
    const decisivo = legDecisivo(p);
    turniTirati += p.set.flatMap((s) => s.legs).reduce((n, l) => n + miei(l).length, 0);

    for (const l of legs) {
      const turni = miei(l);
      const tiri = turni.reduce((n, t) => n + (t.freccetteAlDoppio ?? 0), 0);
      const vinto = l.vincitoreId === giocatoreId;
      if (l === decisivo) {
        c.sangueFreddo.tiri += tiri;
        // Dopo una resa il leg è vinto, ma nessuno ha chiuso.
        if (turni.some((t) => t.chiusura)) c.sangueFreddo.centri++;
      }
      if (tiri > 0) {
        diFila = turni.some((t) => t.chiusura) && tiri === 1 ? diFila + 1 : 0;
        c.cecchino = Math.max(c.cecchino, diFila);
      }
      if (vinto && turni.some((t) => t.chiusura)) {
        const rimasti = new Map<string, number>();
        for (const t of l.turni) rimasti.set(t.giocatoreId, t.rimanentePrima - t.punteggio);
        if ([...rimasti].some(([id, r]) => id !== giocatoreId && suUnDoppio(r))) c.legRubati++;
      }

      turni.forEach((t, i) => {
        if (!perPunti(t)) return;
        if (!c.turnoDellaVergogna || t.punteggio < c.turnoDellaVergogna.valore) c.turnoDellaVergogna = { valore: t.punteggio, ...dove };
        const dopo = turni[i + 1];
        const salto = dopo && perPunti(dopo) ? Math.abs(dopo.punteggio - t.punteggio) : 0;
        if (salto > (c.ascensore?.valore ?? 0)) c.ascensore = { valore: salto, prima: t.punteggio, dopo: dopo.punteggio, ...dove };
        const f = t.freccette ?? [];
        c.viciniDiCasa += f.filter((x) => x.settore === 1 || x.settore === 5).length;
        const t20 = f.map((x) => x.settore === 20 && x.moltiplicatore === 3);
        if (t20.length === 3 && t20[0] && t20[1] && !t20[2]) c.fantasmiDel180++;
      });
    }
  }

  if (primi.length) c.partenza = { primo: mediaTreFreccette(primi), ultimo: mediaTreFreccette(ultimi) };
  c.metri = turniTirati * METRI_A_TURNO;
  c.bestiaNera = bilancioAvversari(scelte, giocatoreId, filtro)
    .filter((a) => a.perse > 0).sort((a, b) => b.perse - a.perse || a.vinte - b.vinte)[0];
  return c;
}
