import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AudioLocale, Partita } from '@dartcave/core';
import { statisticheGiocatore, testaATesta, type StatisticheGiocatore } from '@dartcave/stats';
import { colori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';
import { ferma, suona, suonaInFila, type ImpostazioniSuoni } from '@/suoni';

export interface GiocatorePrematch {
  id: string;
  nome: string;
  soprannome?: string;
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

  return (
    <View style={StyleSheet.absoluteFill}>
      {passo.tipo === 'benvenuto' && <Benvenuto giocatori={giocatori} />}
      {passo.tipo === 'giocatore' && <SchedaGiocatore key={passo.i} giocatore={giocatori[passo.i]} numero={passo.i + 1} storico={storico} nota={notaStatistiche} />}
      {passo.tipo === 'precedenti' && <Precedenti a={giocatori[0]} b={giocatori[1]} storico={storico} />}
      {passo.tipo === 'inizia' && <Inizia giocatore={chiInizia} />}
      <SafeAreaView edges={['top', 'bottom']} style={stili.comandi} pointerEvents="box-none">
        <View style={stili.alto}>
          <Pressable accessibilityRole="button" accessibilityLabel="SALTA" onPress={salta} style={({ pressed }) => [stili.salta, pressed && { opacity: 0.6 }]}>
            <Text style={stili.saltaTesto}>SALTA ››</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="AVANTI" onPress={avanti} style={({ pressed }) => [stili.avanti, pressed && { opacity: 0.7 }]}>
          <Text style={stili.avantiTesto}>{ultimo ? 'GAME ON!' : 'AVANTI ›'}</Text>
        </Pressable>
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
  return (
    <View style={[stili.pieno, { backgroundColor: colori.sfondo }]}>
      <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }], alignItems: 'center', gap: spazi.m }}>
        <Text style={stili.sopra}>L'EVENTO PRINCIPALE DELLA</Text>
        <Text style={[stili.titolo, { color: colori.primario }]}>DART CAVE</Text>
        <View style={{ gap: spazi.s, marginTop: spazi.l, alignItems: 'center' }}>
          {giocatori.map((g, i) => (
            <Text key={g.id} style={[stili.vs, { color: g.colore }]}>
              {g.nome.toUpperCase()}
              {i < giocatori.length - 1 ? <Text style={{ color: colori.testoTenue }}>{'  VS'}</Text> : null}
            </Text>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const percentuale = (x?: number) => (x === undefined ? '–' : `${Math.round(x * 100)}%`);

function righeStatistiche(s: StatisticheGiocatore): [string, string][] {
  return [
    ['Partite vinte', `${s.partiteVinte} su ${s.partiteGiocate}`],
    ['Media', s.media.toFixed(1)],
    ['Prime 9', s.mediaPrime9.toFixed(1)],
    ['180', String(s.centottanta)],
    ['% chiusura', percentuale(s.percentualeChiusura)],
    ['Chiusura migliore', s.chiusuraMigliore ? String(s.chiusuraMigliore) : '–'],
    ['Leg migliore', s.legMigliore ? `${s.legMigliore} freccette` : '–'],
  ];
}

function SchedaGiocatore({ giocatore, numero, storico, nota }: { giocatore: GiocatorePrematch; numero: number; storico: Partita[]; nota?: string }) {
  const v = useEntrata();
  const testo = testoSu(giocatore.colore);
  const s = statisticheGiocatore(storico, giocatore.id);
  const nome = giocatore.nome.toUpperCase();
  return (
    <View style={[stili.pieno, { backgroundColor: giocatore.colore, justifyContent: 'flex-start', paddingTop: 110 }]}>
      <Text style={[stili.sopra, { color: testo, opacity: 0.8 }]}>{numero === 1 ? 'IL PRIMO SFIDANTE' : 'LO SFIDANTE'}</Text>
      <Animated.Text
        numberOfLines={1}
        style={[
          stili.nome,
          { color: testo, fontSize: Math.min(88, Math.floor(340 / (nome.length * 0.5))) },
          { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-400, 0] }) }] },
        ]}
      >
        {nome}
      </Animated.Text>
      {giocatore.soprannome && <Soprannome testo={giocatore.soprannome} colore={testo} />}
      {giocatore.canzone && (
        <Text style={[stili.canzone, { color: testo }]} numberOfLines={1}>
          ♪ {giocatore.canzone.nome.replace(/\.[^.]+$/, '')}
        </Text>
      )}
      {nota && s.partiteGiocate > 0 && <Text style={[stili.sopra, { color: testo, opacity: 0.8, marginTop: spazi.m }]}>{nota}</Text>}
      <View style={stili.righe}>
        {s.partiteGiocate === 0 ? (
          <RigaStatistica etichetta={nota ? 'Prima sfida online tra voi!' : 'Prima partita nella Dart Cave!'} valore="" colore={testo} ritardo={600} />
        ) : (
          righeStatistiche(s).map(([etichetta, valore], i) => <RigaStatistica key={etichetta} etichetta={etichetta} valore={valore} colore={testo} ritardo={600 + i * 380} />)
        )}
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
      “{testo.toUpperCase()}”
    </Animated.Text>
  );
}

/** Una statistica che entra da destra, una dopo l'altra. */
function RigaStatistica({ etichetta, valore, colore, ritardo }: { etichetta: string; valore: string; colore: string; ritardo: number }) {
  const v = useEntrata(ritardo);
  return (
    <Animated.View style={[stili.riga, { borderBottomColor: colore + '33', opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [200, 0] }) }] }]}>
      <Text style={[stili.rigaEtichetta, { color: colore }]}>{etichetta}</Text>
      <Text style={[stili.rigaValore, { color: colore }]}>{valore}</Text>
    </Animated.View>
  );
}

