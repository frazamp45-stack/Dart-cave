import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { AudioLocale } from '@dartcave/core';
import { colori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';
import { ferma, suona } from '@/suoni';

export interface GiocatorePrematch {
  id: string;
  nome: string;
  colore: string;
  canzone?: AudioLocale;
}

interface Props {
  giocatori: GiocatorePrematch[];
  /** La presentazione registrata (es. l'audio di Fra), se c'è. */
  presentazione?: AudioLocale;
  onFine: () => void;
}

/** Quanto resta sul palco ogni giocatore se il brano non finisce prima. */
const MASSIMO_INGRESSO_MS = 20000;
const MASSIMO_PRESENTAZIONE_MS = 45000;
/** Senza canzone, il nome resta qualche secondo. */
const SENZA_AUDIO_MS = 2500;

/**
 * Prematch: prima la presentazione, poi ogni giocatore entra con la sua
 * canzone. Si può passare al prossimo (AVANTI) o saltare tutto (SALTA)
 * in qualsiasi momento.
 */
export function Prematch({ giocatori, presentazione, onFine }: Props) {
  // passo -1 = presentazione, 0..n-1 = giocatori
  const [passo, setPasso] = useState(presentazione ? -1 : 0);
  const fine = useRef(onFine);
  fine.current = onFine;

  const avanti = () => setPasso((p) => p + 1);
  const salta = () => {
    ferma();
    fine.current();
  };

  useEffect(() => {
    if (passo >= giocatori.length) {
      ferma();
      fine.current();
      return;
    }
    const audio = passo === -1 ? presentazione : giocatori[passo].canzone;
    if (audio) {
      suona(audio, { massimoMs: passo === -1 ? MASSIMO_PRESENTAZIONE_MS : MASSIMO_INGRESSO_MS, allaFine: avanti });
      return () => ferma();
    }
    ferma();
    const t = setTimeout(avanti, SENZA_AUDIO_MS);
    return () => clearTimeout(t);
  }, [passo, giocatori, presentazione]);

  if (passo >= giocatori.length) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      {passo === -1 ? <Presentazione giocatori={giocatori} /> : <Ingresso key={passo} giocatore={giocatori[passo]} numero={passo + 1} totale={giocatori.length} />}
      <SafeAreaView edges={['top', 'bottom']} style={stili.comandi} pointerEvents="box-none">
        <View style={stili.alto}>
          <Pressable accessibilityRole="button" accessibilityLabel="SALTA" onPress={salta} style={({ pressed }) => [stili.salta, pressed && { opacity: 0.6 }]}>
            <Text style={stili.saltaTesto}>SALTA ››</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="AVANTI" onPress={avanti} style={({ pressed }) => [stili.avanti, pressed && { opacity: 0.7 }]}>
          <Text style={stili.avantiTesto}>{passo === giocatori.length - 1 ? 'GIOCHIAMO!' : 'AVANTI ›'}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

function Presentazione({ giocatori }: { giocatori: GiocatorePrematch[] }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v]);
  return (
    <View style={[stili.pieno, { backgroundColor: colori.sfondo }]}>
      <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }], alignItems: 'center', gap: spazi.m }}>
        <Text style={stili.sopra}>BENVENUTI NELLA</Text>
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

function Ingresso({ giocatore, numero, totale }: { giocatore: GiocatorePrematch; numero: number; totale: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const luce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(luce, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(luce, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
  }, [v, luce]);
  const testo = testoSu(giocatore.colore);
  return (
    <View style={[stili.pieno, { backgroundColor: giocatore.colore }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: luce.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] }) }]} />
      <Text style={[stili.sopra, { color: testo, opacity: 0.8 }]}>
        GIOCATORE {numero} DI {totale}
      </Text>
      <Animated.Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          stili.nome,
          // Nomi lunghi più piccoli, così entrano sempre in una riga.
          { color: testo, fontSize: Math.min(96, Math.floor(340 / (giocatore.nome.length * 0.5))) },
          { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-400, 0] }) }] },
        ]}
      >
        {giocatore.nome.toUpperCase()}
      </Animated.Text>
      {giocatore.canzone && (
        <Text style={[stili.canzone, { color: testo }]} numberOfLines={1}>
          ♪ {giocatore.canzone.nome.replace(/\.[^.]+$/, '')}
        </Text>
      )}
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
  sopra: { fontFamily: caratteri.medio, fontSize: 22, letterSpacing: 3, color: colori.testoTenue },
  titolo: { fontFamily: caratteri.titolo, fontSize: 76 },
  vs: { fontFamily: caratteri.titolo, fontSize: 40 },
  nome: { fontFamily: caratteri.titolo, fontSize: 96, width: '100%', textAlign: 'center' },
  canzone: { fontFamily: caratteri.medio, fontSize: 22, opacity: 0.85 },
});
