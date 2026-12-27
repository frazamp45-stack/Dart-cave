import Feather from '@expo/vector-icons/Feather';
import { router, useNavigation } from 'expo-router';
import { useLayoutEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Icona } from './Bottone';
import { colori, misure, spazi } from './tema';
import { Testo } from './Testo';

interface Props {
  titolo: string;
  /** Riga piccola sotto il titolo. */
  sotto?: string;
  onIndietro?: () => void;
  etichettaIndietro?: string;
  /** Dove non c'è niente a cui tornare. */
  senzaIndietro?: boolean;
  /** Tasto a destra del titolo, con la sola icona. */
  azione?: { icona: Icona; etichetta: string; onPress: () => void };
}

const indietro = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** La testata di tutte le schermate: freccia a sinistra, titolo al centro. */
export function Testata({ titolo, sotto, onIndietro = indietro, etichettaIndietro = 'Indietro', senzaIndietro, azione }: Props) {
  const margini = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colori.sfondo, paddingTop: margini.top, paddingLeft: margini.left, paddingRight: margini.right }}>
      <View style={stili.riga}>
        {senzaIndietro ? <View style={stili.lato} /> : (
          <Pressable accessibilityRole="button" accessibilityLabel={etichettaIndietro} onPress={onIndietro}
            style={({ pressed }) => [stili.lato, pressed && { opacity: 0.5 }]}>
            <Feather accessible={false} name="chevron-left" size={28} color={colori.testo} />
          </Pressable>
        )}
        <View style={stili.centro}>
          <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{titolo}</Testo>
          {!!sotto && <Testo variante="nota" colore="testoTenue" numberOfLines={1} maxFontSizeMultiplier={1.2} style={stili.sotto}>{sotto}</Testo>}
        </View>
        {azione ? (
          <Pressable accessibilityRole="button" accessibilityLabel={azione.etichetta} onPress={azione.onPress}
            style={({ pressed }) => [stili.lato, pressed && { opacity: 0.5 }]}>
            <Feather accessible={false} name={azione.icona} size={24} color={colori.testo} />
          </Pressable>
        ) : <View style={stili.lato} />}
      </View>
    </View>
  );
}

/** Da mettere in `screenOptions`: usa il titolo della rotta. */
export const testataRotta = ({ options }: { options: { title?: string } }) => <Testata titolo={options.title ?? ''} />;

/** Cambia la testata finché chi la usa è sullo schermo, poi torna quella della rotta. */
export function Intestazione({ mostra = true, onIndietro, ...props }: Props & { mostra?: boolean }) {
  const navigazione = useNavigation();
  const premi = useRef({ indietro: onIndietro, azione: props.azione?.onPress });
  useLayoutEffect(() => { premi.current = { indietro: onIndietro, azione: props.azione?.onPress }; });
  const suIndietro = !!onIndietro;
  const { titolo, sotto, senzaIndietro, etichettaIndietro } = props;
  const { icona, etichetta } = props.azione ?? {};
  useLayoutEffect(() => {
    navigazione.setOptions({
      headerShown: mostra,
      header: () => (
        <Testata titolo={titolo} sotto={sotto} senzaIndietro={senzaIndietro} etichettaIndietro={etichettaIndietro} onIndietro={suIndietro ? () => premi.current.indietro?.() : undefined}
          azione={icona && etichetta ? { icona, etichetta, onPress: () => premi.current.azione?.() } : undefined} />
      ),
    });
  }, [navigazione, mostra, titolo, sotto, senzaIndietro, etichettaIndietro, suIndietro, icona, etichetta]);
  useLayoutEffect(() => () => navigazione.setOptions({ headerShown: true, header: testataRotta }), [navigazione]);
  return null;
}

const stili = StyleSheet.create({
  riga: { height: misure.testata, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spazi.s },
  lato: { width: misure.tocco, height: misure.tocco, alignItems: 'center', justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'center' },
  sotto: { lineHeight: 18 },
});
