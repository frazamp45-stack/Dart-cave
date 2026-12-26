import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { creaPartita, finitaPerResa, nuovoId, sorteggiaChiInizia, type Partita } from '@dartcave/core';
import { annullaTiro } from '@/bot/partita';
import { caricaPartita, salvaPartita } from '@/storage';
import { salvaVisita } from '@/storage/ripresa';
import { Bottone, Fila } from '@/ui/Bottone';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { Riepilogo } from './Riepilogo';

/** Riepilogo a fine partita (compito C4). Si apre con il parametro `id`. */
export default function FinePartitaSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [partita, setPartita] = useState<Partita>();
  const [cercata, setCercata] = useState(false);

  useEffect(() => {
    if (!id) return setCercata(true);
    void caricaPartita(id).then(setPartita).finally(() => setCercata(true));
  }, [id]);

  const home = () => router.dismissTo('/');

  if (!partita) {
    return (
      <Schermata azioni={<Bottone testo="Home" icona="home" onPress={home} />}>
        {cercata && <Testo colore="testoTenue">Partita non trovata</Testo>}
      </Schermata>
    );
  }

  async function rivincita() {
    // Chi inizia si sorteggia da capo, come in una partita nuova.
    const nuova = sorteggiaChiInizia(creaPartita({
      id: nuovoId(),
      impostazioni: partita!.impostazioni,
      giocatori: partita!.giocatori,
    }));
    await salvaPartita(nuova);
    router.replace({ pathname: '/gioco', params: { id: nuova.id } });
  }

  /** Chiusura o resa per sbaglio: si torna in partita con l'ultimo tiro (o la resa) tolto. */
  async function correggi() {
    const { partita: riaperta, freccette } = annullaTiro(partita!);
    await salvaPartita(riaperta);
    await salvaVisita(riaperta, freccette);
    router.replace({ pathname: '/gioco', params: { id: riaperta.id } });
  }

  return (
    <Schermata azioni={<>
      <Bottone testo="Rivincita" icona="rotate-cw" onPress={rivincita} />
      <Fila>
        {partita.stato === 'finita' && partita.origine === 'locale' && (
          <Bottone testo={finitaPerResa(partita) ? 'Riapri partita' : 'Correggi tiro'} icona="corner-up-left" variante="neutro" affiancato onPress={correggi} />
        )}
        <Bottone testo="Home" icona="home" variante="neutro" affiancato onPress={home} />
      </Fila>
    </>}>
      <Riepilogo partita={partita} />
    </Schermata>
  );
}
