import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View, type PressableProps, type ViewProps } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

export function Card({ style, ...props }: ViewProps) {
  return <View {...props} style={[stili.card, style]} />;
}

type Props = Omit<PressableProps, 'children' | 'style'> & {
  titolo: string;
  descrizione: string;
  icona: keyof typeof Feather.glyphMap;
  accento?: 'primario' | 'secondario';
};

/** Le azioni in evidenza possono affiancarsi in un contenitore con flexWrap. */
export function CardAzione({ titolo, descrizione, icona, accento, ...props }: Props) {
  const tinta = accento ? 'testoSuChiaro' : 'testo';
  return (
    <Pressable
      accessibilityLabel={titolo}
      accessibilityHint={descrizione}
      accessibilityRole="button"
      {...props}
      style={({ pressed }) => [
        stili.card,
        accento ? [stili.grande, { backgroundColor: colori[accento] }] : stili.riga,
        pressed && stili.premuta,
      ]}
    >
      {accento ? (
        <View style={stili.icone}>
          <Feather name={icona} size={36} color={colori[tinta]} />
          <Feather name="arrow-up-right" size={22} color={colori[tinta]} />
        </View>
      ) : (
        <View style={stili.icona}>
          <Feather name={icona} size={22} color={colori.primario} />
        </View>
      )}
      <View style={stili.testi}>
        <Testo variante="sottotitolo" colore={tinta}>{titolo}</Testo>
        <Testo variante="nota" colore={accento ? tinta : 'testoTenue'}>{descrizione}</Testo>
      </View>
      {!accento && <Feather name="chevron-right" size={20} color={colori.testoTenue} />}
    </Pressable>
  );
}

const stili = StyleSheet.create({
  card: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.s },
  grande: { flexGrow: 1, flexBasis: misure.cardMinima, gap: spazi.xl, justifyContent: 'space-between' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.m },
  icone: { flexDirection: 'row', justifyContent: 'space-between' },
  icona: { backgroundColor: colori.superficieAlta, padding: spazi.sm, borderRadius: raggio.icona },
  testi: { flexShrink: 1, flexGrow: 1, gap: spazi.xs },
  premuta: { opacity: 0.8 },
});
