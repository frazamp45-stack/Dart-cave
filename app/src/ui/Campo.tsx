import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colori, misure, raggio, spazi, tipografia } from './tema';
import { Testo } from './Testo';

/** Casella di testo con la sua etichetta sopra. */
export function Campo({ titolo, ...props }: TextInputProps & { titolo: string }) {
  return (
    <View style={stili.gruppo}>
      <Testo variante="etichetta" colore="testoTenue">{titolo}</Testo>
      <TextInput accessibilityLabel={titolo} placeholder={titolo} placeholderTextColor={colori.testoTenue} {...props} style={stili.campo} />
    </View>
  );
}

const stili = StyleSheet.create({
  gruppo: { gap: spazi.s },
  campo: {
    minHeight: misure.bottone, borderRadius: raggio.bottone, paddingHorizontal: spazi.m, paddingVertical: spazi.s,
    backgroundColor: colori.superficieAlta, color: colori.testo,
    fontFamily: tipografia.corpo.fontFamily, fontSize: tipografia.corpo.fontSize,
  },
});
