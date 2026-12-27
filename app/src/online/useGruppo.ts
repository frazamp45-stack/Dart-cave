import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { rispondi, sincronizza, type Dubbio } from './nome';

/** A ogni apertura della schermata allinea Profilo e amici con il server, e rilegge i giocatori se è cambiato qualcosa. */
export function useGruppo(rileggi: () => Promise<void>) {
  const [dubbi, mostra] = useState<Dubbio[]>([]);
  const controlla = useCallback(async (subito = false) => {
    try {
      const esito = await sincronizza(subito);
      mostra(esito.dubbi);
      if (esito.cambiato) await rileggi();
    } catch {
      // Senza rete valgono i giocatori già sul telefono: si riprova alla prossima apertura.
    }
  }, [rileggi]);
  useFocusEffect(useCallback(() => { void controlla(); }, [controlla]));
  return {
    dubbi,
    controlla,
    risolvi: async (d: Dubbio, stessa: boolean) => {
      await rispondi(d, stessa);
      mostra((prima) => prima.filter((x) => x !== d));
      await rileggi();
    },
  };
}
