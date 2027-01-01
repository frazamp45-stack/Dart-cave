import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSessione } from '@/online/useSessione';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { useArchivio } from '@/ui/useArchivio';
import { leggiDati } from './dati';
import { meseCorrente, punteggi, type Periodo } from './filtri';
import { Numeri, useVista } from './Numeri';

type Parametri = { giocatore: string; periodo?: Periodo; punteggio?: string };

/** I numeri online di chi si tocca in classifica, con gli stessi filtri scelti lì. */
export default function StatisticheGiocatore() {
  const { giocatore: id, ...iniziali } = useLocalSearchParams<Parametri>();
  const utente = useSessione()?.user.id;
  const leggi = useCallback(() => leggiDati('online', utente, true), [utente]);
  const { dati, stato } = useArchivio(leggi);
  const [periodo, scegliPeriodo] = useState<Periodo>(iniziali.periodo ?? meseCorrente());
  const vista = useVista(punteggi.find((p) => String(p) === iniziali.punteggio));
  return (
    <Schermata>
      <Intestazione titolo={dati && id === dati.io ? 'Le mie statistiche' : dati?.nomi.get(id) ?? 'Statistiche'} sotto="Sfide online" />
      {stato}
      {dati && <Numeri dati={dati} id={id} origine="online" avversari="persone" periodo={periodo} scegliPeriodo={scegliPeriodo} vista={vista} />}
    </Schermata>
  );
}
