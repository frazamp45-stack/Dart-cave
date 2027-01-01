import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colori } from '@/ui/tema';
import { Bersaglio, CENTRO, LATO } from './Bersaglio';

interface Punto { x: number; y: number }

const TOCCHI = 5;
/** Oltre questa pausa si ricomincia a contare. */
const PAUSA_MS = 900;
const GIRA_MS = 3000;
const ZOOM_MS = 1000;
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
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Il bersaglio gira sempre più forte, si avvicina e dal centro si apre il buio della caverna. Poi `fine`. */
export function Ingresso({ da, largo, fine }: { da: Punto; largo: number; fine: () => void }) {
  const { width, height } = useWindowDimensions();
  const [gira, zoom] = useRef([new Animated.Value(0), new Animated.Value(0)]).current;
  const [inizio, misura] = useState<Punto>();
  const fondo = useRef<ComponentRef<typeof View>>(null);
  const partenza = useRef(0);
  const finisci = useRef(fine);
  useEffect(() => { finisci.current = fine; });

  useEffect(() => {
    if (!inizio) return;
    partenza.current = Date.now();
    const corsa = Animated.parallel([
      Animated.timing(gira, { toValue: 1, duration: GIRA_MS, easing: Easing.in(Easing.poly(2.6)), useNativeDriver: true }),
      Animated.timing(zoom, { toValue: 1, delay: GIRA_MS - ZOOM_MS, duration: ZOOM_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    corsa.start(({ finished }) => {
      if (!finished) return;
      tocco(Haptics.ImpactFeedbackStyle.Heavy);
      finisci.current();
    });
    return () => corsa.stop();
  }, [inizio, gira, zoom]);

  // Disegnato già grande e rimpicciolito: ingrandendolo resta nitido.
  const INGRANDITO = 3;
  const lato = (LATO.tondo * largo * INGRANDITO) / LATO.w;
  const buio = Math.hypot(width, height) * 1.1;
  const tra = (inputRange: number[], outputRange: number[]) => zoom.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  return (
    <Pressable ref={fondo} style={StyleSheet.absoluteFill} accessible={false}
      onLayout={() => fondo.current?.measureInWindow((x, y) => misura((p) => p ?? { x: da.x - x, y: da.y - y }))}
      onPress={() => { if (inizio && Date.now() - partenza.current > SALTABILE_MS) finisci.current(); }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colori.sfondo, opacity: tra([0, 0.5], [0, 1]) }]} />
      {inizio && <>
        <Animated.View style={[centrato(width / 2, height / 2, lato), { transform: [
          { translateX: tra([0, 0.6], [inizio.x - width / 2, 0]) },
          { translateY: tra([0, 0.6], [inizio.y - height / 2, 0]) },
          { scale: tra([0, 1], [1 / INGRANDITO, 4]) },
          { rotate: gira.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${GIRI * 360}deg`] }) },
        ] }]}>
          <Bersaglio />
        </Animated.View>
        <Animated.View style={[centrato(width / 2, height / 2, buio), { borderRadius: buio / 2, backgroundColor: colori.sfondo, transform: [{ scale: tra([0, 0.55, 1], [0, 0, 1]) }] }]} />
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
