import { Confronto } from './Confronto';
import { useState } from 'react';
import { sfideFinite } from '@/online/finite';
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
      mostra(await sfideFinite(utente));
    } catch {
      segnala(true);
    } finally {
      attendi(false);
    }
  }

  return <>
    {dati && <Confronto utente={utente} partite={dati} />}
    {errore && <Testo accessibilityRole="alert" colore="pericolo">Aggiornamento non riuscito. Riprova.</Testo>}
    <Bottone variante="neutro" testo={attesa ? 'Caricamento…' : dati ? 'Aggiorna statistiche' : 'Statistiche online'}
      disabled={attesa} onPress={calcola} />
    {dati && <Bottone variante="neutro" testo="Chiudi statistiche" disabled={attesa}
      onPress={() => { mostra(undefined); segnala(false); }} />}
  </>;
}
