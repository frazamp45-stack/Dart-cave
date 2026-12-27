import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Freccetta } from '@dartcave/core';
import { caratteri, colori, spazi, suScuro, tipografia } from '@/ui/tema';
import { Anello, Coriandoli, CoriandoliRitardati, Lancio, percorsoDi, Stelle, tempoLancio } from './Festa';

export interface DatiVittoria {
  nome: string;
  colore: string;
  /** Il risultato e la chiusura, es. «Vince 3 - 1 · Chiusura 40». */
  dettaglio: string;
  /** L'ultimo turno. Se la chiusura ha già avuto la sua festa le freccette non si rifanno vedere. */
  chiusura?: { punteggio: number; freccette?: Freccetta[]; numeroFreccette: 1 | 2 | 3 };
}

/** Quanto resta il nome del vincitore. */
const DURATA_NOME = 3400;

/**
 * Partita vinta: la freccetta decisiva arriva sul doppio, poi i complimenti al
 * vincitore a tutto schermo. Un tocco porta subito al riepilogo.
 */
export function Vittoria({ nome, colore, dettaglio, chiusura, onFine }: DatiVittoria & { onFine: () => void }) {
  const percorso = chiusura ? percorsoDi(chiusura.punteggio, true, chiusura.freccette, chiusura.numeroFreccette) : [];
  const lancio = percorso.length ? tempoLancio(percorso.length) + 350 : 0;
  const [nomeVisibile, mostraNome] = useState(lancio === 0);
  const fine = useRef(onFine);
  useEffect(() => { fine.current = onFine; });
  useEffect(() => {
    const nomi = setTimeout(() => mostraNome(true), lancio);
    const via = setTimeout(() => fine.current(), lancio + DURATA_NOME);
    return () => {
      clearTimeout(nomi);
      clearTimeout(via);
    };
  }, [lancio]);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Complimenti ${nome}! ${dettaglio}`} accessibilityHint="Tocca per il riepilogo" style={StyleSheet.absoluteFill} onPress={() => fine.current()}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {percorso.length > 0 && <Lancio colore={colore} freccette={percorso} evidenzia={percorso.slice(-1)} coloreEvidenza={colore} sparisceDopo={lancio + 200} />}
        {nomeVisibile && <Nome nome={nome} colore={colore} dettaglio={dettaglio} />}
      </View>
    </Pressable>
  );
}

function Nome({ nome, colore, dettaglio }: Pick<DatiVittoria, 'nome' | 'colore' | 'dettaglio'>) {
  const { width } = useWindowDimensions();
  const velo = useRef(new Animated.Value(0)).current;
  const arrivo = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(velo, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    Animated.spring(arrivo, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
  }, [velo, arrivo]);
  const corpo = Math.min(120, Math.floor((Math.min(width, 640) - spazi.l * 2) / (Math.max(3, nome.length) * 0.5)));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, stili.velo, { opacity: velo }]}>
      <Anello colore={colore} ritardo={0} />
      <Anello colore={colore} ritardo={260} />
      <Stelle quante={44} colore={colore} raggio={300} />
      <Coriandoli colore={colore} quanti={60} />
      <CoriandoliRitardati colore={colore} quanti={60} ritardo={1200} />
      <Animated.View style={[stili.testi, { transform: [{ scale: arrivo.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }]}>
        <Text style={stili.vince}>Complimenti</Text>
        <Text numberOfLines={1} style={[stili.nome, { color: suScuro(colore), fontSize: corpo, lineHeight: Math.round(corpo * 1.35) }]}>{nome}!</Text>
        <Text style={stili.dettaglio}>{dettaglio}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const stili = StyleSheet.create({
  velo: { backgroundColor: colori.sfondo + 'F2', alignItems: 'center', justifyContent: 'center' },
  testi: { alignItems: 'center', paddingHorizontal: spazi.l },
  vince: { ...tipografia.titolo, color: colori.testo },
  nome: { fontFamily: caratteri.punteggio, textAlign: 'center' },
  dettaglio: { ...tipografia.sottotitolo, color: colori.testo, textAlign: 'center' },
});
