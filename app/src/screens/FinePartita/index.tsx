import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { annullaUltimaFreccetta, creaPartita, finitaPerResa, nuovoId, type Partita } from '@dartcave/core';
import { caricaPartita, salvaPartita } from '@/storage';
import { salvaVisita } from '@/storage/ripresa';
import { colori, spazi } from '@/ui/tema';
import { Tasto } from '../Gioco/Tasto';
import { Riepilogo } from './Riepilogo';

/** Riepilogo a fine partita (compito C4). Si apre con il parametro `id`. */
export default function FinePartitaSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [partita, setPartita] = useState<Partita>();

  useEffect(() => {
    if (id) void caricaPartita(id).then(setPartita);
  }, [id]);

  if (!partita) {
    return (
      <View style={stili.schermo}>
        <Text style={stili.tenue}>Partita non trovata</Text>
        <Tasto testo="HOME" tipo="primario" onPress={() => router.dismissTo('/')} style={{ flex: 0, minWidth: 200 }} />
      </View>
    );
  }

  async function rivincita() {
    const nuova = creaPartita({
      id: nuovoId(),
      impostazioni: partita!.impostazioni,
      // Nella rivincita inizia chi ha cominciato secondo.
      giocatori: [...partita!.giocatori.slice(1), partita!.giocatori[0]],
    });
    await salvaPartita(nuova);
    router.replace({ pathname: '/gioco', params: { id: nuova.id } });
  }

  /** Chiusura o resa per sbaglio: si torna in partita con l'ultimo tiro (o la resa) tolto. */
  async function correggi() {
    const { partita: riaperta, freccette } = annullaUltimaFreccetta(partita!);
    await salvaPartita(riaperta);
    await salvaVisita(riaperta, freccette);
    router.replace({ pathname: '/gioco', params: { id: riaperta.id } });
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colori.sfondo }}>
      <ScrollView contentContainerStyle={stili.contenuto}>
        <Riepilogo partita={partita} />

        <View style={stili.bottoni}>
          <Tasto testo="RIVINCITA" tipo="primario" piccolo onPress={rivincita} />
          <Tasto testo="HOME" tipo="secondario" piccolo onPress={() => router.dismissTo('/')} />
        </View>
        {partita.stato === 'finita' && partita.origine === 'locale' && (
          <Tasto testo={finitaPerResa(partita) ? '↶ RIAPRI LA PARTITA' : '↶ CORREGGI ULTIMO TIRO'} tipo="secondario" piccolo onPress={correggi} style={{ flex: 0 }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center', gap: spazi.m },
  tenue: { color: colori.testoTenue },
  contenuto: { padding: spazi.l, gap: spazi.l, width: '100%', maxWidth: 640, alignSelf: 'center' },
  bottoni: { flexDirection: 'row', gap: spazi.s },
});
