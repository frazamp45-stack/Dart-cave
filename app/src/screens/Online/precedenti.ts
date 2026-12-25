import type { Partita, PunteggioIniziale } from '@dartcave/core';
import { decimali, percentuale } from '../../ui/numeri';
import { bilancioAvversari, partiteFiltrate, statisticheGiocatore, testaATesta } from '@dartcave/stats';

export type Formato = 'Tutti' | PunteggioIniziale;

export function confronto(partite: Partita[], utente: string, formato: Formato, rivale: string) {
  const valide = partiteFiltrate(partite.filter(p => p.origine === 'online'), utente,
    formato === 'Tutti' ? {} : { punteggioIniziale: formato });
  valide.sort((a, b) => b.creataIl.localeCompare(a.creataIl));
  const avversari = bilancioAvversari(valide, utente);
  const scelto = avversari.find(a => a.id === rivale) ?? avversari[0];
  const totale = statisticheGiocatore(valide, utente);
  if (!scelto) return { totale, avversari };

  const sfide = partiteFiltrate(valide, utente, { avversarioId: scelto.id });
  const precedenti = testaATesta(sfide, utente, scelto.id);
  const io = statisticheGiocatore(sfide, utente);
  const altro = statisticheGiocatore(sfide, scelto.id);
  const righe = [
    ['Vittorie', precedenti.vinteA, precedenti.vinteB],
    ['Leg vinti', io.legVinti, altro.legVinti],
    ['Media a 3', decimali(precedenti.mediaA, 2), decimali(precedenti.mediaB, 2)],
    ['Prime 9', decimali(io.mediaPrime9, 2), decimali(altro.mediaPrime9, 2)],
    ['Al doppio', percentuale(io.percentualeChiusura), percentuale(altro.percentualeChiusura)],
    ['Chiusura record', io.chiusuraMigliore || '–', altro.chiusuraMigliore || '–'],
    ['180', io.centottanta, altro.centottanta],
  ] as const;
  return { totale, avversari, dettaglio: { scelto, righe, ultime: precedenti.ultime.map(id => id === utente ? 'V' : 'P') } };
}
