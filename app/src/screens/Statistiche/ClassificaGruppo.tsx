import { useCallback, useState } from 'react';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { Accesso } from './Accesso';
import { Classifica, MINIMO_PARTITE, quantiDentro } from './Classifica';
import { leggiDati } from './dati';
import { meseCorrente, nomePeriodo, type Periodo } from './filtri';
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
  const [aMano, segnaAMano] = useState(false);
  const scegli = (p: Periodo) => { segnaAMano(true); scegliPeriodo(p); };
  // A inizio mese la classifica sarebbe vuota: finché non c'è una gara si parte da quella di sempre.
  const presto = !aMano && !!dati && periodo === meseCorrente() && quantiDentro(dati, periodo) < 2;
  return (
    <>
      {stato}
      {dati?.soloMie && <SoloMie />}
      {dati && periodo && (dati.partite.some((p) => p.stato === 'finita')
        ? <Classifica dati={dati} periodo={presto ? 'sempre' : periodo} scegliPeriodo={scegli}
          avviso={presto ? `${nomePeriodo(periodo)} parte quando almeno in due avete ${MINIMO_PARTITE} partite. Intanto ecco la classifica di sempre.` : undefined} />
        : <Card>
          <Testo variante="sottotitolo">Nessuna sfida conclusa</Testo>
          <Testo colore="testoTenue">Finisci una sfida online per vedere la classifica del gruppo.</Testo>
        </Card>)}
    </>
  );
}
