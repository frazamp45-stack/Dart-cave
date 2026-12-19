import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colori, caratteri } from '@/ui/tema';

interface Props {
  testo: string;
  onPress: () => void;
  tipo?: 'normale' | 'primario' | 'secondario' | 'attivo';
  disabilitato?: boolean;
  style?: StyleProp<ViewStyle>;
  piccolo?: boolean;
}

/** Tasto del tastierino. */
export function Tasto({ testo, onPress, tipo = 'normale', disabilitato, style, piccolo }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabilitato}
      accessibilityRole="button"
      accessibilityLabel={testo}
      style={({ pressed }) => [
        stili.tasto,
        tipo === 'primario' && { backgroundColor: colori.primario },
        tipo === 'secondario' && { backgroundColor: colori.superficie },
        tipo === 'attivo' && { backgroundColor: colori.secondario },
        pressed && { opacity: 0.6 },
        disabilitato && { opacity: 0.3 },
        style,
      ]}
    >
      <Text
        style={[
          stili.testo,
          piccolo && { fontSize: 22 },
          (tipo === 'primario' || tipo === 'attivo') && { color: colori.testoSuChiaro },
        ]}
      >
        {testo}
      </Text>
    </Pressable>
  );
}

const stili = StyleSheet.create({
  tasto: {
    flex: 1,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colori.superficieAlta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testo: { color: colori.testo, fontSize: 28, fontFamily: caratteri.titolo },
});
