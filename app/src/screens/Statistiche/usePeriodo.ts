import Storage from 'expo-sqlite/kv-store';
import { useEffect, useState } from 'react';
import { daRicordare, ricordato, type Periodo } from './filtri';

/**
 * Il periodo scelto l'ultima volta. Statistiche e Classifica ricordano ognuna il suo.
 * È solo una comodità: se non si legge vale quello predefinito. Finché non è pronto è undefined.
 */
export function usePeriodo(dove: 'statistiche' | 'classifica', predefinito: Periodo) {
  const [periodo, imposta] = useState<Periodo>();
  const chiave = `periodo:${dove}`;
  useEffect(() => {
    let attivo = true;
    const usa = (testo: string | null) => {
      if (attivo) imposta((scelto) => scelto ?? ricordato(testo) ?? predefinito);
    };
    Storage.getItemAsync(chiave).then(usa, () => usa(null));
    return () => { attivo = false; };
  }, [chiave, predefinito]);

  const scegli = (nuovo: Periodo) => {
    imposta(nuovo);
    Storage.setItemAsync(chiave, daRicordare(nuovo)).catch(() => {});
  };
  return [periodo, scegli] as const;
}
