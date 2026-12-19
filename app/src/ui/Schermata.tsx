import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontPronto } from './Testo';
import { colori, font, misure, spazi } from './tema';

/** L'intestazione dello Stack gestisce già il margine superiore. */
export function Schermata({ children }: PropsWithChildren) {
  const [pronto] = useFonts(font);
  const margini = useSafeAreaInsets();
  return (
    <FontPronto.Provider value={pronto}>
      <LinearGradient colors={[colori.sfondoAlto, colori.sfondo]} style={stili.sfondo}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingLeft: margini.left, paddingRight: margini.right, paddingBottom: margini.bottom,
          }}
        >
          <View style={stili.colonna}>{children}</View>
        </ScrollView>
      </LinearGradient>
    </FontPronto.Provider>
  );
}

const stili = StyleSheet.create({
  sfondo: { flex: 1 },
  colonna: {
    width: '100%', maxWidth: misure.colonna, alignSelf: 'center',
    paddingHorizontal: spazi.m, paddingVertical: spazi.xl, gap: spazi.m,
  },
});
