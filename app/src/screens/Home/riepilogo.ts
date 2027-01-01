import { statoPartita, type Partita } from '@dartcave/core';

/** La più recente tra quella del telefono e quella online, come nello Storico. */
export const piuRecente = (a?: Partita, b?: Partita) => (a && b ? (a.creataIl > b.creataIl ? a : b) : a ?? b);

/**
 * elencoPartite restituisce già le partite in ordine di creazione decrescente.
 * `ultimaAperta` è l'ID della partita giocata per ultima: se è in corso va in cima.
 */
export function riepilogo(partite: Partita[], ultimaAperta?: string) {
  const locali = partite.filter((p) => p.origine === 'locale');
  const aperte = locali.filter((p) => p.stato === 'in_corso').map((p) => {
    const stato = statoPartita(p);
    return {
      id: p.id,
      formato: p.impostazioni.punteggioIniziale,
      set: stato.numeroSet,
      aSet: p.impostazioni.setPerPartita > 1,
      leg: stato.numeroLeg,
      giocatori: p.giocatori.map((g, i) => ({
        ...g, punti: stato.punteggi[i].rimanente, attivo: g.id === stato.giocatoreDiTurnoId,
      })),
    };
  }).sort((a, b) => Number(b.id === ultimaAperta) - Number(a.id === ultimaAperta));
  const ultima = locali.find((p) => p.stato === 'finita');
  return { aperte, ultima, quante: partite.length };
}
