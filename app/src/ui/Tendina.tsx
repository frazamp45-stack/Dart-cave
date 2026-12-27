import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props<T extends string | number> = {
  titolo: string;
  opzioni: readonly T[];
  valore: T;
  scegli: (v: T) => void;
  etichetta?: (v: T) => string;
};

/** Una scelta che occupa un tasto solo: le voci si aprono in una finestra. */
export function Tendina<T extends string | number>({ titolo, opzioni, valore, scegli, etichetta = String }: Props<T>) {
  const [aperta, apri] = useState(false);
  const chiudi = () => apri(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${titolo}: ${etichetta(valore)}`} accessibilityState={{ expanded: aperta }}
        onPress={() => apri(true)} style={({ pressed }) => [stili.tasto, pressed && stili.premuto]}>
        <Testo variante="bottone" numberOfLines={1} style={stili.testo}>{etichetta(valore)}</Testo>
        <Feather accessible={false} name="chevron-down" size={18} color={colori.testoTenue} />
      </Pressable>
      <Modal visible={aperta} transparent animationType="fade" onRequestClose={chiudi}>
        <Pressable accessibilityLabel="Chiudi" onPress={chiudi} style={stili.velo}>
          <View style={stili.finestra} onStartShouldSetResponder={() => true}>
            <Testo variante="titolo" style={stili.titolo}>{titolo}</Testo>
            <ScrollView contentContainerStyle={stili.voci}>
              {opzioni.map((v) => {
                const attiva = v === valore;
                return (
                  <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: attiva }}
                    onPress={() => { scegli(v); chiudi(); }} style={({ pressed }) => [stili.voce, attiva && stili.attiva, pressed && stili.premuto]}>
                    <Testo variante="bottone" colore={attiva ? 'suSecondario' : 'testo'} style={stili.testo}>{etichetta(v)}</Testo>
                    {attiva && <Feather accessible={false} name="check" size={20} color={colori.suSecondario} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const stili = StyleSheet.create({
  tasto: {
    flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: misure.tocco, flexDirection: 'row', alignItems: 'center', gap: spazi.xs,
    borderRadius: raggio.bottone, paddingHorizontal: spazi.m, backgroundColor: colori.superficieAlta,
  },
  testo: { flexGrow: 1, flexShrink: 1 },
  velo: { flex: 1, backgroundColor: '#000000B3', justifyContent: 'center', padding: spazi.m },
  finestra: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.m, maxWidth: 480, maxHeight: '80%', width: '100%', alignSelf: 'center' },
  titolo: { textAlign: 'center' },
  voci: { gap: spazi.s },
  voce: { minHeight: misure.bottone, flexDirection: 'row', alignItems: 'center', gap: spazi.s, borderRadius: raggio.bottone, paddingHorizontal: spazi.m, backgroundColor: colori.superficieAlta },
  attiva: { backgroundColor: colori.secondario },
  premuto: { opacity: 0.7 },
});
