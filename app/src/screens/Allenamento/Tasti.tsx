import type { Freccetta, Moltiplicatore, Obiettivo } from '@dartcave/core';
import { StyleSheet, View } from 'react-native';
import { TastoRilievo } from '@/ui/TastoRilievo';
import { spazi } from '@/ui/tema';
import { eSpicchioNero } from '../Gioco/Bersaglio';

interface Props {
  obiettivo: Extract<Obiettivo, { tipo: 'numero' | 'doppio' }>;
  /** Singolo, doppio e triplo valgono diverso: si dice quale. Altrimenti basta «Preso». */
  conAnelli: boolean;
  inMano: number;
  onTira: (f: Freccetta[]) => void;
  onAnnulla: () => void;
  puoAnnullare: boolean;
}

const FUORI: Freccetta = { settore: 0, moltiplicatore: 1 };
const NOMI = ['Singolo', 'Doppio', 'Triplo'];

/** Quando si tira a una cosa sola bastano pochi tasti grandi, con i colori veri di quello spicchio. */
export function Tasti({ obiettivo: { tipo, settore }, conAnelli, inMano, onTira, onAnnulla, puoAnnullare }: Props) {
  const nero = eSpicchioNero(settore);
  const anello = settore === 25 ? 'rosso' : nero ? 'rosso' : 'verde';
  const spicchio = settore === 25 ? 'verde' : nero ? 'scuro' : 'chiaro';
  const preso = (moltiplicatore: Moltiplicatore, testo: string) => (
    <TastoRilievo key={testo} testo={testo} aspetto={moltiplicatore === 1 ? spicchio : anello} onPress={() => onTira([{ settore, moltiplicatore }])} />
  );
  const restano = 3 - inMano;
  return (
    <View style={s.tasti}>
      <View style={[s.riga, s.alta]}>
        {tipo === 'doppio' ? preso(2, settore === 25 ? 'Bull preso' : `Doppio ${settore} preso`)
          : !conAnelli ? preso(1, `${settore === 25 ? 'Bull' : settore} preso`)
            : settore === 25 ? [preso(1, 'Esterno 25'), preso(2, 'Bull 50')]
              : ([1, 2, 3] as const).map((m) => preso(m, NOMI[m - 1]))}
      </View>
      <View style={[s.riga, s.bassa]}>
        <TastoRilievo testo="Annulla" onPress={onAnnulla} disabilitato={!puoAnnullare} />
        <TastoRilievo testo="Mancato" onPress={() => onTira([FUORI])} />
        {restano > 1 && <TastoRilievo testo={`Mancato ×${restano}`} onPress={() => onTira(Array(restano).fill(FUORI))} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tasti: { gap: spazi.s },
  riga: { flexDirection: 'row', gap: spazi.s },
  alta: { height: 120 },
  bassa: { height: 72 },
});
