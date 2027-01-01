import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Bottone } from '@/ui/Bottone';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { colori, misure, raggio, spazi } from '@/ui/tema';
import { nomePeriodo, nomePunteggio, punteggi, type Periodo, type Punteggio } from './filtri';

type Props = {
  periodo: Periodo;
  periodi: Periodo[];
  scegliPeriodo: (p: Periodo) => void;
  punteggio: Punteggio;
  scegliPunteggio: (p: Punteggio) => void;
  /** Chi si può guardare, se si può cambiare. */
  giocatori?: { id: string; nome: string }[];
  giocatore?: string;
  scegliGiocatore?: (id: string) => void;
};

/** Tutti i filtri in un tasto solo, che dice cosa si sta guardando. */
export function TastoFiltri({ periodo, periodi, scegliPeriodo, punteggio, scegliPunteggio, giocatori = [], giocatore = '', scegliGiocatore }: Props) {
  const [aperti, apri] = useState(false);
  const chiudi = () => apri(false);
  const chi = giocatori.length > 1 ? giocatori : [];
  const nome = (id: string) => chi.find((g) => g.id === id)?.nome;
  const scritta = [nome(giocatore), nomePeriodo(periodo), punteggio !== 'tutti' && nomePunteggio(punteggio)].filter(Boolean).join(' · ');
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Filtri: ${scritta}`} accessibilityState={{ expanded: aperti }}
        onPress={() => apri(true)} style={({ pressed }) => [stili.tasto, pressed && stili.premuto]}>
        <Feather accessible={false} name="sliders" size={18} color={colori.testoTenue} />
        <Testo variante="bottone" numberOfLines={1} style={stili.testo}>{scritta}</Testo>
        <Feather accessible={false} name="chevron-down" size={18} color={colori.testoTenue} />
      </Pressable>
      <Modal visible={aperti} transparent animationType="fade" onRequestClose={chiudi}>
        <Pressable accessibilityLabel="Chiudi" onPress={chiudi} style={stili.velo}>
          <View style={stili.finestra} onStartShouldSetResponder={() => true}>
            <ScrollView contentContainerStyle={stili.voci}>
              {chi.length > 0 && <Scelta titolo="Giocatore" opzioni={chi.map((g) => g.id)} valore={giocatore} scegli={(v) => scegliGiocatore?.(v)} etichetta={(v) => nome(v)!} perRiga={2} />}
              <Scelta titolo="Periodo" opzioni={periodi.includes(periodo) ? periodi : [periodo, ...periodi]} valore={periodo} scegli={scegliPeriodo} etichetta={nomePeriodo} perRiga={2} />
              <Scelta<Punteggio> titolo="Si partiva da" opzioni={punteggi} valore={punteggio} scegli={scegliPunteggio} etichetta={nomePunteggio} perRiga={4} />
            </ScrollView>
            <Bottone testo="Fatto" onPress={chiudi} />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const stili = StyleSheet.create({
  tasto: {
    minHeight: misure.tocco, flexDirection: 'row', alignItems: 'center', gap: spazi.s,
    borderRadius: raggio.bottone, paddingHorizontal: spazi.m, backgroundColor: colori.superficieAlta,
  },
  testo: { flex: 1 },
  velo: { flex: 1, backgroundColor: '#000000B3', justifyContent: 'center', padding: spazi.m },
  finestra: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.m, maxWidth: 480, maxHeight: '85%', width: '100%', alignSelf: 'center' },
  voci: { gap: spazi.m },
  premuto: { opacity: 0.7 },
});
