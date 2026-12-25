import Feather from '@expo/vector-icons/Feather';
import { router, useNavigation } from 'expo-router';
import { useLayoutEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colori, misure, spazi } from './tema';
import { Testo } from './Testo';

interface Props {
  titolo: string;
  /** Riga piccola sotto il titolo. */
  sotto?: string;
  onIndietro?: () => void;
  etichettaIndietro?: string;
}

const indietro = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** La testata di tutte le schermate: freccia a sinistra, titolo al centro. */
export function Testata({ titolo, sotto, onIndietro = indietro, etichettaIndietro = 'Indietro' }: Props) {
  const margini = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colori.sfondo, paddingTop: margini.top, paddingLeft: margini.left, paddingRight: margini.right }}>
      <View style={stili.riga}>
        <Pressable accessibilityRole="button" accessibilityLabel={etichettaIndietro} onPress={onIndietro}
          style={({ pressed }) => [stili.lato, pressed && { opacity: 0.5 }]}>
          <Feather accessible={false} name="chevron-left" size={28} color={colori.testo} />
        </Pressable>
        <View style={stili.centro}>
          <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{titolo}</Testo>
          {!!sotto && <Testo variante="nota" colore="testoTenue" numberOfLines={1} maxFontSizeMultiplier={1.2} style={stili.sotto}>{sotto}</Testo>}
        </View>
        <View style={stili.lato} />
      </View>
    </View>
  );
}

/** Da mettere in `screenOptions`: usa il titolo della rotta. */
export const testataRotta = ({ options }: { options: { title?: string } }) => <Testata titolo={options.title ?? ''} />;

/** Cambia la testata finché chi la usa è sullo schermo, poi torna quella della rotta. */
export function Intestazione({ mostra = true, onIndietro, ...props }: Props & { mostra?: boolean }) {
  const navigazione = useNavigation();
  const azione = useRef(onIndietro);
  useLayoutEffect(() => { azione.current = onIndietro; });
  const suIndietro = !!onIndietro;
  const { titolo, sotto, etichettaIndietro } = props;
  useLayoutEffect(() => {
    navigazione.setOptions({
      headerShown: mostra,
      header: () => (
        <Testata titolo={titolo} sotto={sotto} etichettaIndietro={etichettaIndietro} onIndietro={suIndietro ? () => azione.current?.() : undefined} />
      ),
    });
  }, [navigazione, mostra, titolo, sotto, etichettaIndietro, suIndietro]);
  useLayoutEffect(() => () => navigazione.setOptions({ headerShown: true, header: testataRotta }), [navigazione]);
  return null;
}

const stili = StyleSheet.create({
  riga: { height: misure.testata, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spazi.s },
  lato: { width: misure.tocco, height: misure.tocco, alignItems: 'center', justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'center' },
  sotto: { lineHeight: 18 },
});
