import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { colori, caratteri, coloriGiocatori, raggio, spazi } from '@/ui/tema';
import { Festa, type LivelloFesta } from './Festa';
import { useEffetti } from './effetti';

/** Ogni festa con un punteggio di esempio. */
const ESEMPI: { livello: LivelloFesta; punteggio: number; nome: string }[] = [
  { livello: '90', punteggio: 95, nome: '90+ (lavagna)' },
  { livello: '120', punteggio: 125, nome: '120+' },
  { livello: '140', punteggio: 140, nome: '140+' },
  { livello: '160', punteggio: 165, nome: '160+ (aletta)' },
  { livello: '180', punteggio: 180, nome: '180' },
  { livello: 'co70', punteggio: 76, nome: 'Chiusura 70+' },
  { livello: 'co90', punteggio: 96, nome: 'Chiusura 90+' },
  { livello: 'co100', punteggio: 116, nome: 'Chiusura 100+' },
  { livello: 'co120', punteggio: 141, nome: 'Chiusura 120+' },
  { livello: 'bigfish', punteggio: 170, nome: 'Big Fish' },
];

/** Schermata di prova: fa partire ogni animazione con un tocco. */
export default function AnteprimaFeste() {
  const { livello } = useLocalSearchParams<{ livello?: string }>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; n: number } | null>(null);
  const effetti = useEffetti();
  const colore = coloriGiocatori[0];

  const avvia = (l: LivelloFesta) => {
    const e = ESEMPI.find((x) => x.livello === l);
    if (!e) return;
    setFesta({ livello: e.livello, punteggio: e.punteggio, n: Date.now() });
    effetti(e.livello);
  };

  useEffect(() => {
    if (livello) {
      const t = setTimeout(() => avvia(livello as LivelloFesta), 300);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livello]);

  return (
    <View style={stili.schermo}>
      <Stack.Screen options={{ title: 'ANIMAZIONI' }} />
      <ScrollView contentContainerStyle={stili.lista}>
        {ESEMPI.map((e) => (
          <Pressable key={e.livello} accessibilityRole="button" accessibilityLabel={e.livello} onPress={() => avvia(e.livello)} style={({ pressed }) => [stili.voce, { borderColor: colore }, pressed && { backgroundColor: colore }]}>
            <Text style={stili.voceTesto}>{e.nome}</Text>
            <Text style={stili.voceNumero}>{e.punteggio}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={colore} onFine={() => setFesta(null)} />}
    </View>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  lista: { padding: spazi.l, gap: spazi.s },
  voce: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 2, borderRadius: raggio.bottone, paddingHorizontal: spazi.l, paddingVertical: spazi.m },
  voceTesto: { fontFamily: caratteri.titolo, fontSize: 26, color: colori.testo },
  voceNumero: { fontFamily: caratteri.numero, fontSize: 26, color: colori.testoTenue },
});
