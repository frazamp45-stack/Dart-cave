import { StyleSheet, View } from 'react-native';
import { Testo } from './Testo';
import { colori, raggio, spazi } from './tema';

/** Il segno accanto al nome di chi usa il telefono. */
export function Tu() {
  return <View style={stili.tu}><Testo variante="etichetta" maxFontSizeMultiplier={1.3} style={{ color: colori.sfondo }}>Tu</Testo></View>;
}

const stili = StyleSheet.create({
  tu: { backgroundColor: colori.testo, borderRadius: raggio.icona, paddingHorizontal: spazi.sm, paddingVertical: 2 },
});
