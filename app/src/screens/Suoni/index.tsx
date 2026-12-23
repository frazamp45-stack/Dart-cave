import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import type { AudioLocale, Giocatore, Partita } from '@dartcave/core';
import { elencoGiocatori, elencoPartite, salvaGiocatore } from '@/storage';
import {
  caricaImpostazioniSuoni,
  caricaInBlocco,
  eliminaAudio,
  ferma,
  salvaImpostazioniSuoni,
  scegliAudio,
  suona,
  voceDi,
  type EventoSuono,
  type ImpostazioniSuoni,
} from '@/suoni';
import { chiaveNome } from '@/suoni/abbina';
import { colori, caratteri, coloriGiocatori, raggio, spazi, testoSu } from '@/ui/tema';
import { Prematch } from '../Gioco/Prematch';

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
  const [esito, setEsito] = useState<string>();
  const [storico, setStorico] = useState<Partita[]>([]);
  /** Chi entra nel prematch di prova (chiavi dei nomi), nell'ordine dei tocchi. */
  const [sfidanti, setSfidanti] = useState<string[]>([]);
  const [prematch, setPrematch] = useState(false);

  useEffect(() => {
    void caricaImpostazioniSuoni().then(setSuoni);
    void elencoGiocatori().then(setGiocatori).catch(() => {});
    void elencoPartite().then(setStorico).catch(() => {});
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

  const caricaTutti = async () => {
    try {
      const r = await caricaInBlocco(suoni);
      if (!r) return;
      setSuoni(r.suoni);
      setEsito(
        `${r.caricati} audio al loro posto.` + (r.ignorati.length ? ` Non riconosciuti: ${r.ignorati.join(', ')}.` : ''),
      );
    } catch (e) {
      avvisa(e);
    }
  };

  // I nomi con una voce: dai profili e dagli audio caricati in blocco.
  const nomi = [
    ...giocatori.map((g) => ({ chiave: chiaveNome(g.nome), nome: g.nome, profilo: g as Giocatore | undefined })),
    ...Object.entries(suoni.voci ?? {}).filter(([, v]) => v.nome || v.inizia).map(([c]) => ({ chiave: c, nome: c.replace(/(^|-)(.)/g, (_, t, l) => (t ? ' ' : '') + l.toUpperCase()), profilo: undefined })),
  ].filter((x, i, tutti) => tutti.findIndex((y) => y.chiave === x.chiave) === i);
  const coloreNome = (c: string) => {
    const i = nomi.findIndex((x) => x.chiave === c);
    return nomi[i].profilo?.colore ?? coloriGiocatori[i % coloriGiocatori.length];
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

  if (prematch) {
    const inGara = sfidanti.map((c) => {
      const { nome, profilo } = nomi.find((x) => x.chiave === c)!;
      const voce = voceDi(suoni, nome, profilo?.voce);
      return { id: profilo?.id ?? c, nome, soprannome: profilo?.soprannome, colore: coloreNome(c), canzone: profilo?.canzoneIngresso, voceNome: voce.nome, voceInizia: voce.inizia };
    });
    return (
      <View style={stili.schermo}>
        <Stack.Screen options={{ headerShown: false }} />
        <Prematch giocatori={inGara} iniziaId={inGara[0].id} storico={storico} suoni={suoni} onFine={() => setPrematch(false)} />
      </View>
    );
  }

  return (
    <ScrollView style={stili.schermo} contentContainerStyle={stili.contenuto}>
      <Stack.Screen options={{ title: 'SUONI', headerShown: true }} />
      <Text style={stili.nota}>I file audio si scelgono dal telefono e restano solo su questo telefono.</Text>

      <Bottone testo="CARICA TUTTI GLI AUDIO" onPress={() => void caricaTutti()} />
      <Text style={stili.nota}>{esito ?? 'Seleziona insieme tutti i file del presentatore: vanno al loro posto da soli.'}</Text>

      {nomi.length > 1 && (
        <>
          <Text style={stili.sezione}>PROVA IL PREMATCH</Text>
          <Text style={stili.nota}>Scegli almeno due sfidanti. Il primo che tocchi inizia.</Text>
          <View style={stili.nomi}>
            {nomi.map(({ chiave, nome }) => {
              const scelto = sfidanti.includes(chiave);
              const c = coloreNome(chiave);
              return (
                <Pressable
                  key={chiave}
                  accessibilityRole="button"
                  accessibilityLabel={`Sfidante ${nome}`}
                  accessibilityState={{ selected: scelto }}
                  onPress={() => setSfidanti((l) => (scelto ? l.filter((x) => x !== chiave) : [...l, chiave]))}
                  style={[stili.nome, { borderColor: c }, scelto && { backgroundColor: c }]}
                >
                  <Text style={[stili.tastoTesto, scelto && { color: testoSu(c) }]}>{nome.toUpperCase()}</Text>
                </Pressable>
              );
            })}
          </View>
          <Bottone testo="PARTI" spento={sfidanti.length < 2} onPress={() => { ferma(); setInProva(null); setPrematch(true); }} />
        </>
      )}

      <Text style={stili.sezione}>PRESENTATORE</Text>
      {PRESENTATORE.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.esempio, (a) => cambiaEvento(e.evento, a)))}

      <Text style={stili.sezione}>GIOCATORI</Text>
      {giocatori.length === 0 && <Text style={stili.nota}>Crea prima i giocatori.</Text>}
      {giocatori.map((g, i) => (
        <View key={g.id} style={{ gap: spazi.xs }}>
          <Text style={[stili.nomeGiocatore, { color: g.colore ?? coloriGiocatori[i % coloriGiocatori.length] }]}>{g.nome.toUpperCase()}</Text>
          {riga(`c-${g.id}`, 'Canzone di ingresso', g.canzoneIngresso, 'Nessuna', (a) => cambiaGiocatore(g, 'canzone', a))}
          {riga(`n-${g.id}`, 'Voce: nome', g.voce?.nome, suoni.voci?.[chiaveNome(g.nome)]?.nome ? '♪ dal caricamento' : `«${g.nome}!»`, (a) => cambiaGiocatore(g, 'nome', a))}
          {riga(`i-${g.id}`, 'Voce: inizia', g.voce?.inizia, suoni.voci?.[chiaveNome(g.nome)]?.inizia ? '♪ dal caricamento' : `«Inizia ${g.nome}!»`, (a) => cambiaGiocatore(g, 'inizia', a))}
        </View>
      ))}

      <Text style={stili.sezione}>FESTE</Text>
      {EVENTI.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.predefinito, (a) => cambiaEvento(e.evento, a)))}
    </ScrollView>
  );
}

function Bottone({ testo, onPress, spento }: { testo: string; onPress: () => void; spento?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={testo} disabled={spento} onPress={onPress} style={({ pressed }) => [stili.bottone, spento && { opacity: 0.35 }, pressed && { opacity: 0.7 }]}>
      <Text style={stili.bottoneTesto}>{testo}</Text>
    </Pressable>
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
  nomi: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  nome: { height: 48, justifyContent: 'center', paddingHorizontal: spazi.l, borderWidth: 2, borderRadius: raggio.bottone },
  bottone: { height: 60, borderRadius: raggio.bottone, backgroundColor: colori.primario, alignItems: 'center', justifyContent: 'center' },
  bottoneTesto: { fontFamily: caratteri.titolo, fontSize: 26, color: testoSu(colori.primario) },
  tasto: { minWidth: 44, height: 44, borderRadius: raggio.bottone, backgroundColor: colori.superficieAlta, alignItems: 'center', justifyContent: 'center' },
  tastoLargo: { paddingHorizontal: spazi.m, backgroundColor: colori.primario },
  tastoTesto: { fontFamily: caratteri.titolo, fontSize: 18, color: colori.testo },
});
