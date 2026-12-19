import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { colori, caratteri, raggio, spazi } from '@/ui/tema';
import { Tasto } from './Tasto';

export interface RispostaChiusura {
  freccetteLanciate?: 1 | 2 | 3;
  freccetteAlDoppio: number;
}

interface Props {
  /** true se il turno chiude il leg: si chiede anche quante freccette sono servite. */
  chiude: boolean;
  /** Minimo di freccette per quella chiusura. */
  minimo: 1 | 2 | 3;
  onRisposta: (r: RispostaChiusura) => void;
  onChiudi: () => void;
}

/**
 * Dopo un turno inserito come totale vicino alla chiusura, chiede quante
 * freccette sono andate al doppio (serve per la % di chiusura).
 */
export function DomandaChiusura({ chiude, minimo, onRisposta, onChiudi }: Props) {
  const [lanciate, setLanciate] = useState<1 | 2 | 3 | undefined>(chiude && minimo === 3 ? 3 : undefined);
  const chiediLanciate = chiude && minimo < 3 && lanciate === undefined;
  const massimoDoppio = chiude ? (lanciate ?? 3) : 3;
  return (
    <Modal transparent animationType="fade" onRequestClose={onChiudi}>
      <View style={stili.velo}>
        <View style={stili.scheda}>
          {chiediLanciate ? (
            <>
              <Text style={stili.titolo}>Con quale freccetta hai chiuso?</Text>
              <View style={stili.riga}>
                {([1, 2, 3] as const).filter((n) => n >= minimo).map((n) => (
                  <Tasto
                    key={n}
                    testo={`${n}ª`}
                    // Chiusa alla prima: per forza una sola freccetta al doppio.
                    onPress={() => (n === 1 ? onRisposta({ freccetteLanciate: 1, freccetteAlDoppio: 1 }) : setLanciate(n))}
                  />
                ))}
              </View>
            </>
          ) : (
            <>
              <Text style={stili.titolo}>Quante freccette al doppio?</Text>
              <View style={stili.riga}>
                {[0, 1, 2, 3]
                  .filter((n) => n <= massimoDoppio && (!chiude || n >= 1))
                  .map((n) => (
                    <Tasto key={n} testo={String(n)} onPress={() => onRisposta({ freccetteLanciate: chiude ? lanciate ?? 3 : undefined, freccetteAlDoppio: n })} />
                  ))}
              </View>
            </>
          )}
          <Tasto testo="Indietro" piccolo tipo="secondario" onPress={onChiudi} style={{ flex: 0 }} />
        </View>
      </View>
    </Modal>
  );
}

const stili = StyleSheet.create({
  velo: { flex: 1, backgroundColor: '#000a', justifyContent: 'center', padding: spazi.l },
  scheda: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.l, gap: spazi.m, maxWidth: 480, width: '100%', alignSelf: 'center' },
  titolo: { color: colori.testo, fontSize: 30, fontFamily: caratteri.titolo, textAlign: 'center' },
  riga: { flexDirection: 'row', gap: spazi.s },
});
