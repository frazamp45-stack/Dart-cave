import { partiteFiltrate } from '@dartcave/stats';
import { useMemo, useState } from 'react';
import type { Partita } from '@dartcave/core';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import type { Dati, Origine } from './dati';
import { TastoFiltri } from './TastoFiltri';
import { filtroDi, periodi, type Periodo, type Punteggio } from './filtri';
import { Prestazioni, type Scheda } from './Prestazioni';
import { SoloMie } from './SoloMie';

/** Quello che si sta guardando: resta passando da Online a Locale o Bot. */
export function useVista(punteggioIniziale: Punteggio = 'tutti') {
  const [punteggio, scegliPunteggio] = useState<Punteggio>(punteggioIniziale);
  const [scheda, cambiaScheda] = useState<Scheda>('Riepilogo');
  return { punteggio, scegliPunteggio, scheda, cambiaScheda };
}

type Props = {
  dati: Dati;
  id: string;
  origine: Origine;
  avversari: 'persone' | 'bot';
  periodo: Periodo;
  scegliPeriodo: (p: Periodo) => void;
  vista: ReturnType<typeof useVista>;
  /** Le sfide con le stesse persone giocate dall'altra parte, online o sul telefono. */
  altrove?: Partita[];
  giocatori?: string[];
  scegliGiocatore?: (id: string) => void;
};

/** I numeri di un giocatore con i suoi filtri. Uguale per online, locale e bot. */
export function Numeri({ dati, id, origine, avversari, periodo, scegliPeriodo, vista, altrove, giocatori, scegliGiocatore }: Props) {
  const { punteggio, scegliPunteggio, scheda, cambiaScheda } = vista;
  const filtro = useMemo(() => ({ ...filtroDi(periodo, punteggio), avversari }), [periodo, punteggio, avversari]);
  const partite = useMemo(() => partiteFiltrate(dati.partite, id, filtro), [dati, id, filtro]);
  const sue = useMemo(() => partiteFiltrate(dati.partite, id, { avversari }), [dati, id, avversari]);
  return (
    <>
      <TastoFiltri periodo={periodo} periodi={periodi(sue)} scegliPeriodo={scegliPeriodo} punteggio={punteggio} scegliPunteggio={scegliPunteggio}
        giocatori={giocatori?.map((g) => ({ id: g, nome: dati.nomi.get(g)! }))} giocatore={id} scegliGiocatore={scegliGiocatore} />
      {dati.soloMie && id !== dati.io && <SoloMie />}
      {partite.length
        ? <Prestazioni partite={partite} altrove={altrove} id={id} filtro={filtro} unMese={periodo.includes('-')} origine={origine} io={dati.io}
          nomi={dati.nomi} scheda={scheda} cambiaScheda={cambiaScheda} />
        : <Card>
          <Testo variante="sottotitolo">Nessuna partita</Testo>
          <Testo colore="testoTenue">Con questi filtri non c’è niente da contare. Cambiali dal tasto qui sopra.</Testo>
        </Card>}
    </>
  );
}
