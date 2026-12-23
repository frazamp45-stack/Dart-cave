import { statisticheGiocatore } from '@dartcave/stats';
import { useState } from 'react';
import { client } from '@/online/client';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import type { Partita } from '@dartcave/core';

export function Bilancio({ utente }: { utente: string }) {
  const [dati, mostra] = useState<ReturnType<typeof statisticheGiocatore>>();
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
      mostra(statisticheGiocatore(partite, utente));
    } catch {
      segnala(true);
    } finally {
      attendi(false);
    }
  }

  return dati ? (
    <Card>
      <Testo variante="sottotitolo">Statistiche online</Testo>
      <Testo>{dati.partiteGiocate} concluse · {dati.partiteVinte} vinte · {dati.partitePerse} perse</Testo>
      <Testo>Media {dati.media.toFixed(2)} · {dati.centottanta} volte 180</Testo>
      <Testo>Miglior chiusura · {dati.chiusuraMigliore}</Testo>
      <Bottone variante="neutro" testo="Chiudi statistiche" onPress={() => mostra(undefined)} />
    </Card>
  ) : (
    <>
      {errore && <Testo accessibilityRole="alert">Statistiche non disponibili. Riprova.</Testo>}
      <Bottone variante="neutro" testo="Statistiche online" disabled={attesa} onPress={calcola} />
    </>
  );
}
