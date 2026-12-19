import { statoPartita, type Partita } from '@dartcave/core';

/** elencoPartite restituisce già le partite in ordine di creazione decrescente. */
export function riepilogo(partite: Partita[]) {
  const locali = partite.filter((p) => p.origine === 'locale');
  const aperte = locali.filter((p) => p.stato === 'in_corso').map((p) => {
    const stato = statoPartita(p);
    return {
      id: p.id,
      formato: p.impostazioni.punteggioIniziale,
      set: stato.numeroSet,
      leg: stato.numeroLeg,
      giocatori: p.giocatori.map((g, i) => ({
        ...g, punti: stato.punteggi[i].rimanente, attivo: g.id === stato.giocatoreDiTurnoId,
      })),
    };
  });
  const ultima = locali.find((p) => p.stato === 'finita');
  return { aperte, ultima };
}
