import { useState } from 'react';
import { eliminaPartita } from '@/storage';
import { Bottone } from './Bottone';
import { Testo } from './Testo';

/** Tasto per cancellare una partita in corso, con conferma sul posto. */
export function CancellaPartita({ id, onCancellata }: { id: string; onCancellata: () => void }) {
  const [conferma, chiedi] = useState(false);
  const [errore, segnala] = useState(false);

  async function cancella() {
    try {
      await eliminaPartita(id);
      onCancellata();
    } catch {
      segnala(true);
    }
  }

  if (!conferma) return <Bottone testo="Cancella partita" icona="trash-2" variante="neutro" onPress={() => chiedi(true)} />;
  return (
    <>
      <Testo>Cancellare questa partita? Non si può recuperare.</Testo>
      {errore && <Testo accessibilityRole="alert">Cancellazione non riuscita. Riprova.</Testo>}
      <Bottone testo="Sì, cancella" icona="trash-2" onPress={cancella} />
      <Bottone testo="No, tienila" variante="neutro" onPress={() => chiedi(false)} />
    </>
  );
}
