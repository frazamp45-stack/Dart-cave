import { Pressable, StyleSheet, View } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props<T extends string> = {
  opzioni: readonly T[];
  valore: T;
  scegli: (v: T) => void;
  /** Quante cose ci sono da vedere in una scheda. */
  numeri?: Partial<Record<T, number>>;
};

/** Le schede di una schermata, tutte sulla stessa riga. */
export function Linguette<T extends string>({ opzioni, valore, scegli, numeri }: Props<T>) {
  return (
    <View accessibilityRole="tablist" style={stili.riga}>
      {opzioni.map((v) => {
        const numero = numeri?.[v] ?? 0;
        return (
          <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: v === valore }}
            accessibilityLabel={numero ? `${v}, ${numero} da vedere` : v}
            onPress={() => scegli(v)} style={[stili.voce, v === valore && stili.attiva]}>
            <Testo variante="bottone" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}
              colore={v === valore ? 'suSecondario' : 'testo'}>{v}</Testo>
            {numero > 0 && <View style={stili.numero}><Testo variante="etichetta" colore="suPrimario">{numero}</Testo></View>}
          </Pressable>
        );
      })}
    </View>
  );
}

const stili = StyleSheet.create({
  riga: { flexDirection: 'row', backgroundColor: colori.superficie, borderRadius: raggio.bottone, padding: 2 },
  voce: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', gap: spazi.s, minHeight: misure.tocco, paddingHorizontal: spazi.s, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.bottone },
  attiva: { backgroundColor: colori.secondario },
  numero: { backgroundColor: colori.rosso, borderRadius: raggio.bottone, minWidth: 24, paddingHorizontal: spazi.xs, alignItems: 'center' },
});
