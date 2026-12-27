import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AudioLocale, Partita } from '@dartcave/core';
import { statisticheGiocatore, testaATesta, type StatisticheGiocatore } from '@dartcave/stats';
import { Bottone } from '@/ui/Bottone';
import { decimali, percentuale } from '@/ui/numeri';
import { Maglia, vestito } from '@/ui/Maglia';
import type { DatiMaglia } from '@/ui/maglie';
import type { Sponsor } from '@/sponsor';
import { Cartellone } from '@/ui/Sponsor';
import { Testo } from '@/ui/Testo';
import { colori, contorno, raggio, spazi, suScuro, tipografia } from '@/ui/tema';
import { ferma, suona, suonaInFila, type ImpostazioniSuoni } from '@/suoni';

export interface GiocatorePrematch {
  id: string;
  nome: string;
  soprannome?: string;
  maglia?: DatiMaglia;
  sponsor?: Sponsor;
  colore: string;
  canzone?: AudioLocale;
  voceNome?: AudioLocale;
  voceInizia?: AudioLocale;
}

interface Props {
  giocatori: GiocatorePrematch[];
  /** Chi tira per primo nel primo leg. */
  iniziaId: string;
  /** Le partite salvate, per statistiche e precedenti. */
  storico: Partita[];
  /** I pezzi comuni del presentatore (benvenuto, primo sfidante, ...). */
  suoni: ImpostazioniSuoni;
  onFine: () => void;
  /** Da dove vengono le statistiche dei giocatori, se non sono tutte le partite. */
  notaStatistiche?: string;
}

/** La canzone di ingresso suona al massimo così a lungo. */
const MASSIMO_INGRESSO_MS = 20000;
/** Ogni schermata resta almeno così, anche senza audio, per leggere i numeri. */
const MINIMO_MS = { benvenuto: 2500, giocatore: 4500, precedenti: 5000, inizia: 2500 };

type Passo = { tipo: 'benvenuto' } | { tipo: 'giocatore'; i: number } | { tipo: 'precedenti' } | { tipo: 'inizia' };

/**
 * Prematch: benvenuto, poi ogni giocatore («Il primo sfidante...» + nome +
 * canzone, mentre scorrono le sue statistiche), i precedenti tra i due e
 * infine «Inizia ...! Game on!». AVANTI e SALTA sempre disponibili.
 */
