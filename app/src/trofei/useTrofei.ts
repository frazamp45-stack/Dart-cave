import type { Allenamento, Giocatore, Partita } from '@dartcave/core';
import { trofeiDi } from '@dartcave/stats';
import { useEffect, useMemo, useState } from 'react';
import { sfideRecenti } from '@/online/gruppo';
import { useSessione } from '@/online/useSessione';
import { idDi } from '@/profilo';
import { elencoAllenamenti, elencoGiocatori, elencoPartite } from '@/storage';
import { useArchivio } from '@/ui/useArchivio';

async function leggi() {
  const [giocatori, partite, allenamenti] = await Promise.all([elencoGiocatori(), elencoPartite(), elencoAllenamenti()]);
  return { giocatori, partite, allenamenti };
}

const NESSUNO: Allenamento[] = [];
const unite = (...liste: Partita[][]) => [...new Map(liste.flat().map((p) => [p.id, p])).values()];

/** Le partite del telefono, e appena arrivano anche quelle online del gruppo. `anche` è una partita appena finita. */
export function usePartiteDiTutti(anche?: Partita) {
  const { dati, stato, aggiorna } = useArchivio(leggi);
  const utente = useSessione()?.user.id;
  const [online, arrivano] = useState<Partita[]>([]);
  useEffect(() => {
    let attivo = true;
    // Senza rete bastano quelle del telefono e i trofei salvati.
    if (utente) sfideRecenti(utente).then(({ partite }) => { if (attivo) arrivano(partite); }, () => {});
    return () => { attivo = false; };
  }, [utente, dati]);
  const partite = useMemo(() => unite(dati?.partite ?? [], online, anche ? [anche] : []), [dati, online, anche]);
  return { giocatori: dati?.giocatori, partite, allenamenti: dati?.allenamenti ?? NESSUNO, stato, aggiorna };
}

export const trofeiDelGiocatore = (g: Giocatore, partite: Partita[], allenamenti: Allenamento[]) => trofeiDi(partite, idDi(g), g.trofei, allenamenti);
export type Vinti = ReturnType<typeof trofeiDi>;
