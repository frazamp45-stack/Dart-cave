import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View, type PressableProps, type ViewProps } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

export type Icona = keyof typeof Feather.glyphMap;

/** `pieno` e `velato` stanno sopra uno sfondo colorato, gli altri su quello scuro. */
const ASPETTO = {
  primario: { sfondo: colori.primario, inchiostro: colori.suPrimario },
  neutro: { sfondo: colori.superficieAlta, inchiostro: colori.testo },
  pericolo: { sfondo: colori.superficieAlta, inchiostro: colori.pericolo },
  pieno: { sfondo: '#17171A', inchiostro: '#FFFFFF' },
  velato: { sfondo: '#17171A59', inchiostro: '#FFFFFF' },
};
export type VarianteBottone = keyof typeof ASPETTO;

type Props = Omit<PressableProps, 'children' | 'style'> & {
  testo: string;
  variante?: VarianteBottone;
  icona?: Icona;
  /** Dentro una `Fila`: divide lo spazio con gli altri tasti. */
  affiancato?: boolean;
};

export function Bottone({ testo, variante = 'primario', icona, disabled, affiancato, ...props }: Props) {
  const { sfondo, inchiostro } = ASPETTO[variante];
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
      style={({ pressed }) => [
        stili.base,
        { backgroundColor: sfondo },
        variante === 'pieno' && stili.contornato,
        affiancato && stili.affiancato,
        disabled ? stili.disabilitato : pressed && stili.premuto,
      ]}
    >
      {icona && <Feather accessible={false} name={icona} size={20} color={inchiostro} />}
      <Testo variante="bottone" style={[stili.testo, { color: inchiostro }]}>{testo}</Testo>
    </Pressable>
  );
}

/** Tasto tondo con la sola icona. `etichetta` è il nome letto ad alta voce. */
export function BottoneIcona({ icona, etichetta, variante = 'neutro', disabled, ...props }: Omit<Props, 'testo' | 'icona' | 'affiancato'> & { icona: Icona; etichetta: string }) {
  const { sfondo, inchiostro } = ASPETTO[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etichetta}
      {...props}
      disabled={disabled}
      accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
      style={({ pressed }) => [stili.tondo, { backgroundColor: sfondo }, disabled ? stili.disabilitato : pressed && stili.premuto]}
    >
      <Feather accessible={false} name={icona} size={20} color={inchiostro} />
    </Pressable>
  );
}

/** Azione secondaria scritta come testo, accanto a un'etichetta. */
export function Collegamento({ testo, ...props }: Omit<PressableProps, 'children' | 'style'> & { testo: string }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={14} {...props} style={({ pressed }) => pressed && stili.premuto}>
      <Testo variante="etichetta" colore="primarioVivo">{testo}</Testo>
    </Pressable>
  );
}

/** Tasti uno accanto all'altro. */
export function Fila({ style, ...props }: ViewProps) {
  return <View {...props} style={[stili.fila, style]} />;
}

const stili = StyleSheet.create({
  /** Si vede anche sopra una maglia nera. */
  contornato: { borderWidth: 1, borderColor: colori.bordoMaglia },
  base: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spazi.s,
    minHeight: misure.bottone, borderRadius: raggio.bottone,
    paddingHorizontal: spazi.m, paddingVertical: spazi.s,
  },
  affiancato: { flex: 1 },
  tondo: { width: misure.bottone, height: misure.bottone, borderRadius: raggio.bottone, alignItems: 'center', justifyContent: 'center' },
  fila: { flexDirection: 'row', gap: spazi.s },
  testo: { textAlign: 'center', flexShrink: 1 },
  disabilitato: { opacity: 0.4 },
  premuto: { opacity: 0.7 },
});
