import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';
import { colori, nomiColori, spazi, testoSu } from '@/ui/tema';

/** I colori dei giocatori, in cerchi da toccare. */
export function SceltaColore({ nomi = nomiColori, valore, scegli, disabled }: { nomi?: Record<string, string>; valore?: string; scegli: (colore: string) => void; disabled?: boolean }) {
  return (
    <View accessibilityRole="radiogroup" style={s.palette}>
      {Object.keys(nomi).map((colore) => (
        <Pressable key={colore} accessibilityRole="radio" disabled={disabled}
          accessibilityLabel={nomi[colore]} accessibilityState={{ checked: valore === colore }}
          style={[s.bollo, { backgroundColor: colore }]} onPress={() => scegli(colore)}>
          {valore === colore && <Feather name="check" size={24} color={testoSu(colore)} />}
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  bollo: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colori.linea },
});
