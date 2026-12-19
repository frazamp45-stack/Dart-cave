import { createContext, useContext } from 'react';
import { Text, type TextProps } from 'react-native';
import { colori, tipografia } from './tema';

export const FontPronto = createContext(false);

type Props = TextProps & {
  variante?: keyof typeof tipografia;
  colore?: keyof typeof colori;
};

export function Testo({ variante = 'corpo', colore = 'testo', style, ...props }: Props) {
  const pronto = useContext(FontPronto);
  const evidenza = variante === 'titolo' || variante === 'sottotitolo' || variante === 'numero';
  return (
    <Text
      accessibilityRole={variante === 'titolo' ? 'header' : undefined}
      {...props}
      style={[
        tipografia[variante],
        { color: colori[colore] },
        evidenza && (pronto ? { fontFamily: 'Titoli' } : { fontWeight: '700' }),
        style,
      ]}
    />
  );
}
