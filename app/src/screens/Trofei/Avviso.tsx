import { conGemma, type Traguardo } from '@dartcave/stats';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nomeInPartita } from '@/profilo';
import { svuotaAnnunci, togliAnnuncio, useAnnuncio } from '@/trofei/annunci';
import { COPPE, paginaDi, pezziDi, TRAGUARDI_APP } from '@/trofei/catalogo';
import type { Annuncio } from '@/trofei/nuovi';
import { Testo } from '@/ui/Testo';
import { Coppa, Stemma } from '@/ui/Trofeo';
import { colori, metalli, misure, raggio, spazi } from '@/ui/tema';

const FERMO_MS = 3000;
const LATO = 72;
const ALTO = LATO + spazi.sm * 2;
const nativo = Platform.OS !== 'web';

/** L'avviso che scende dall'alto quando si vince un trofeo, sopra a qualsiasi schermata. Uno alla volta. */
export function AvvisoTrofeo() {
  const annuncio = useAnnuncio();
  return annuncio ? <Tendina key={annuncio.id} a={annuncio} /> : null;
}

/** Cosa mostrare: disegno, nome, una riga sotto e dove porta. */
function contenuto(a: Annuncio) {
  const di = a.g.mio ? '' : ` per ${nomeInPartita(a.g)}`;
  if ('altri' in a) {
    return { sopra: `E non è finita${di}`, nome: a.altri === 1 ? 'Un altro trofeo' : `Altri ${a.altri} trofei`, sotto: 'Tocca per vederli tutti', metallo: metalli[0], figura: null, apri: { pathname: '/trofei' as const, params: { id: a.g.id } } };
  }
  const { id, nome } = paginaDi(a.chiave);
  const coppa = COPPE.find((c) => c === id);
  const apri = { pathname: '/trofeo' as const, params: { id } };
  if (coppa) {
    const pezzi = pezziDi(coppa);
    const battuti = pezzi.filter((p) => a.vinti[p.chiave]).length;
    return {
      sopra: `Bot battuto${di}`, nome, metallo: metalli[2], apri,
      sotto: battuti === pezzi.length ? 'Coppa completata!' : `${battuti} livelli su ${pezzi.length}`,
      figura: <Coppa personaggio={coppa} battuti={battuti} lato={LATO} />,
    };
  }
  const t = TRAGUARDI_APP[a.chiave as Traguardo];
  return { sopra: `Nuovo trofeo${di}`, nome, sotto: t.come, metallo: metalli[t.difficolta], apri, figura: <Stemma chiave={a.chiave as Traguardo} vinto conGemma={conGemma(a.vinti[a.chiave])} lato={LATO} /> };
}

function Tendina({ a }: { a: Annuncio }) {
  const margini = useSafeAreaInsets();
  const { sopra, nome, sotto, metallo, figura, apri } = contenuto(a);
  const [larga, misura] = useState(0);
  // Scende la tendina, poi il trofeo salta fuori e un riflesso la attraversa.
  const scende = useRef(new Animated.Value(0)).current;
  const trofeo = useRef(new Animated.Value(0)).current;
  const riflesso = useRef(new Animated.Value(0)).current;
  const dito = useRef(new Animated.Value(0)).current;
  const inUscita = useRef(false);

  const esci = useRef(() => {
    if (inUscita.current) return;
    inUscita.current = true;
    Animated.timing(scende, { toValue: 0, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: nativo }).start(() => togliAnnuncio(a.id));
  }).current;

  useEffect(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Animated.spring(scende, { toValue: 1, friction: 7, tension: 60, useNativeDriver: nativo }).start();
    Animated.sequence([
      Animated.delay(220),
      Animated.spring(trofeo, { toValue: 1, friction: 4, tension: 90, useNativeDriver: nativo }),
    ]).start();
    Animated.sequence([
      Animated.delay(650),
      Animated.timing(riflesso, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: nativo }),
    ]).start();
    const via = setTimeout(esci, FERMO_MS);
    return () => clearTimeout(via);
  }, [scende, trofeo, riflesso, esci]);

  // Con un dito verso l'alto si manda via prima.
  const gesto = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy < -6,
    onPanResponderMove: (_, g) => dito.setValue(Math.min(0, g.dy)),
    onPanResponderRelease: esci,
    onPanResponderTerminate: esci,
  })).current;

  const fuori = -(margini.top + ALTO + spazi.l);
  return (
    <View pointerEvents="box-none" style={[s.posto, { top: margini.top + spazi.s }]}>
      <Animated.View {...gesto.panHandlers} style={[s.larga, { transform: [{ translateY: Animated.add(scende.interpolate({ inputRange: [0, 1], outputRange: [fuori, 0] }), dito) }] }]}>
        <Pressable accessibilityRole="button" accessibilityLiveRegion="polite" accessibilityLabel={`${sopra}: ${nome}. ${sotto}`}
          onLayout={(e) => misura(e.nativeEvent.layout.width)}
          onPress={() => { svuotaAnnunci(); router.push(apri); }}
          style={[s.tendina, { borderColor: metallo.pieno }]}>
          {figura && <Animated.View style={{
            opacity: trofeo.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [
              { scale: trofeo.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
              { rotate: trofeo.interpolate({ inputRange: [0, 1], outputRange: ['-50deg', '0deg'] }) },
            ],
          }}>{figura}</Animated.View>}
          <View style={s.testi}>
            <Testo variante="etichetta" maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: metallo.luce }}>{sopra}</Testo>
            <Testo variante="sottotitolo" maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
            <Testo variante="nota" colore="testoTenue" maxFontSizeMultiplier={1.15} numberOfLines={2}>{sotto}</Testo>
          </View>
          {larga > 0 && <Animated.View pointerEvents="none" style={[s.riflesso, { backgroundColor: metallo.luce, transform: [
            { translateX: riflesso.interpolate({ inputRange: [0, 1], outputRange: [-80, larga + 80] }) }, { rotate: '18deg' },
          ] }]} />}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  posto: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: spazi.s },
  larga: { width: '100%', maxWidth: misure.tastiera },
  tendina: {
    flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: ALTO, paddingVertical: spazi.s, paddingHorizontal: spazi.m,
    borderRadius: raggio.card, borderWidth: 2, backgroundColor: colori.superficieAlta, overflow: 'hidden',
  },
  testi: { flex: 1 },
  riflesso: { position: 'absolute', top: -40, bottom: -40, left: 0, width: 34, opacity: 0.22 },
});
