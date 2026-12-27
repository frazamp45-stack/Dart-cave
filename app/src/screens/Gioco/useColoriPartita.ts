import type { Giocatore, GiocatorePartita, Partita } from '@dartcave/core';
import { useEffect, useState } from 'react';
import { usePresenze } from '@/online/presenza';
import { profiloOnline } from '@/online/profili';
import { soprannomeAccanto } from '@/profilo';
import { elencoGiocatori } from '@/storage';
import { colori, coloriGiocatori } from '@/ui/tema';
import { assegnaColori } from './colori';

type Parametri = { giocatori: GiocatorePartita[]; origine?: Partita['origine'] };

/** I colori di una partita fuori dal tavolo, gli stessi che si vedono giocando. */
export const useColoriPartita = (partita: Parametri) => useAspettoPartita(partita).coloreDi;

/** Colori e soprannomi. Il soprannome manca se in quella partita era già il nome. */
export function useAspettoPartita({ giocatori, origine = 'locale' }: Parametri) {
  const [profili, imposta] = useState<Giocatore[]>();
  const visti = usePresenze();
  useEffect(() => {
    let attivo = true;
    elencoGiocatori().catch(() => []).then((lista) => { if (attivo) imposta(lista); });
    return () => { attivo = false; };
  }, []);

  const trovati = giocatori.map((g) => {
    if (g.bot) return { io: false, colore: colori.bot, soprannome: undefined };
    if (origine === 'online') return profiloOnline(g, profili ?? [], visti);
    const p = profili?.find((x) => x.id === g.id);
    return { io: !!p?.mio, colore: p?.colore, soprannome: p?.soprannome };
  });
  const tavolozza = assegnaColori(trovati.map((t) => t.colore), coloriGiocatori, trovati.findIndex((t) => t.io));
  // Finché i profili non sono letti si resta neutri: meglio che cambiare colore sotto gli occhi.
  const posto = (id: string) => Math.max(0, giocatori.findIndex((g) => g.id === id));
  return {
    coloreDi: (id: string) => (profili ? tavolozza[posto(id)] : colori.testoTenue),
    soprannomeDi: (id: string) => soprannomeAccanto(giocatori[posto(id)].nome, trovati[posto(id)].soprannome),
  };
}