export function Prematch({ giocatori, iniziaId, storico, suoni, onFine, notaStatistiche }: Props) {
  const passi: Passo[] = [
    { tipo: 'benvenuto' },
    ...giocatori.map((_, i) => ({ tipo: 'giocatore' as const, i })),
    ...(giocatori.length === 2 ? [{ tipo: 'precedenti' as const }] : []),
    { tipo: 'inizia' },
  ];
  const [n, setN] = useState(0);
  const fine = useRef(onFine);
  fine.current = onFine;
  const passo = passi[n];
  const chiInizia = giocatori.find((g) => g.id === iniziaId) ?? giocatori[0];

  const avanti = () => setN((x) => x + 1);
  const salta = () => {
    ferma();
    fine.current();
  };

  useEffect(() => {
    if (!passo) {
      ferma();
      fine.current();
      return;
    }
    // Si va avanti da soli quando l'audio è finito E il tempo minimo è passato.
    let audioFinito = false;
    let tempoFinito = false;
    let fatto = false;
    const prova = () => {
      if (audioFinito && tempoFinito && !fatto) {
        fatto = true;
        avanti();
      }
    };
    const t = setTimeout(() => {
      tempoFinito = true;
      prova();
    }, MINIMO_MS[passo.tipo]);
    const finitoAudio = () => {
      audioFinito = true;
      prova();
    };

    if (passo.tipo === 'benvenuto') suonaInFila([suoni.presentazione], { allaFine: finitoAudio });
    else if (passo.tipo === 'precedenti') suonaInFila([suoni.precedenti], { allaFine: finitoAudio });
    else if (passo.tipo === 'inizia') suonaInFila([chiInizia.voceInizia, suoni.gameOn], { allaFine: finitoAudio });
    else {
      const g = giocatori[passo.i];
      const annuncio = passo.i === 0 ? suoni.primoSfidante : passo.i === 1 ? suoni.avversario : (suoni.ancora ?? suoni.avversario);
      // Prima la voce, poi la canzone di ingresso mentre scorrono le statistiche.
      suonaInFila([annuncio, g.voceNome], {
        allaFine: () => (g.canzone ? suona(g.canzone, { massimoMs: MASSIMO_INGRESSO_MS, allaFine: finitoAudio }) : finitoAudio()),
      });
    }
    return () => {
      fatto = true;
      clearTimeout(t);
      ferma();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  if (!passo) return null;
  const ultimo = n === passi.length - 1;
  // Sulle schermate colorate i tasti sono scuri, sulle altre quelli di sempre.
  const colorata = passo.tipo === 'giocatore' || passo.tipo === 'inizia';

  return (
    <View style={StyleSheet.absoluteFill}>
      {passo.tipo === 'benvenuto' && <Benvenuto giocatori={giocatori} />}
      {passo.tipo === 'giocatore' && <SchedaGiocatore key={passo.i} giocatore={giocatori[passo.i]} numero={passo.i + 1} storico={storico} nota={notaStatistiche} />}
      {passo.tipo === 'precedenti' && <Precedenti a={giocatori[0]} b={giocatori[1]} storico={storico} />}
      {passo.tipo === 'inizia' && <Inizia giocatore={chiInizia} />}
      <SafeAreaView edges={['top', 'bottom']} style={stili.comandi} pointerEvents="box-none">
        <View style={stili.alto}>
          <Bottone testo="Salta" icona="chevrons-right" variante={colorata ? 'velato' : 'neutro'} accessibilityLabel="SALTA" onPress={salta} />
        </View>
        <Bottone testo={ultimo ? 'Game on!' : 'Avanti'} variante={colorata ? 'pieno' : 'primario'} accessibilityLabel="AVANTI" onPress={avanti} />
      </SafeAreaView>
    </View>
  );
}

/** Entrata con rimbalzo, usata da tutte le schermate. */
function useEntrata(ritardo = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 450, delay: ritardo, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [v, ritardo]);
  return v;
}

function Benvenuto({ giocatori }: { giocatori: GiocatorePrematch[] }) {
  const v = useEntrata();
  const { width } = useWindowDimensions();
  const lato = giocatori.length < 3 ? Math.min(170, (width - spazi.m * 3) / 2) : 96;
  return (
    <View style={[stili.pieno, { backgroundColor: colori.sfondo }]}>
      <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }], alignItems: 'center', gap: spazi.m }}>
        <Testo variante="sottotitolo" colore="testoTenue">L'evento principale della</Testo>
        <Testo variante="punteggio" colore="primarioVivo">Dart Cave</Testo>
        <View style={stili.squadre}>
          {giocatori.map((g) => (
            <View key={g.id} style={[stili.squadra, { width: giocatori.length === 4 ? 150 : Math.max(lato, 104) }]}>
              <Maglia colore={g.colore} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} lato={lato} />
              <Testo variante={giocatori.length < 3 ? 'titolo' : 'sottotitolo'} accessibilityRole="none" style={{ color: suScuro(g.colore) }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
              {!!g.soprannome && <Testo variante="nota" colore="testoTenue" numberOfLines={1}>{g.soprannome}</Testo>}
            </View>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

function righeStatistiche(s: StatisticheGiocatore): [string, string][] {
  return [
    ['Partite vinte', `${s.partiteVinte} su ${s.partiteGiocate}`],
    ['Media', decimali(s.media)],
    ['Prime 9', decimali(s.mediaPrime9)],
    ['180', String(s.centottanta)],
    ['% chiusura', percentuale(s.percentualeChiusura)],
    ['Chiusura migliore', s.chiusuraMigliore ? String(s.chiusuraMigliore) : '–'],
    ['Leg migliore', s.legMigliore ? `${s.legMigliore} freccette` : '–'],
  ];
}

function SchedaGiocatore({ giocatore, numero, storico, nota }: { giocatore: GiocatorePrematch; numero: number; storico: Partita[]; nota?: string }) {
  const v = useEntrata();
  const { testo, disegno } = vestito(giocatore);
  const s = statisticheGiocatore(storico, giocatore.id);
  const nome = giocatore.nome;
  // Quanto resta tra le statistiche e il tasto Avanti: gli sponsor non coprono mai i numeri.
  const [resto, misura] = useState(0);
  return (
    <View style={[stili.pieno, { backgroundColor: giocatore.colore, justifyContent: 'flex-start', paddingTop: 110, paddingBottom: 110 }]}>
      {disegno}
      <Testo variante="sottotitolo" style={{ color: testo }}>{numero === 1 ? 'Il primo sfidante' : 'Lo sfidante'}</Testo>
      <Animated.Text
        numberOfLines={1}
        style={[
          stili.nome,
          { color: testo, fontSize: Math.min(78, Math.floor(340 / (nome.length * 0.5))) },
          { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-400, 0] }) }] },
        ]}
      >
        {nome}
      </Animated.Text>
      {giocatore.soprannome && <Soprannome testo={giocatore.soprannome} colore={testo} />}
      {giocatore.canzone && (
        <Testo variante="nota" style={{ color: testo }} numberOfLines={1}>♪ {giocatore.canzone.nome.replace(/\.[^.]+$/, '')}</Testo>
      )}
      {nota && s.partiteGiocate > 0 && <Testo variante="etichetta" style={{ color: testo, marginTop: spazi.m }}>{nota}</Testo>}
      <View style={stili.righe}>
        {s.partiteGiocate === 0 ? (
          <RigaStatistica etichetta={nota ? 'Prima sfida online tra voi!' : 'Prima partita nella Dart Cave!'} valore="" colore={testo} ritardo={600} />
        ) : (
          righeStatistiche(s).map(([etichetta, valore], i) => <RigaStatistica key={etichetta} etichetta={etichetta} valore={valore} colore={testo} ritardo={600 + i * 380} />)
        )}
      </View>
      <View style={stili.resto} onLayout={(e) => misura(e.nativeEvent.layout.height)}>
        {giocatore.sponsor && resto >= 34 && <Cartellone sponsor={giocatore.sponsor} basso={resto < 104} />}
      </View>
    </View>
  );
}

