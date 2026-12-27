import type { Giocatore, GiocatorePartita, Partita } from '@dartcave/core';
import { useEffect, useState } from 'react';
import { usePresenze } from '@/online/presenza';
import { profiloOnline } from '@/online/profili';
import { elencoGiocatori } from '@/storage';
import { colori, coloriGiocatori } from '@/ui/tema';
import { assegnaColori } from './colori';

/** I colori di una partita fuori dal tavolo, gli stessi che si vedono giocando. */
export function useColoriPartita({ giocatori, origine = 'locale' }: { giocatori: GiocatorePartita[]; origine?: Partita['origine'] }) {
  const [profili, imposta] = useState<Giocatore[]>();
  const visti = usePresenze();
  useEffect(() => {
    let attivo = true;
    elencoGiocatori().catch(() => []).then((lista) => { if (attivo) imposta(lista); });
    return () => { attivo = false; };
  }, []);

  const trovati = giocatori.map((g) => {
    if (g.bot) return { io: false, colore: colori.bot };
    if (origine === 'online') return profiloOnline(g, profili ?? [], visti);
    const p = profili?.find((x) => x.id === g.id);
    return { io: !!p?.mio, colore: p?.colore };
  });
  const tavolozza = assegnaColori(trovati.map((t) => t.colore), coloriGiocatori, trovati.findIndex((t) => t.io));
  // Finché i profili non sono letti si resta neutri: meglio che cambiare colore sotto gli occhi.
  return (id: string) => (profili ? tavolozza[Math.max(0, giocatori.findIndex((g) => g.id === id))] : colori.testoTenue);
}
