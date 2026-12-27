import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Icona } from './Bottone';
import { Testo } from './Testo';
import { caratteri, raggio, spazi } from './tema';

/** Faccia (da sopra a sotto), filo di luce, spessore e scritta. */
const ASPETTO = {
  scuro: { faccia: ['#4A4748', '#312E2F'], luce: '#6B6768', spessore: '#000000', inchiostro: '#FFFFFF' },
  chiaro: { faccia: ['#FBF2DC', '#E6D8B6'], luce: '#FFFFFF', spessore: '#8F8262', inchiostro: '#17171A' },
  verde: { faccia: ['#12A050', '#0A8140'], luce: '#5CCB8A', spessore: '#04421F', inchiostro: '#FFFFFF' },
  rosso: { faccia: ['#E22A45', '#BF0F29'], luce: '#F58394', spessore: '#5C0714', inchiostro: '#FFFFFF' },
} as const;

interface Props {
  testo: string;
  etichetta?: string;
  onPress: () => void;
  aspetto?: keyof typeof ASPETTO;
  /** I numeri sono grandi, le parole hanno la scritta dei tasti normali. */
  numero?: boolean;
  piccolo?: boolean;
  icona?: Icona;
  disabilitato?: boolean;
}

/** Il tasto del tastierino: ha uno spessore e si abbassa quando si preme. */
export function TastoRilievo({ testo, etichetta, onPress, aspetto = 'scuro', numero, piccolo, icona, disabilitato }: Props) {
  const a = ASPETTO[aspetto];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etichetta ?? testo}
      accessibilityState={{ disabled: !!disabilitato }}
      disabled={disabilitato}
      onPress={onPress}
      style={stili.spazio}
    >
      {({ pressed }) => (
        <View style={[stili.spazio, { paddingTop: pressed ? SPESSORE - 1 : 0 }]}>
          <View style={[stili.spessore, { backgroundColor: a.spessore, paddingBottom: pressed ? 1 : SPESSORE }]}>
            <View style={[stili.luce, { backgroundColor: a.luce }]} />
            <LinearGradient colors={a.faccia} style={stili.faccia}>
              <View style={[stili.contenuto, disabilitato && { opacity: 0.35 }]}>
                {icona && <Feather name={icona} size={numero ? 28 : 20} color={a.inchiostro} />}
                {!!testo && (
                  <Testo variante={numero ? 'titolo' : 'bottone'} accessibilityRole="none" numberOfLines={1} maxFontSizeMultiplier={1.15}
                    style={[{ color: a.inchiostro }, numero && stili.numero, numero && piccolo && stili.numeroPiccolo]}>
                    {testo}
                  </Testo>
                )}
              </View>
            </LinearGradient>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const SPESSORE = 5;

const stili = StyleSheet.create({
  spazio: { flex: 1 },
  spessore: { flex: 1, borderRadius: raggio.tasto },
  // Il filo di luce spunta da sotto la faccia, che sta poco più in basso: un bordo solo in alto, su Android, non segue gli angoli.
  luce: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%', borderTopLeftRadius: raggio.tasto, borderTopRightRadius: raggio.tasto },
  faccia: { flex: 1, borderRadius: raggio.tasto, marginTop: 1.5 },
  contenuto: { flex: 1, flexDirection: 'row', gap: spazi.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spazi.xs },
  numero: { fontFamily: caratteri.punteggio, fontSize: 33, lineHeight: 40 },
  numeroPiccolo: { fontSize: 25, lineHeight: 32 },
});
