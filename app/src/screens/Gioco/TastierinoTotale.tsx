import { StyleSheet, Text, View } from 'react-native';
import { colori, spazi } from '@/ui/tema';
import { Tasto } from './Tasto';

interface Props {
  valore: string;
  onCambia: (v: string) => void;
  onInvia: () => void;
  onAnnulla: () => void;
  errore?: string;
}

/** Inserimento del totale del turno (es. 100). */
export function TastierinoTotale({ valore, onCambia, onInvia, onAnnulla, errore }: Props) {
  const aggiungi = (c: string) => {
    const nuovo = (valore + c).replace(/^0+(?=\d)/, '');
    if (Number(nuovo) <= 180) onCambia(nuovo);
  };
  const righe = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];
  return (
    <View style={stili.contenitore}>
      <Text style={[stili.display, errore && { color: colori.rosso, fontSize: 18 }]}>{errore ?? (valore || '0')}</Text>
      {righe.map((r) => (
        <View key={r[0]} style={stili.riga}>
          {r.map((c) => (
            <Tasto key={c} testo={c} onPress={() => aggiungi(c)} />
          ))}
        </View>
      ))}
      <View style={stili.riga}>
        <Tasto testo={valore ? '⌫' : 'ANNULLA'} piccolo={!valore} tipo="secondario" onPress={() => (valore ? onCambia(valore.slice(0, -1)) : onAnnulla())} />
        <Tasto testo="0" onPress={() => aggiungi('0')} />
        <Tasto testo="OK" tipo="primario" onPress={onInvia} />
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  contenitore: { gap: spazi.s },
  display: { color: colori.testo, fontSize: 40, fontWeight: '800', textAlign: 'center', minHeight: 48 },
  riga: { flexDirection: 'row', gap: spazi.s },
});
