import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { Bottone } from './Bottone';
import { Testo } from './Testo';
import { colori } from './tema';

/** Passare una funzione stabile. Scarta risposte tardive dopo la navigazione. */
export function useArchivio<T>(leggi: () => Promise<T>) {
  const [dati, imposta] = useState<T>();
  const [errore, segnala] = useState(false);
  const versione = useRef(0);
  const aggiorna = useCallback(async () => {
    const id = ++versione.current;
    segnala(false);
    try {
      const risultato = await leggi();
      if (id === versione.current) imposta(risultato);
    } catch {
      if (id === versione.current) segnala(true);
    }
  }, [leggi]);

  useFocusEffect(useCallback(() => {
    void aggiorna();
    return () => { versione.current++; };
  }, [aggiorna]));

  const stato = errore ? (
    <>
      <Testo accessibilityRole="alert" colore="pericolo">Lettura dei dati non riuscita.</Testo>
      <Bottone testo="Riprova" onPress={aggiorna} />
    </>
  ) : dati === undefined ? <ActivityIndicator color={colori.primarioVivo} accessibilityLabel="Caricamento" /> : null;
  return { dati: errore ? undefined : dati, aggiorna, stato };
}
