import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { client, leggi, type Dati } from './client';

// Realtime notifica i cambiamenti. La fonte dei dati è sempre il server con RLS.
export function useSincronizzazione(stanza: string) {
  const [dati, mostra] = useState<Dati>();
  const [live, impostaLive] = useState(false);
  const [errore, segnala] = useState(false);
  const carica = useRef<() => void>(() => {});
  useFocusEffect(useCallback(() => {
    let attivo = true;
    let occupato = false;
    let ripeti = false;
    let connesso = false;
    let offline = false;
    const aggiorna = async () => {
      if (!attivo) return;
      if (occupato) { ripeti = true; return; }
      occupato = true;
      try {
        const risposta = await leggi(stanza);
        if (attivo) { mostra(risposta); segnala(false); offline = false; }
      } catch {
        if (attivo) { segnala(true); offline = true; }
      } finally {
        occupato = false;
        if (ripeti && attivo) { ripeti = false; void aggiorna(); }
      }
    };
    carica.current = aggiorna;
    const canale = client!.channel('dart-cave-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dc_stanze' }, aggiorna)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dc_amici' }, aggiorna)
      .subscribe((stato) => {
        if (!attivo) return;
        connesso = stato === 'SUBSCRIBED';
        impostaLive(connesso);
        if (connesso) void aggiorna();
      });
    void aggiorna();
    const timer = setInterval(() => {
      if ((!connesso || offline) && AppState.currentState === 'active') void aggiorna();
    }, 10000);
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') void aggiorna(); });
    return () => {
      attivo = false;
      clearInterval(timer);
      app.remove();
      void client!.removeChannel(canale);
    };
  }, [stanza]));
  return { dati, live, errore, aggiorna: () => carica.current() };
}