/** Il soprannome tra virgolette, che arriva subito dopo il nome. */
function Soprannome({ testo, colore }: { testo: string; colore: string }) {
  const v = useEntrata(350);
  return (
    <Animated.Text
      numberOfLines={1}
      style={[stili.soprannome, { color: colore, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }) }] }]}
    >
      “{testo}”
    </Animated.Text>
  );
}

/** Una statistica che entra da destra, una dopo l'altra. */
function RigaStatistica({ etichetta, valore, colore, ritardo }: { etichetta: string; valore: string; colore: string; ritardo: number }) {
  const v = useEntrata(ritardo);
  return (
    <Animated.View style={[stili.riga, { borderBottomColor: colore + '33', opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [200, 0] }) }] }]}>
      <Testo style={{ color: colore }}>{etichetta}</Testo>
      <Testo variante="titolo" accessibilityRole="none" style={{ color: colore }}>{valore}</Testo>
    </Animated.View>
  );
}

function Precedenti({ a, b, storico }: { a: GiocatorePrematch; b: GiocatorePrematch; storico: Partita[] }) {
  const v = useEntrata();
  const t = testaATesta(storico, a.id, b.id);
  const [ca, cb] = [suScuro(a.colore), suScuro(b.colore)];
  return (
    <View style={[stili.pieno, { backgroundColor: colori.sfondo }]}>
      <Testo variante="sottotitolo" colore="testoTenue">Testa a testa</Testo>
      <Animated.View style={[stili.duello, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}>
        <View style={stili.squadre}>
          {[a, b].map((g) => (
            <View key={g.id} style={[stili.squadra, { width: 156 }]}>
              <Maglia colore={g.colore} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} lato={120} />
              <Testo variante="titolo" accessibilityRole="none" style={{ color: suScuro(g.colore) }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
              {!!g.soprannome && <Testo variante="nota" colore="testoTenue" numberOfLines={1}>{g.soprannome}</Testo>}
            </View>
          ))}
        </View>
        <Testo variante="punteggio">
          <Testo variante="punteggio" style={{ color: ca }}>{t.vinteA}</Testo>
          <Testo variante="punteggio" colore="testoTenue"> – </Testo>
          <Testo variante="punteggio" style={{ color: cb }}>{t.vinteB}</Testo>
        </Testo>
      </Animated.View>
      {t.partite === 0 ? (
        <Testo variante="sottotitolo">Prima sfida tra voi!</Testo>
      ) : (
        <>
          <View style={stili.righeDuello}>
            <Confronto etichetta="Media negli scontri" a={decimali(t.mediaA)} b={decimali(t.mediaB)} ca={ca} cb={cb} ritardo={500} />
          </View>
          <Testo variante="etichetta" colore="testoTenue" style={{ marginTop: spazi.l }}>Ultime sfide</Testo>
          <View style={stili.pallini}>
            {t.ultime.map((id, i) => (
              <Pallino key={i} colore={id === a.id ? ca : cb} ritardo={900 + i * 200} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function Confronto({ etichetta, a, b, ca, cb, ritardo }: { etichetta: string; a: string; b: string; ca: string; cb: string; ritardo: number }) {
  const v = useEntrata(ritardo);
  return (
    <Animated.View style={[stili.confronto, { opacity: v }]}>
      <Testo variante="titolo" accessibilityRole="none" style={[stili.confrontoNumero, { color: ca }]}>{a}</Testo>
      <Testo variante="nota" colore="testoTenue" style={stili.confrontoEtichetta}>{etichetta}</Testo>
      <Testo variante="titolo" accessibilityRole="none" style={[stili.confrontoNumero, { color: cb, textAlign: 'right' }]}>{b}</Testo>
    </Animated.View>
  );
}

function Pallino({ colore, ritardo }: { colore: string; ritardo: number }) {
  const v = useEntrata(ritardo);
  return <Animated.View style={[stili.pallino, contorno(colore), { backgroundColor: colore, transform: [{ scale: v }] }]} />;
}

function Inizia({ giocatore }: { giocatore: GiocatorePrematch }) {
  const { height } = useWindowDimensions();
  const v = useEntrata();
  const { testo, disegno } = vestito(giocatore);
  const nome = giocatore.nome;
  return (
    <View style={[stili.pieno, { backgroundColor: giocatore.colore }]}>
      {disegno}
      <Testo variante="sottotitolo" style={{ color: testo }}>Inizia</Testo>
      <Animated.Text numberOfLines={1} style={[stili.nome, { color: testo, fontSize: Math.min(78, Math.floor(340 / (nome.length * 0.5))) }, { transform: [{ scale: v }] }]}>
        {nome}
      </Animated.Text>
      {giocatore.soprannome && <Soprannome testo={giocatore.soprannome} colore={testo} />}
      <Testo variante="enorme" style={{ color: testo, marginTop: spazi.l }}>Game on!</Testo>
      {giocatore.sponsor && <View style={stili.sponsor}><Cartellone sponsor={giocatore.sponsor} basso={height < 700} /></View>}
    </View>
  );
}

const stili = StyleSheet.create({
  pieno: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: spazi.m, gap: spazi.s },
  comandi: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between', padding: spazi.m },
  alto: { flexDirection: 'row', justifyContent: 'flex-end' },
  nome: { ...tipografia.punteggio, width: '100%', textAlign: 'center', flexShrink: 0 },
  soprannome: { ...tipografia.titolo, flexShrink: 0, textAlign: 'center' },
  sponsor: { position: 'absolute', bottom: 100 },
  squadre: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spazi.m },
  squadra: { alignItems: 'center' },
  resto: { flexGrow: 1, flexBasis: 0, justifyContent: 'flex-end' },
  righe: { alignSelf: 'stretch', marginTop: spazi.s },
  riga: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3, borderBottomWidth: 1 },
  duello: { alignItems: 'center', gap: spazi.s, marginVertical: spazi.l },
  righeDuello: { alignSelf: 'stretch', gap: spazi.s },
  confronto: { flexDirection: 'row', alignItems: 'center', backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  confrontoNumero: { width: 80 },
  confrontoEtichetta: { flex: 1, textAlign: 'center' },
  pallini: { flexDirection: 'row', gap: spazi.m, marginTop: spazi.s },
  pallino: { width: 28, height: 28, borderRadius: 14 },
});
