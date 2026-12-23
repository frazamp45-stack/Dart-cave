import { Pressable, StyleSheet, View } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props<T extends string | number> = {
  titolo: string;
  opzioni: readonly T[];
  valore: T;
  scegli: (v: T) => void;
  etichetta?: (v: T) => string;
};

export function Scelta<T extends string | number>({ titolo, opzioni, valore, scegli, etichetta = String }: Props<T>) {
  return (
    <View style={s.gruppo}>
      <Testo variante="etichetta" colore="testoTenue">{titolo}</Testo>
      <View style={s.riga}>
        {opzioni.map((v) => (
          <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === valore }}
            onPress={() => scegli(v)} style={[s.voce, v === valore && s.attiva]}>
            <Testo variante="bottone" colore={v === valore ? 'testoSuChiaro' : 'testo'}>{etichetta(v)}</Testo>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  gruppo: { gap: spazi.s },
  riga: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  voce: {
    minHeight: misure.tocco, borderRadius: raggio.icona, padding: spazi.sm, flexGrow: 1,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colori.superficieAlta,
  },
  attiva: { backgroundColor: colori.primario },
});
