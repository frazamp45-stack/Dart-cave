import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import type { Freccetta } from '@dartcave/core';
import { colori, caratteri, coloriGiocatori, raggio, spazi } from '@/ui/tema';
import { Festa, type LivelloFesta } from './Festa';
import { useEffetti } from './effetti';

const T = (settore: Freccetta['settore']): Freccetta => ({ settore, moltiplicatore: 3 });
const D = (settore: Freccetta['settore']): Freccetta => ({ settore, moltiplicatore: 2 });

/** Ogni festa con un punteggio di esempio, nell'ordine della scala (dalla più piccola). */
const ESEMPI: { livello: LivelloFesta; punteggio: number; nome: string; freccette?: Freccetta[] }[] = [
  { livello: '90', punteggio: 95, nome: '1 · Punteggio 90+' },
  { livello: '120', punteggio: 125, nome: '2 · Punteggio 120+' },
  { livello: 'co70', punteggio: 76, nome: '3 · Chiusura 70+', freccette: [T(20), D(8)] },
  { livello: '140', punteggio: 140, nome: '4 · Punteggio 140+' },
  { livello: 'co90', punteggio: 96, nome: '5 · Chiusura 90+', freccette: [T(20), D(18)] },
  { livello: '160', punteggio: 165, nome: '6 · Punteggio 160+' },
  { livello: 'co100', punteggio: 116, nome: '7 · Chiusura 100+', freccette: [T(20), T(16), D(4)] },
  { livello: 'co120', punteggio: 141, nome: '8 · Chiusura 120+', freccette: [T(20), T(19), D(12)] },
  { livello: '180', punteggio: 180, nome: '9 · 180' },
  { livello: 'bigfish', punteggio: 170, nome: '10 · Big Fish' },
];

/** Schermata di prova: fa partire ogni animazione con un tocco. */
export default function AnteprimaFeste() {
  const { livello } = useLocalSearchParams<{ livello?: string }>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; freccette?: Freccetta[]; n: number } | null>(null);
  const effetti = useEffetti();
  const colore = coloriGiocatori[0];

  const avvia = (l: LivelloFesta) => {
    const e = ESEMPI.find((x) => x.livello === l);
    if (!e) return;
    setFesta({ livello: e.livello, punteggio: e.punteggio, freccette: e.freccette, n: Date.now() });
    effetti(e.livello);
  };

  useEffect(() => {
    if (livello) {
      const t = setTimeout(() => avvia(livello as LivelloFesta), 900);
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
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={colore} freccette={festa.freccette} onFine={() => setFesta(null)} />}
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
