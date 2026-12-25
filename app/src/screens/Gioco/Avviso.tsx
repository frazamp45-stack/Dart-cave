import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { caratteri, raggio, spazi, testoSu } from '@/ui/tema';

export interface DatiAvviso {
  titolo: string;
  testo: string;
  colore: string;
  n: number;
}

const DURATA_MS = 1600;

/** Scritta breve per bust e leg vinti senza festa. Non blocca i tocchi. */
export function Avviso({ titolo, testo, colore, onFine }: DatiAvviso & { onFine: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    const t = setTimeout(onFine, DURATA_MS);
    return () => clearTimeout(t);
  }, []);
  const inchiostro = testoSu(colore);
  return (
    <View style={stili.schermo} pointerEvents="none">
      <Animated.View style={[stili.scheda, { backgroundColor: colore, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }]}>
        <Text style={[stili.titolo, { color: inchiostro }]} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="alert">
          {titolo}
        </Text>
        <Text style={[stili.testo, { color: inchiostro }]}>{testo}</Text>
      </Animated.View>
    </View>
  );
}

const stili = StyleSheet.create({
  schermo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: spazi.l },
  scheda: { borderRadius: raggio.card, paddingHorizontal: spazi.l, paddingVertical: spazi.m, alignItems: 'center', maxWidth: '100%' },
  titolo: { fontFamily: caratteri.titolo, fontSize: 44 },
  testo: { fontFamily: caratteri.medio, fontSize: 22 },
});
