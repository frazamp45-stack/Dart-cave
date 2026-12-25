import type { PropsWithChildren } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { colori, raggio, spazi } from './tema';
import { Testo } from './Testo';

/** Finestra sopra la schermata: titolo, una riga di spiegazione e i tasti. */
export function Dialogo({ titolo, testo, onChiudi, children }: PropsWithChildren<{ titolo: string; testo?: string; onChiudi: () => void }>) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onChiudi}>
      <View style={stili.velo}>
        <View style={stili.scheda}>
          <View style={stili.testi}>
            <Testo variante="titolo" style={stili.centro}>{titolo}</Testo>
            {!!testo && <Testo colore="testoTenue" style={stili.centro}>{testo}</Testo>}
          </View>
          <View style={stili.tasti}>{children}</View>
        </View>
      </View>
    </Modal>
  );
}

const stili = StyleSheet.create({
  velo: { flex: 1, backgroundColor: '#000000B3', justifyContent: 'center', padding: spazi.m },
  scheda: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, paddingTop: spazi.l, gap: spazi.l, maxWidth: 480, width: '100%', alignSelf: 'center' },
  testi: { gap: spazi.s },
  tasti: { gap: spazi.s },
  centro: { textAlign: 'center' },
});
