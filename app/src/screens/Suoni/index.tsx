import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import type { AudioLocale, Giocatore } from '@dartcave/core';
import { elencoGiocatori, salvaGiocatore } from '@/storage';
import {
  caricaImpostazioniSuoni,
  eliminaAudio,
  ferma,
  salvaImpostazioniSuoni,
  scegliAudio,
  suona,
  type EventoSuono,
  type ImpostazioniSuoni,
} from '@/suoni';
import { colori, caratteri, coloriGiocatori, raggio, spazi } from '@/ui/tema';

const EVENTI: { evento: EventoSuono; nome: string; predefinito: string }[] = [
  { evento: '180', nome: '180', predefinito: 'Fanfara Dart Cave' },
  { evento: 'bigfish', nome: 'Big Fish (170)', predefinito: 'Fanfara Dart Cave' },
  { evento: 'checkout', nome: 'Checkout 70+', predefinito: 'Jingle chiusura' },
  { evento: 'alti', nome: 'Punteggi 140+', predefinito: 'Scintilla' },
];

/** Una prova dura poco: giusto per sentire che è il file giusto. */
const PROVA_MS = 10000;

/**
 * Suoni: la presentazione del prematch, i suoni delle feste e la canzone
 * di ingresso di ogni giocatore. I file si scelgono dal telefono e restano
 * solo su quel telefono.
 */
export default function SuoniSchermata() {
  const [suoni, setSuoni] = useState<ImpostazioniSuoni>({});
  const [giocatori, setGiocatori] = useState<Giocatore[]>([]);
  const [inProva, setInProva] = useState<string | null>(null);

  useEffect(() => {
    void caricaImpostazioniSuoni().then(setSuoni);
    void elencoGiocatori().then(setGiocatori).catch(() => {});
    return () => ferma();
  }, []);

  const avvisa = (e: unknown) => {
    const testo = e instanceof Error ? e.message : 'Non sono riuscito a leggere il file';
    Alert.alert('Audio non caricato', testo);
  };

  const cambiaEvento = useCallback(
    async (evento: EventoSuono, nuovo: AudioLocale | undefined) => {
      eliminaAudio(suoni[evento]);
      const aggiornati = { ...suoni, [evento]: nuovo };
      if (!nuovo) delete aggiornati[evento];
      setSuoni(aggiornati);
      await salvaImpostazioniSuoni(aggiornati);
    },
    [suoni],
  );

  const cambiaCanzone = async (g: Giocatore, nuova: AudioLocale | undefined) => {
    eliminaAudio(g.canzoneIngresso);
    const aggiornato: Giocatore = { ...g, canzoneIngresso: nuova };
    if (!nuova) delete aggiornato.canzoneIngresso;
    setGiocatori((lista) => lista.map((x) => (x.id === g.id ? aggiornato : x)));
    await salvaGiocatore(aggiornato);
  };

  const prova = (chiave: string, audio: AudioLocale) => {
    if (inProva === chiave) {
      ferma();
      setInProva(null);
      return;
    }
    setInProva(chiave);
    suona(audio, { massimoMs: PROVA_MS, allaFine: () => setInProva((c) => (c === chiave ? null : c)) });
  };

  const riga = (chiave: string, titolo: string, audio: AudioLocale | undefined, vuoto: string, onCambia: (a: AudioLocale | undefined) => Promise<void>, colore?: string) => (
    <View key={chiave} style={stili.riga}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[stili.rigaTitolo, colore ? { color: colore } : null]} numberOfLines={1}>
          {titolo}
        </Text>
        <Text style={[stili.rigaFile, !audio && { color: colori.testoTenue }]} numberOfLines={1}>
          {audio ? `♪ ${audio.nome}` : vuoto}
        </Text>
      </View>
      {audio && (
        <Tasto testo={inProva === chiave ? '■' : '▶'} etichetta={`Prova ${titolo}`} onPress={() => prova(chiave, audio)} />
      )}
      {audio && <Tasto testo="✕" etichetta={`Togli ${titolo}`} onPress={() => void onCambia(undefined)} />}
      <Tasto
        testo={audio ? 'CAMBIA' : 'SCEGLI'}
        etichetta={`Scegli ${titolo}`}
        largo
        onPress={async () => {
          try {
            const a = await scegliAudio();
            if (a) await onCambia(a);
          } catch (e) {
            avvisa(e);
          }
        }}
      />
    </View>
  );

  return (
    <ScrollView style={stili.schermo} contentContainerStyle={stili.contenuto}>
      <Stack.Screen options={{ title: 'SUONI' }} />
      <Text style={stili.nota}>I file audio si scelgono dal telefono e restano solo su questo telefono.</Text>

      <Text style={stili.sezione}>PREMATCH</Text>
      {riga('presentazione', 'Presentazione', suoni.presentazione, 'Nessuna', (a) => cambiaEvento('presentazione', a))}

      <Text style={stili.sezione}>CANZONI DI INGRESSO</Text>
      {giocatori.length === 0 && <Text style={stili.nota}>Crea prima i giocatori.</Text>}
      {giocatori.map((g, i) =>
        riga(`g-${g.id}`, g.nome, g.canzoneIngresso, 'Nessuna', (a) => cambiaCanzone(g, a), g.colore ?? coloriGiocatori[i % coloriGiocatori.length]),
      )}

      <Text style={stili.sezione}>FESTE</Text>
      {EVENTI.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.predefinito, (a) => cambiaEvento(e.evento, a)))}
    </ScrollView>
  );
}

function Tasto({ testo, etichetta, onPress, largo }: { testo: string; etichetta: string; onPress: () => void; largo?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etichetta} onPress={onPress} style={({ pressed }) => [stili.tasto, largo && stili.tastoLargo, pressed && { opacity: 0.6 }]}>
      <Text style={stili.tastoTesto}>{testo}</Text>
    </Pressable>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  contenuto: { padding: spazi.l, gap: spazi.s, paddingBottom: spazi.xxl },
  nota: { color: colori.testoTenue, fontSize: 15 },
  sezione: { fontFamily: caratteri.titolo, fontSize: 22, color: colori.primario, marginTop: spazi.l, letterSpacing: 1 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  rigaTitolo: { fontFamily: caratteri.titolo, fontSize: 24, color: colori.testo },
  rigaFile: { color: colori.testo, fontSize: 14 },
  tasto: { minWidth: 44, height: 44, borderRadius: raggio.bottone, backgroundColor: colori.superficieAlta, alignItems: 'center', justifyContent: 'center' },
  tastoLargo: { paddingHorizontal: spazi.m, backgroundColor: colori.primario },
  tastoTesto: { fontFamily: caratteri.titolo, fontSize: 18, color: colori.testo },
});
