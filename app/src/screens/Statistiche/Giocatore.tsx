import { partiteFiltrate } from '@dartcave/stats';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useSessione } from '@/online/useSessione';
import { Fila } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Tendina } from '@/ui/Tendina';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { leggiDati, type Origine } from './dati';
import { filtroDi, meseCorrente, nomePeriodo, nomePunteggio, periodi, punteggi, type Periodo, type Punteggio } from './filtri';
import { Prestazioni } from './Prestazioni';

type Parametri = { giocatore: string; origine?: Origine; periodo?: Periodo; punteggio?: string };
type Avversari = 'persone' | 'bot';

/** I numeri di un giocatore, con gli stessi filtri scelti in classifica. Uguale per telefono e online. */
export default function StatisticheGiocatore() {
  const { giocatore: id, origine = 'telefono', ...iniziali } = useLocalSearchParams<Parametri>();
  const utente = useSessione()?.user.id;
  const leggi = useCallback(() => leggiDati(origine, utente, true), [origine, utente]);
  const { dati, stato } = useArchivio(leggi);
  const [periodo, scegliPeriodo] = useState<Periodo>(iniziali.periodo ?? meseCorrente());
  const [punteggio, scegliPunteggio] = useState<Punteggio>(punteggi.find((p) => String(p) === iniziali.punteggio) ?? 'tutti');
  const [avversari, scegliAvversari] = useState<Avversari>('persone');
  const filtro = useMemo(() => ({ ...filtroDi(periodo, punteggio), avversari }), [periodo, punteggio, avversari]);

  const partite = useMemo(() => (dati ? partiteFiltrate(dati.partite, id, filtro) : []), [dati, id, filtro]);
  const sue = useMemo(() => dati?.partite.filter((p) => p.giocatori.some((g) => g.id === id)) ?? [], [dati, id]);
  const conBot = sue.some((p) => p.stato === 'finita' && p.giocatori.some((g) => g.bot));

  return (
    <Schermata>
      <Intestazione titolo={dati && id === dati.io ? 'Le mie statistiche' : dati?.nomi.get(id) ?? 'Statistiche'} sotto={origine === 'online' ? 'Sfide online' : 'Partite sul telefono'} />
      {stato}
      {dati && <>
        <Fila>
          <Tendina titolo="Periodo" opzioni={periodi(sue)} valore={periodo} scegli={scegliPeriodo} etichetta={nomePeriodo} />
          <Tendina titolo="Punteggio" opzioni={punteggi} valore={punteggio} scegli={scegliPunteggio} etichetta={nomePunteggio} />
        </Fila>
        {conBot && <Fila>
          <Tendina<Avversari> titolo="Avversari" opzioni={['persone', 'bot']} valore={avversari} scegli={scegliAvversari}
            etichetta={(v) => (v === 'bot' ? 'Contro i bot' : 'Sfide vere')} />
        </Fila>}
        {partite.length
          ? <Prestazioni partite={partite} id={id} filtro={filtro} unMese={periodo.includes('-')} origine={origine} io={dati.io} />
          : <Card>
            <Testo variante="sottotitolo">Nessuna partita</Testo>
            <Testo colore="testoTenue">Con questi filtri non c’è niente da contare. Cambia periodo o punteggio.</Testo>
          </Card>}
      </>}
    </Schermata>
  );
}
