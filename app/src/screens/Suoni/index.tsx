import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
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
  TASTO_MS,
  voceDi,
  type EventoSuono,
  type ImpostazioniSuoni,
} from '@/suoni';
import { chiaveNome } from '@/suoni/abbina';
import { Bottone, BottoneIcona } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Pallino, SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { sponsorValidi } from '@/sponsor';
import { magliaValida } from '@/ui/maglie';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, spazi } from '@/ui/tema';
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
 * Suoni: la freccetta sui tasti, la presentazione del prematch, i suoni delle feste e la canzone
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
    suona(audio, { massimoMs: chiave === 'tasto' ? TASTO_MS : PROVA_MS, allaFine: () => setInProva((c) => (c === chiave ? null : c)) });
  };

  const riga = (chiave: string, titolo: string, audio: AudioLocale | undefined, vuoto: string, onCambia: (a: AudioLocale | undefined) => Promise<void>) => (
    <Card key={chiave}>
      <View style={stili.riga}>
        <View style={{ flex: 1 }}>
          <Testo variante="sottotitolo" numberOfLines={1}>{titolo}</Testo>
          <Testo variante="nota" colore={audio ? 'testo' : 'testoTenue'} numberOfLines={audio ? 1 : 2}>{audio ? `♪ ${audio.nome}` : vuoto}</Testo>
        </View>
        {audio && <BottoneIcona icona={inProva === chiave ? 'square' : 'play'} etichetta={`Prova ${titolo}`} onPress={() => prova(chiave, audio)} />}
        {audio && <BottoneIcona icona="x" etichetta={`Togli ${titolo}`} variante="pericolo" onPress={() => void onCambia(undefined)} />}
        <BottoneIcona icona={audio ? 'repeat' : 'folder-plus'} etichetta={`Scegli ${titolo}`} onPress={async () => {
          try {
            const a = await scegliAudio();
            if (a) await onCambia(a);
          } catch (e) {
            avvisa(e);
          }
        }} />
      </View>
    </Card>
  );

  if (prematch) {
    const inGara = sfidanti.map((c) => {
      const { nome, profilo } = nomi.find((x) => x.chiave === c)!;
      const voce = voceDi(suoni, nome, profilo?.voce);
      return { id: profilo?.id ?? c, nome, soprannome: profilo?.soprannome, colore: coloreNome(c), maglia: magliaValida(profilo?.maglia), sponsor: sponsorValidi(profilo?.sponsor), canzone: profilo?.canzoneIngresso, voceNome: voce.nome, voceInizia: voce.inizia };
    });
    return (
      <View style={stili.schermo}>
        <Intestazione titolo="Suoni" mostra={false} />
        <Prematch giocatori={inGara} iniziaId={inGara[0].id} storico={storico} suoni={suoni} onFine={() => setPrematch(false)} />
      </View>
    );
  }

  return (
    <Schermata>
      <Gruppo>
        <Bottone testo="Carica tutti gli audio" icona="upload" onPress={() => void caricaTutti()} />
        <Testo variante="nota" colore="testoTenue">
          {esito ?? 'Seleziona insieme tutti i file del presentatore: vanno al loro posto da soli e restano solo su questo telefono.'}
        </Testo>
      </Gruppo>

      {nomi.length > 1 && (
        <Gruppo titolo="Prova il prematch">
          {nomi.map(({ chiave, nome, profilo }) => {
            const scelto = sfidanti.includes(chiave);
            return (
              <SceltaGiocatore key={chiave} nome={nome} soprannome={profilo?.soprannome} colore={coloreNome(chiave)} maglia={profilo?.maglia} posto={sfidanti.indexOf(chiave) + 1}
                accessibilityRole="checkbox" accessibilityLabel={`Sfidante ${nome}`} accessibilityState={{ checked: scelto }}
                onPress={() => setSfidanti((l) => (scelto ? l.filter((x) => x !== chiave) : [...l, chiave]))} />
            );
          })}
          <Testo variante="nota" colore="testoTenue">Scegli almeno due sfidanti. Il primo che tocchi inizia.</Testo>
          <Bottone testo="Parti" icona="play" variante="neutro" disabled={sfidanti.length < 2} onPress={() => { ferma(); setInProva(null); setPrematch(true); }} />
        </Gruppo>
      )}

      <Gruppo titolo="In partita">
        {riga('tasto', 'Freccetta sui tasti', suoni.tasto, 'Nessun suono. Si sente a ogni numero che tocchi', (a) => cambiaEvento('tasto', a))}
      </Gruppo>

      <Gruppo titolo="Presentatore">
        {PRESENTATORE.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.esempio, (a) => cambiaEvento(e.evento, a)))}
      </Gruppo>

      {giocatori.length === 0 && <Gruppo titolo="Giocatori"><Testo>Crea prima i giocatori.</Testo></Gruppo>}
      {giocatori.map((g) => (
        <Gruppo key={g.id} titolo={g.nome} azione={<Pallino colore={coloreNome(chiaveNome(g.nome))} />}>
          {riga(`c-${g.id}`, 'Canzone di ingresso', g.canzoneIngresso, 'Nessuna', (a) => cambiaGiocatore(g, 'canzone', a))}
          {riga(`n-${g.id}`, 'Voce: nome', g.voce?.nome, suoni.voci?.[chiaveNome(g.nome)]?.nome ? '♪ dal caricamento' : `«${g.nome}!»`, (a) => cambiaGiocatore(g, 'nome', a))}
          {riga(`i-${g.id}`, 'Voce: inizia', g.voce?.inizia, suoni.voci?.[chiaveNome(g.nome)]?.inizia ? '♪ dal caricamento' : `«Inizia ${g.nome}!»`, (a) => cambiaGiocatore(g, 'inizia', a))}
        </Gruppo>
      ))}

      <Gruppo titolo="Feste">
        {EVENTI.map((e) => riga(e.evento, e.nome, suoni[e.evento], e.predefinito, (a) => cambiaEvento(e.evento, a)))}
      </Gruppo>
    </Schermata>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
});
