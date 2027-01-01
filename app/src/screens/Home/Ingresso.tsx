import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colori } from '@/ui/tema';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Bersaglio, CENTRO, Croce, Freccetta, LATO } from './Bersaglio';

/** Il bersaglio sfocato dal giro e dallo zoom, trasparente al centro. Si rifà con `scripts/velocita.py`. */
const SFOCATO = require('./velocita.webp');
/** Quanto è largo in quell'immagine il disegno. */
const DISCO = 200;
const BUIO = 10;

interface Punto { x: number; y: number }

const TOCCHI = 5;
/** Oltre questa pausa si ricomincia a contare. */
const PAUSA_MS = 900;
const GIRA_MS = 2900;
const ZOOM_MS = 1300;
/** Con di più, a fine corsa gli spicchi sembrerebbero girare al contrario. */
const GIRI = 4;
/** Chi tocca una volta di troppo non deve saltare l'animazione. */
const SALTABILE_MS = 1000;

const tocco = (forza: Haptics.ImpactFeedbackStyle) => void Haptics.impactAsync(forza).catch(() => {});

/** Il logo in Home. Toccato cinque volte di fila apre l'allenamento: `entra` riceve il centro del bersaglio sullo schermo. */
export function Logo({ largo, nascosto, entra }: { largo: number; nascosto: boolean; entra: (da?: Punto) => void }) {
  const { width, height } = useWindowDimensions();
  const scatto = useRef(new Animated.Value(0)).current;
  const riquadro = useRef<ComponentRef<typeof View>>(null);
  const conta = useRef({ tocchi: 0, ultimo: 0 });
  /** Con lo schermo letto ad alta voce o le animazioni ridotte si entra subito. */
  const semplice = useRef({ voce: false, fermo: false });
  useEffect(() => {
    // Nel browser risponde sempre di sì.
    if (Platform.OS !== 'web') void AccessibilityInfo.isScreenReaderEnabled().then((si) => { semplice.current.voce = si; }, () => {});
    void AccessibilityInfo.isReduceMotionEnabled().then((si) => { semplice.current.fermo = si; }, () => {});
  }, []);

  function premi() {
    const c = conta.current;
    const ora = Date.now();
    c.tocchi = ora - c.ultimo > PAUSA_MS ? 1 : c.tocchi + 1;
    c.ultimo = ora;
    if (c.tocchi < TOCCHI && !semplice.current.voce) {
      tocco(Haptics.ImpactFeedbackStyle.Light);
      if (semplice.current.fermo) return;
      // Ogni tocco lo smuove un po' di più, poi torna a posto.
      scatto.setValue(c.tocchi);
      Animated.spring(scatto, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }).start();
      return;
    }
    c.tocchi = 0;
    scatto.stopAnimation();
    scatto.setValue(0);
    tocco(Haptics.ImpactFeedbackStyle.Medium);
    if (semplice.current.voce || semplice.current.fermo || !riquadro.current) return entra();
    riquadro.current.measureInWindow((x, y, w) => {
      const k = w / LATO.w;
      entra(w ? { x: x + CENTRO.x * k, y: y + CENTRO.y * k } : { x: width / 2, y: height / 2 });
    });
  }

  const lato = largo / LATO.w;
  return (
    <Pressable ref={riquadro} accessibilityRole="button" accessibilityLabel="Allenamento" onPress={premi} style={{ width: largo, height: LATO.h * lato }}>
      {!nascosto && (
        <Animated.View pointerEvents="none" style={[centrato(CENTRO.x * lato, CENTRO.y * lato, LATO.tondo * lato),
          { transform: [{ rotate: scatto.interpolate({ inputRange: [-TOCCHI, TOCCHI], outputRange: ['-50deg', '50deg'] }) }] }]}>
          <Bersaglio />
          <View style={StyleSheet.absoluteFill}><Freccetta /></View>
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Da dove arriva la freccetta: fuori a sinistra, vicina a chi guarda e un po' più in basso del bull. */
const ARRIVO = { x: -110, giu: 210, vicina: 4.5 };
/** Le parti del corpo della freccetta, dalla punta: quanto sono più lontane delle alette. */
const CORPO = [0.84, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.98];

/**
 * La freccetta sparisce dal bull, arriva dal lato vista da dietro, con la croce
 * delle alette, e ci si pianta dritta. Il bersaglio gira sempre più forte e si
 * avvicina con i bordi sfocati, poi dal centro si apre il buio della caverna.
 * Poi `fine`.
 */
export function Ingresso({ da, largo, fine }: { da: Punto; largo: number; fine: () => void }) {
  const { width, height } = useWindowDimensions();
  const [via, volo, colpo, gira, zoom] = useRef([0, 0, 0, 0, 0].map((n) => new Animated.Value(n))).current;
  const [inizio, misura] = useState<Punto>();
  const fondo = useRef<ComponentRef<typeof View>>(null);
  const partenza = useRef(0);
  const finisci = useRef(fine);
  useEffect(() => { finisci.current = fine; });

  useEffect(() => {
    if (!inizio) return;
    partenza.current = Date.now();
    const verso = (v: Animated.Value, duration: number, easing: (t: number) => number, delay = 0) =>
      Animated.timing(v, { toValue: 1, duration, easing, delay, useNativeDriver: true });
    const lancio = Animated.sequence([verso(via, 200, Easing.in(Easing.quad)), verso(volo, 450, Easing.linear, 180)]);
    const corsa = Animated.parallel([
      verso(colpo, 350, Easing.linear),
      verso(gira, GIRA_MS, Easing.in(Easing.poly(2.6)), 200),
      verso(zoom, ZOOM_MS, Easing.in(Easing.quad), 200 + GIRA_MS - ZOOM_MS),
    ]);
    lancio.start(({ finished }) => {
      if (!finished) return;
      tocco(Haptics.ImpactFeedbackStyle.Heavy);
      corsa.start(({ finished: arrivata }) => {
        if (!arrivata) return;
        tocco(Haptics.ImpactFeedbackStyle.Heavy);
        finisci.current();
      });
    });
    return () => { lancio.stop(); corsa.stop(); };
  }, [inizio, via, volo, colpo, gira, zoom]);

  // Disegnato già grande e rimpicciolito: ingrandendolo resta nitido.
  const INGRANDITO = 3;
  const lato = (LATO.tondo * largo * INGRANDITO) / LATO.w;
  const disco = (lato * DISCO) / LATO.tondo;
  // Il buio è sfumato e nasce piccolo: ingrandito resta morbido. Il pieno arriva a metà del raggio.
  const buio = (Math.hypot(width, height) * 2.1) / BUIO;
  const tra = (v: Animated.Value, inputRange: number[], outputRange: number[] | string[]) => v.interpolate({ inputRange, outputRange: outputRange as number[], extrapolate: 'clamp' });
  const arrivo = inizio && { x: (ARRIVO.x - inizio.x) * INGRANDITO, y: ARRIVO.giu * INGRANDITO };
  const inVolo = arrivo && { opacity: tra(volo, [0, 0.01], [0, 1]), transform: [
    { translateX: tra(volo, [0, 1], [arrivo.x, 0]) },
    { translateY: tra(volo, [0, 1], [arrivo.y, 0]) },
    { scale: tra(volo, [0, 1], [ARRIVO.vicina, 1]) },
    // In volo gira su sé stessa; piantata, trema.
    { rotate: tra(volo, [0, 1], ['-90deg', '0deg']) },
    { rotate: tra(colpo, [0, 0.15, 0.35, 0.55, 0.75, 1], ['0deg', '9deg', '-7deg', '4deg', '-2deg', '0deg']) },
  ] };
  return (
    <Pressable ref={fondo} style={StyleSheet.absoluteFill} accessible={false}
      onLayout={() => fondo.current?.measureInWindow((x, y) => misura((p) => p ?? { x: da.x - x, y: da.y - y }))}
      onPress={() => { if (inizio && Date.now() - partenza.current > SALTABILE_MS) finisci.current(); }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colori.sfondo, opacity: tra(zoom, [0, 0.45], [0, 1]) }]} />
      {inizio && arrivo && <>
        <Animated.View style={[centrato(width / 2, height / 2, lato), { transform: [
          { translateX: tra(zoom, [0, 0.55], [inizio.x - width / 2, 0]) },
          { translateY: tra(zoom, [0, 0.55], [inizio.y - height / 2, 0]) },
          { scale: tra(zoom, [0, 1], [1 / INGRANDITO, 4]) },
          // Il contraccolpo della freccetta che si pianta.
          { scale: tra(colpo, [0, 0.15, 0.45, 1], [1, 0.93, 1.03, 1]) },
          { rotate: tra(gira, [0, 1], ['0deg', `${GIRI * 360}deg`]) },
        ] }]}>
          <Bersaglio />
          <Animated.Image source={SFOCATO} fadeDuration={0} style={[centrato(lato / 2, lato / 2, disco), { opacity: tra(zoom, [0.02, 0.35], [0, 1]) }]} />
          <Animated.View style={[centrato(lato / 2, lato / 2, lato / INGRANDITO), { opacity: tra(via, [0.3, 1], [1, 0]), transform: [
            { translateX: tra(via, [0, 1], [0, 30 * INGRANDITO]) }, { translateY: tra(via, [0, 1], [0, -24 * INGRANDITO]) }, { scale: INGRANDITO },
          ] }]}>
            <Freccetta />
          </Animated.View>
          {/* L'ombra la raggiunge quando arriva. */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: tra(volo, [0.5, 1], [0, 0.4]), transform: [{ translateX: tra(volo, [0.5, 1], [60, 8]) }, { translateY: tra(volo, [0.5, 1], [90, 12]) }] }]}>
            <Croce ombra />
          </Animated.View>
          {/* Il corpo sta più lontano delle alette: di lato si intravede, sul bull resta tutto dietro la croce. */}
          {CORPO.map((k) => (
            <View key={k} style={[StyleSheet.absoluteFill, { transform: [{ scale: k }] }]}>
              <Animated.View style={[StyleSheet.absoluteFill, inVolo]}>
                <View style={[centrato(lato / 2, lato / 2, lato / 28), { borderRadius: lato, backgroundColor: k < 0.87 ? colori.testoTenue : colori.primario, borderWidth: 2, borderColor: colori.sfondo }]} />
              </Animated.View>
            </View>
          ))}
          <Animated.View style={[StyleSheet.absoluteFill, inVolo]}><Croce /></Animated.View>
        </Animated.View>
        <Animated.View style={[centrato(width / 2, height / 2, buio), { transform: [{ scale: tra(zoom, [0, 0.62, 1], [0, 0, BUIO]) }] }]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id="buio" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
                <Stop offset="0.5" stopColor={colori.sfondo} stopOpacity={1} />
                <Stop offset="1" stopColor={colori.sfondo} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#buio)" />
          </Svg>
        </Animated.View>
      </>}
    </Pressable>
  );
}

/** Da dove parte l'ingresso, finché la Home è sullo schermo. */
export function useIngresso(apri: () => void) {
  const [da, parti] = useState<Punto>();
  useFocusEffect(useCallback(() => () => parti(undefined), []));
  return { da, entra: (punto?: Punto) => (punto ? parti(punto) : apri()) };
}

const centrato = (x: number, y: number, lato: number) => ({ position: 'absolute' as const, left: x - lato / 2, top: y - lato / 2, width: lato, height: lato });
