import { Pressable, StyleSheet, View } from 'react-native';
import { Gruppo } from './Schermata';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props<T extends string | number> = {
  titolo: string;
  opzioni: readonly T[];
  valore: T;
  scegli: (v: T) => void;
  etichetta?: (v: T) => string;
  /** Quante voci per riga, tutte uguali. Se manca, ognuna è larga quanto il suo testo. */
  perRiga?: number;
};

export function Scelta<T extends string | number>({ titolo, opzioni, valore, scegli, etichetta = String, perRiga }: Props<T>) {
  return (
    <Gruppo titolo={titolo}>
      <View style={s.riga}>
        {opzioni.map((v) => (
          <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === valore }}
            onPress={() => scegli(v)} style={({ pressed }) => [s.voce, !!perRiga && { flexBasis: `${Math.floor(100 / perRiga) - 3}%` as const }, v === valore && s.attiva, pressed && s.premuta]}>
            <Testo variante="bottone" colore={v === valore ? 'suSecondario' : 'testo'}>{etichetta(v)}</Testo>
          </Pressable>
        ))}
      </View>
    </Gruppo>
  );
}

const s = StyleSheet.create({
  riga: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  voce: {
    minHeight: misure.bottone, borderRadius: raggio.bottone, paddingHorizontal: spazi.s, flexGrow: 1, flexBasis: 'auto', minWidth: misure.tocco,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colori.superficieAlta,
  },
  attiva: { backgroundColor: colori.secondario },
  premuta: { opacity: 0.7 },
});
