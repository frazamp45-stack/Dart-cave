import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { etichettaFreccetta, type Freccetta, type Moltiplicatore, type Settore } from '@dartcave/core';
import { colori, raggio, spazi } from '@/ui/tema';
import { Tasto } from './Tasto';

interface Props {
  freccette: Freccetta[];
  onFreccetta: (f: Freccetta) => void;
  onAnnulla: () => void;
}

const NUMERI: Settore[][] = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
  [16, 17, 18, 19, 20],
];

/** Inserimento freccetta per freccetta. */
export function TastierinoFreccette({ freccette, onFreccetta, onAnnulla }: Props) {
  const [molt, setMolt] = useState<Moltiplicatore>(1);
  const tira = (settore: Settore) => {
    onFreccetta({ settore, moltiplicatore: settore === 0 ? 1 : molt });
    setMolt(1);
  };
  return (
    <View style={stili.contenitore}>
      <View style={stili.slot}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={stili.casella}>
            <Text style={stili.casellaTesto}>{freccette[i] ? etichettaFreccetta(freccette[i]) : '–'}</Text>
          </View>
        ))}
      </View>
      <View style={stili.riga}>
        <Tasto testo="DOPPIO" piccolo tipo={molt === 2 ? 'attivo' : 'secondario'} onPress={() => setMolt(molt === 2 ? 1 : 2)} />
        <Tasto testo="TRIPLO" piccolo tipo={molt === 3 ? 'attivo' : 'secondario'} onPress={() => setMolt(molt === 3 ? 1 : 3)} />
      </View>
      {NUMERI.map((r) => (
        <View key={r[0]} style={stili.riga}>
          {r.map((n) => (
            <Tasto key={n} testo={String(n)} piccolo onPress={() => tira(n)} />
          ))}
        </View>
      ))}
      <View style={stili.riga}>
        <Tasto testo="ANNULLA" piccolo tipo="secondario" onPress={onAnnulla} />
        <Tasto testo="MISS" piccolo onPress={() => tira(0)} />
        <Tasto testo="25" piccolo disabilitato={molt === 3} onPress={() => tira(25)} />
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  contenitore: { gap: spazi.s },
  slot: { flexDirection: 'row', gap: spazi.s },
  casella: { flex: 1, minHeight: 44, borderRadius: raggio.card / 2, backgroundColor: colori.superficie, alignItems: 'center', justifyContent: 'center' },
  casellaTesto: { color: colori.testo, fontSize: 20, fontWeight: '700' },
  riga: { flexDirection: 'row', gap: spazi.s },
});
