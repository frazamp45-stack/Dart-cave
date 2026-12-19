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

/** I pezzi comuni del presentatore, in ordine di prematch. */
const PRESENTATORE: { evento: EventoSuono; nome: string; esempio: string }[] = [
  { evento: 'presentazione', nome: 'Benvenuto', esempio: '«Signore e signoriii... dalla Dart Cave...»' },
  { evento: 'primoSfidante', nome: 'Primo sfidante', esempio: '«Il primo sfidante della serata...»' },
  { evento: 'avversario', nome: 'Avversario', esempio: '«E il suo avversario...»' },
  { evento: 'ancora', nome: 'Ancora', esempio: '«E ancora, sul palco...» (3+ giocatori)' },
  { evento: 'precedenti', nome: 'Precedenti', esempio: '«E adesso i precedenti...»' },
  { evento: 'gameOn', nome: 'Game on', esempio: '«Game on!»' },
];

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

  type AudioGiocatore = 'canzone' | 'nome' | 'inizia';
  const cambiaGiocatore = async (g: Giocatore, quale: AudioGiocatore, nuovo: AudioLocale | undefined) => {
    const vecchio = quale === 'canzone' ? g.canzoneIngresso : g.voce?.[quale];
    eliminaAudio(vecchio);
    const aggiornato: Giocatore = { ...g, voce: { ...g.voce } };
    if (quale === 'canzone') aggiornato.canzoneIngresso = nuovo;
    else aggiornato.voce![quale] = nuovo;
    if (!aggiornato.canzoneIngresso) delete aggiornato.canzoneIngresso;
    if (!aggiornato.voce!.nome) delete aggiornato.voce!.nome;
    if (!aggiornato.voce!.inizia) delete aggiornato.voce!.inizia;
    if (!aggiornato.voce!.nome && !aggiornato.voce!.inizia) delete aggiornato.voce;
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

      <Text style={stili.sezione}>PRESENTATORE</Text>
      {PRESENTATORE.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.esempio, (a) => cambiaEvento(e.evento, a)))}

      <Text style={stili.sezione}>GIOCATORI</Text>
      {giocatori.length === 0 && <Text style={stili.nota}>Crea prima i giocatori.</Text>}
      {giocatori.map((g, i) => (
        <View key={g.id} style={{ gap: spazi.xs }}>
          <Text style={[stili.nomeGiocatore, { color: g.colore ?? coloriGiocatori[i % coloriGiocatori.length] }]}>{g.nome.toUpperCase()}</Text>
          {riga(`c-${g.id}`, 'Canzone di ingresso', g.canzoneIngresso, 'Nessuna', (a) => cambiaGiocatore(g, 'canzone', a))}
          {riga(`n-${g.id}`, 'Voce: nome', g.voce?.nome, `«${g.nome}!»`, (a) => cambiaGiocatore(g, 'nome', a))}
          {riga(`i-${g.id}`, 'Voce: inizia', g.voce?.inizia, `«Inizia ${g.nome}!»`, (a) => cambiaGiocatore(g, 'inizia', a))}
        </View>
      ))}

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
  nomeGiocatore: { fontFamily: caratteri.titolo, fontSize: 26, marginTop: spazi.s },
  sezione: { fontFamily: caratteri.titolo, fontSize: 22, color: colori.primario, marginTop: spazi.l, letterSpacing: 1 },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  rigaTitolo: { fontFamily: caratteri.titolo, fontSize: 24, color: colori.testo },
  rigaFile: { color: colori.testo, fontSize: 14 },
  tasto: { minWidth: 44, height: 44, borderRadius: raggio.bottone, backgroundColor: colori.superficieAlta, alignItems: 'center', justifyContent: 'center' },
  tastoLargo: { paddingHorizontal: spazi.m, backgroundColor: colori.primario },
  tastoTesto: { fontFamily: caratteri.titolo, fontSize: 18, color: colori.testo },
});
