import { useRef, useState } from 'react';

/** Un'operazione online alla volta, con l'eventuale errore da mostrare. */
export function useAzioni(aggiorna: () => void) {
  const [attesa, attendi] = useState(false);
  const [avviso, segnala] = useState('');
  const blocco = useRef(false);

  /** true se è andata a buon fine. */
  async function esegui(azione: () => Promise<void>): Promise<boolean> {
    if (blocco.current) return false;
    blocco.current = true;
    attendi(true);
    segnala('');
    try {
      await azione();
      return true;
    } catch (e) {
      segnala(e instanceof Error ? e.message : 'Operazione non riuscita');
      return false;
    } finally {
      aggiorna();
      blocco.current = false;
      attendi(false);
    }
  }
  return { attesa, avviso, segnala, esegui };
}
