import { useState } from 'react';
import { eliminaPartita } from '@/storage';
import { Bottone, BottoneIcona } from './Bottone';
import { Dialogo } from './Dialogo';

/** Tasto per cancellare una partita in corso. Prima chiede conferma. */
export function CancellaPartita({ id, onCancellata }: { id: string; onCancellata: () => void }) {
  const [conferma, chiedi] = useState(false);
  const [errore, segnala] = useState(false);

  async function cancella() {
    try {
      await eliminaPartita(id);
      chiedi(false);
      onCancellata();
    } catch {
      segnala(true);
    }
  }

  return (
    <>
      <BottoneIcona icona="trash-2" etichetta="Cancella partita" variante="pericolo" onPress={() => { segnala(false); chiedi(true); }} />
      {conferma && (
        <Dialogo titolo="Cancellare la partita?" testo={errore ? 'Cancellazione non riuscita. Riprova.' : 'Non si può recuperare.'} onChiudi={() => chiedi(false)}>
          <Bottone testo="No, tienila" onPress={() => chiedi(false)} />
          <Bottone testo="Sì, cancella" icona="trash-2" variante="pericolo" onPress={cancella} />
        </Dialogo>
      )}
    </>
  );
}
