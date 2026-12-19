import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  testo: string;
  variante?: 'primario' | 'secondario' | 'neutro';
  icona?: keyof typeof Feather.glyphMap;
};

export function Bottone({ testo, variante = 'primario', icona, disabled, ...props }: Props) {
  const inchiostro = variante === 'neutro' ? 'testo' : 'testoSuChiaro';
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
      style={({ pressed }) => [
        stili.base,
        { backgroundColor: variante === 'neutro' ? colori.superficieAlta : colori[variante] },
        disabled ? stili.disabilitato : pressed && stili.premuto,
      ]}
    >
      {icona && <Feather accessible={false} name={icona} size={20} color={colori[inchiostro]} />}
      <Testo variante="bottone" colore={inchiostro} style={stili.testo}>{testo}</Testo>
    </Pressable>
  );
}

const stili = StyleSheet.create({
  base: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spazi.s,
    minHeight: misure.tocco, borderRadius: raggio.bottone,
    paddingHorizontal: spazi.l, paddingVertical: spazi.sm,
  },
  testo: { textAlign: 'center', flexShrink: 1 },
  disabilitato: { opacity: 0.5 },
  premuto: { opacity: 0.8 },
});
