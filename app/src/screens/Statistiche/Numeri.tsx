import { partiteFiltrate } from '@dartcave/stats';
import { useMemo, useState } from 'react';
import { Fila } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Tendina } from '@/ui/Tendina';
import { Testo } from '@/ui/Testo';
import type { Dati, Origine } from './dati';
import { filtroDi, nomePeriodo, nomePunteggio, periodi, punteggi, type Periodo, type Punteggio } from './filtri';
import { Prestazioni } from './Prestazioni';
import { SoloMie } from './SoloMie';

type Props = {
  dati: Dati;
  id: string;
  origine: Origine;
  avversari: 'persone' | 'bot';
  periodo: Periodo;
  scegliPeriodo: (p: Periodo) => void;
  punteggioIniziale?: Punteggio;
};

/** I numeri di un giocatore con i suoi filtri. Uguale per online, locale e bot. */
export function Numeri({ dati, id, origine, avversari, periodo, scegliPeriodo, punteggioIniziale = 'tutti' }: Props) {
  const [punteggio, scegliPunteggio] = useState<Punteggio>(punteggioIniziale);
  const filtro = useMemo(() => ({ ...filtroDi(periodo, punteggio), avversari }), [periodo, punteggio, avversari]);
  const partite = useMemo(() => partiteFiltrate(dati.partite, id, filtro), [dati, id, filtro]);
  const sue = useMemo(() => partiteFiltrate(dati.partite, id, { avversari }), [dati, id, avversari]);
  return (
    <>
      <Fila>
        <Tendina titolo="Periodo" opzioni={periodi(sue)} valore={periodo} scegli={scegliPeriodo} etichetta={nomePeriodo} />
        <Tendina titolo="Punteggio" opzioni={punteggi} valore={punteggio} scegli={scegliPunteggio} etichetta={nomePunteggio} />
      </Fila>
      {dati.soloMie && id !== dati.io && <SoloMie />}
      {partite.length
        ? <Prestazioni partite={partite} id={id} filtro={filtro} unMese={periodo.includes('-')} origine={origine} io={dati.io} />
        : <Card>
          <Testo variante="sottotitolo">Nessuna partita</Testo>
          <Testo colore="testoTenue">Con questi filtri non c’è niente da contare. Cambia periodo o punteggio.</Testo>
        </Card>}
    </>
  );
}
