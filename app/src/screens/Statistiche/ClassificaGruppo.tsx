import { useCallback } from 'react';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { Accesso } from './Accesso';
import { Classifica } from './Classifica';
import { leggiDati } from './dati';
import { meseCorrente } from './filtri';
import { SoloMie } from './SoloMie';
import { usePeriodo } from './usePeriodo';

/** La classifica aperta dalla Home. */
export default function ClassificaSchermata() {
  return (
    <Schermata>
      <Accesso titolo="Classifica del gruppo">{(utente) => <ClassificaGruppo key={utente} utente={utente} />}</Accesso>
    </Schermata>
  );
}

/** Contano solo le sfide online. È la stessa dalla Home e nella scheda Classifica di Online. */
export function ClassificaGruppo({ utente }: { utente: string }) {
  const leggi = useCallback(() => leggiDati('online', utente), [utente]);
  const { dati, stato } = useArchivio(leggi);
  const [periodo, scegliPeriodo] = usePeriodo('classifica', meseCorrente());
  return (
    <>
      {stato}
      {dati?.soloMie && <SoloMie />}
      {dati && periodo && (dati.partite.some((p) => p.stato === 'finita')
        ? <Classifica dati={dati} periodo={periodo} scegliPeriodo={scegliPeriodo} />
        : <Card>
          <Testo variante="sottotitolo">Nessuna sfida conclusa</Testo>
          <Testo colore="testoTenue">Finisci una sfida online per vedere la classifica del gruppo.</Testo>
        </Card>)}
    </>
  );
}
