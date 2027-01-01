import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colori, misure, spazi } from './tema';
import { Testo } from './Testo';

type Props = PropsWithChildren<{
  /** I tasti principali: restano fermi in basso mentre il resto scorre. */
  azioni?: ReactNode;
  /** Al posto delle azioni, una barra larga quanto lo schermo. */
  barra?: ReactNode;
}>;

/** La testata gestisce già il margine superiore. */
export function Schermata({ children, azioni, barra }: Props) {
  const margini = useSafeAreaInsets();
  const lati = { paddingLeft: margini.left, paddingRight: margini.right };
  const sotto = azioni || barra;
  return (
    <View style={stili.sfondo}>
      <ScrollView style={stili.sfondo} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={[lati, { paddingBottom: sotto ? 0 : margini.bottom }]}>
        <View style={[stili.colonna, stili.contenuto]}>{children}</View>
      </ScrollView>
      {sotto && (
        <View style={[lati, { paddingBottom: margini.bottom }]}>
          {azioni ? <View style={[stili.colonna, stili.azioni]}>{azioni}</View> : barra}
        </View>
      )}
    </View>
  );
}

/** Etichetta e contenuto vicini tra loro. `azione` sta a destra dell'etichetta. */
export function Gruppo({ children, titolo, azione }: PropsWithChildren<{ titolo?: string; azione?: ReactNode }>) {
  return (
    <View style={stili.gruppo}>
      {titolo && (
        <View style={stili.titolo}>
          <Testo variante="etichetta" colore="testoTenue">{titolo}</Testo>
          {azione}
        </View>
      )}
      {children}
    </View>
  );
}

const stili = StyleSheet.create({
  sfondo: { flex: 1, backgroundColor: colori.sfondo },
  colonna: { width: '100%', maxWidth: misure.colonna, alignSelf: 'center', paddingHorizontal: spazi.m },
  contenuto: { paddingTop: spazi.s, paddingBottom: spazi.l, gap: spazi.m },
  azioni: { paddingVertical: spazi.m, gap: spazi.s },
  gruppo: { gap: spazi.s },
  titolo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spazi.s },
});