function Precedenti({ a, b, storico }: { a: GiocatorePrematch; b: GiocatorePrematch; storico: Partita[] }) {
  const v = useEntrata();
  const t = testaATesta(storico, a.id, b.id);
  return (
    <View style={[stili.pieno, { backgroundColor: colori.sfondo }]}>
      <Text style={stili.sopra}>TESTA A TESTA</Text>
      <Animated.View style={[stili.duello, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}>
        <Text style={[stili.duelloNome, { color: a.colore }]} numberOfLines={1}>
          {a.nome.toUpperCase()}
        </Text>
        <Text style={stili.punteggio}>
          <Text style={{ color: a.colore }}>{t.vinteA}</Text>
          <Text style={{ color: colori.testoTenue }}> – </Text>
          <Text style={{ color: b.colore }}>{t.vinteB}</Text>
        </Text>
        <Text style={[stili.duelloNome, { color: b.colore }]} numberOfLines={1}>
          {b.nome.toUpperCase()}
        </Text>
      </Animated.View>
      {t.partite === 0 ? (
        <Text style={stili.sopra}>PRIMA SFIDA TRA VOI!</Text>
      ) : (
        <>
          <View style={stili.righeDuello}>
            <Confronto etichetta="Media negli scontri" a={t.mediaA.toFixed(1)} b={t.mediaB.toFixed(1)} ca={a.colore} cb={b.colore} ritardo={500} />
          </View>
          <Text style={[stili.sopra, { marginTop: spazi.l }]}>ULTIME SFIDE</Text>
          <View style={stili.pallini}>
            {t.ultime.map((id, i) => (
              <Pallino key={i} colore={id === a.id ? a.colore : b.colore} ritardo={900 + i * 200} />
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
      <Text style={[stili.confrontoNumero, { color: ca }]}>{a}</Text>
      <Text style={stili.confrontoEtichetta}>{etichetta}</Text>
      <Text style={[stili.confrontoNumero, { color: cb, textAlign: 'right' }]}>{b}</Text>
    </Animated.View>
  );
}

function Pallino({ colore, ritardo }: { colore: string; ritardo: number }) {
  const v = useEntrata(ritardo);
  return <Animated.View style={[stili.pallino, { backgroundColor: colore, transform: [{ scale: v }] }]} />;
}

function Inizia({ giocatore }: { giocatore: GiocatorePrematch }) {
  const v = useEntrata();
  const testo = testoSu(giocatore.colore);
  const nome = giocatore.nome.toUpperCase();
  return (
    <View style={[stili.pieno, { backgroundColor: giocatore.colore }]}>
      <Text style={[stili.sopra, { color: testo, opacity: 0.8 }]}>INIZIA</Text>
      <Animated.Text numberOfLines={1} style={[stili.nome, { color: testo, fontSize: Math.min(96, Math.floor(340 / (nome.length * 0.5))) }, { transform: [{ scale: v }] }]}>
        {nome}
      </Animated.Text>
      {giocatore.soprannome && <Soprannome testo={giocatore.soprannome} colore={testo} />}
      <Text style={[stili.titolo, { color: testo, fontSize: 56, marginTop: spazi.l }]}>GAME ON!</Text>
    </View>
  );
}

const stili = StyleSheet.create({
  pieno: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: spazi.l, gap: spazi.s },
  comandi: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between', padding: spazi.l },
  alto: { flexDirection: 'row', justifyContent: 'flex-end' },
  salta: { backgroundColor: '#00000066', borderRadius: raggio.bottone, paddingHorizontal: spazi.l, paddingVertical: spazi.s },
  saltaTesto: { fontFamily: caratteri.titolo, fontSize: 22, color: '#FFFFFF' },
  avanti: { backgroundColor: '#FFFFFF', borderRadius: raggio.bottone, height: 64, alignItems: 'center', justifyContent: 'center' },
  avantiTesto: { fontFamily: caratteri.titolo, fontSize: 30, color: colori.testoSuChiaro },
  sopra: { fontFamily: caratteri.medio, fontSize: 20, letterSpacing: 3, color: colori.testoTenue },
  titolo: { fontFamily: caratteri.titolo, fontSize: 76 },
  vs: { fontFamily: caratteri.titolo, fontSize: 40 },
  nome: { fontFamily: caratteri.titolo, width: '100%', textAlign: 'center' },
  soprannome: { fontFamily: caratteri.titolo, fontSize: 30, textAlign: 'center' },
  canzone: { fontFamily: caratteri.medio, fontSize: 20, opacity: 0.85 },
  righe: { alignSelf: 'stretch', marginTop: spazi.l },
  riga: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 10, borderBottomWidth: 1 },
  rigaEtichetta: { fontSize: 18, fontWeight: '600' },
  rigaValore: { fontFamily: caratteri.numero, fontSize: 30 },
  duello: { alignItems: 'center', gap: spazi.s, marginVertical: spazi.l },
  duelloNome: { fontFamily: caratteri.titolo, fontSize: 40 },
  punteggio: { fontFamily: caratteri.titolo, fontSize: 110 },
  righeDuello: { alignSelf: 'stretch', gap: spazi.s },
  confronto: { flexDirection: 'row', alignItems: 'center', backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  confrontoNumero: { fontFamily: caratteri.numero, fontSize: 30, width: 80 },
  confrontoEtichetta: { flex: 1, textAlign: 'center', color: colori.testoTenue, fontWeight: '600' },
  pallini: { flexDirection: 'row', gap: spazi.m, marginTop: spazi.s },
  pallino: { width: 28, height: 28, borderRadius: 14 },
});
