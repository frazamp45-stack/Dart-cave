import { Confronto } from './Confronto';
import { useState } from 'react';
import { client } from '@/online/client';
import { Bottone } from '@/ui/Bottone';

import { Testo } from '@/ui/Testo';
import type { Partita } from '@dartcave/core';

export function Bilancio({ utente }: { utente: string }) {
  const [dati, mostra] = useState<Partita[]>();
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);

  async function calcola() {
    attendi(true);
    segnala(false);
    try {
      const partite: Partita[] = [];
      let dopo = '';
      for (;;) {
        const richiesta = client!.from('dc_stanze').select('id,partita').eq('fase', 'finita')
          .or('host.eq.' + utente + ',ospite.eq.' + utente).order('id').limit(50);
        if (dopo) richiesta.gt('id', dopo);
        const { data, error } = await richiesta;
        if (error) throw error;
        partite.push(...data.map((s) => s.partita));
        if (data.length < 50) break;
        dopo = data[data.length - 1].id;
      }
      mostra(partite);
    } catch {
      segnala(true);
    } finally {
      attendi(false);
    }
  }

  return <>
    {dati && <Confronto utente={utente} partite={dati} />}
    {errore && <Testo accessibilityRole="alert">Aggiornamento non riuscito. Riprova.</Testo>}
    <Bottone variante="neutro" testo={attesa ? 'Caricamento…' : dati ? 'Aggiorna statistiche' : 'Statistiche online'}
      disabled={attesa} onPress={calcola} />
    {dati && <Bottone variante="neutro" testo="Chiudi statistiche" disabled={attesa}
      onPress={() => { mostra(undefined); segnala(false); }} />}
  </>;
}
