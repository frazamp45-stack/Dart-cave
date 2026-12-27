import type { Giocatore, GiocatorePartita, Partita } from '@dartcave/core';
import { useEffect, useState } from 'react';
import { elencoGiocatori } from '@/storage';
import { cercaPerNome } from '@/suoni/abbina';
import { colori, coloriGiocatori } from '@/ui/tema';
import { assegnaColori } from './colori';

/** I colori di una partita fuori dal tavolo, gli stessi che si vedono giocando. Online si va per nome. */
export function useColoriPartita({ giocatori, origine = 'locale' }: { giocatori: GiocatorePartita[]; origine?: Partita['origine'] }) {
  const [profili, imposta] = useState<Giocatore[]>();
  useEffect(() => {
    let attivo = true;
    elencoGiocatori().catch(() => []).then((lista) => { if (attivo) imposta(lista); });
    return () => { attivo = false; };
  }, []);

  const scelti = giocatori.map((g) => g.bot ? colori.bot : (origine === 'online'
    ? cercaPerNome(g.nome, profili ?? [], (x) => [x.nome, x.soprannome])
    : profili?.find((x) => x.id === g.id))?.colore);
  const tavolozza = assegnaColori(scelti, coloriGiocatori);
  // Finché i profili non sono letti si resta neutri: meglio che cambiare colore sotto gli occhi.
  return (id: string) => (profili ? tavolozza[Math.max(0, giocatori.findIndex((g) => g.id === id))] : colori.testoTenue);
}
