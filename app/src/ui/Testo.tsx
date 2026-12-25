import { Text, type TextProps } from 'react-native';
import { colori, tipografia } from './tema';

export type Inchiostro = keyof typeof colori;

type Props = TextProps & {
  variante?: keyof typeof tipografia;
  colore?: Inchiostro;
};

export function Testo({ variante = 'corpo', colore = 'testo', style, ...props }: Props) {
  return (
    <Text
      accessibilityRole={variante === 'titolo' ? 'header' : undefined}
      {...props}
      style={[tipografia[variante], { color: colori[colore] }, style]}
    />
  );
}
