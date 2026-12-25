import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { annullaUltimaFreccetta, creaPartita, finitaPerResa, nuovoId, type Partita } from '@dartcave/core';
import { riepilogoPartita } from '@dartcave/stats';
import { caricaPartita, salvaPartita } from '@/storage';
import { salvaVisita } from '@/storage/ripresa';
import { colori, caratteri, raggio, spazi } from '@/ui/tema';
import { Tasto } from '../Gioco/Tasto';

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

  const riepilogo = riepilogoPartita(partita);
  const vincitore = partita.giocatori.find((g) => g.id === partita.vincitoreId);
  const resa = finitaPerResa(partita);
  const conSet = partita.impostazioni.setPerPartita > 1;
  const righe: { nome: string; valore: (r: (typeof riepilogo)[number]) => string }[] = [
    ...(conSet ? [{ nome: 'Set', valore: (r: (typeof riepilogo)[number]) => String(r.setVinti) }] : []),
    { nome: 'Leg', valore: (r) => String(r.legVinti) },
    { nome: 'Media 3 freccette', valore: (r) => r.media.toFixed(2) },
    { nome: '% chiusura', valore: (r) => (r.percentualeDoppi === undefined ? '–' : `${Math.round(r.percentualeDoppi * 100)}%`) },
    { nome: 'Chiusura migliore', valore: (r) => (r.chiusuraMigliore ? String(r.chiusuraMigliore) : '–') },
    { nome: 'Turno migliore', valore: (r) => String(r.turnoMigliore) },
    { nome: '180', valore: (r) => String(r.centottanta) },
    { nome: 'Freccette', valore: (r) => String(r.freccette) },
  ];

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
        <Text style={stili.etichetta}>VINCE</Text>
        <Text style={stili.vincitore}>{vincitore?.nome ?? '–'}</Text>
        {resa && <Text style={stili.resa}>Per resa: contano solo i tiri già fatti</Text>}

        <View style={stili.tabella}>
          <View style={stili.riga}>
            <Text style={[stili.cella, stili.nomeRiga]} />
            {partita.giocatori.map((g) => (
              <Text key={g.id} style={[stili.cella, stili.intestazione]} numberOfLines={1}>
                {g.nome}
              </Text>
            ))}
          </View>
          {righe.map((r) => (
            <View key={r.nome} style={stili.riga}>
              <Text style={[stili.cella, stili.nomeRiga]}>{r.nome}</Text>
              {riepilogo.map((x) => (
                <Text key={x.giocatoreId} style={[stili.cella, stili.valore]}>
                  {r.valore(x)}
                </Text>
              ))}
            </View>
          ))}
        </View>

        <View style={stili.bottoni}>
          <Tasto testo="RIVINCITA" tipo="primario" piccolo onPress={rivincita} />
          <Tasto testo="HOME" tipo="secondario" piccolo onPress={() => router.dismissTo('/')} />
        </View>
        {partita.stato === 'finita' && partita.origine === 'locale' && (
          <Tasto testo={resa ? '↶ RIAPRI LA PARTITA' : '↶ CORREGGI ULTIMO TIRO'} tipo="secondario" piccolo onPress={correggi} style={{ flex: 0 }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center', gap: spazi.m },
  resa: { color: colori.testoTenue, textAlign: 'center', fontSize: 16, marginTop: -spazi.m },
  tenue: { color: colori.testoTenue },
  contenuto: { padding: spazi.l, gap: spazi.l, width: '100%', maxWidth: 640, alignSelf: 'center' },
  etichetta: { color: colori.testoTenue, textAlign: 'center', fontFamily: caratteri.medio, fontSize: 20, letterSpacing: 2 },
  vincitore: { color: colori.primario, textAlign: 'center', fontSize: 64, fontFamily: caratteri.titolo, textTransform: 'uppercase', marginTop: -spazi.m },
  tabella: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.s },
  riga: { flexDirection: 'row', alignItems: 'center' },
  cella: { flex: 1, textAlign: 'right', paddingLeft: spazi.s },
  nomeRiga: { flex: 1.6, textAlign: 'left', color: colori.testoTenue },
  intestazione: { color: colori.testo, fontFamily: caratteri.titolo, fontSize: 20, textTransform: 'uppercase' },
  valore: { color: colori.testo, fontSize: 24, fontFamily: caratteri.numero },
  bottoni: { flexDirection: 'row', gap: spazi.s },
});
