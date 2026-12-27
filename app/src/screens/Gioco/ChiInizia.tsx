import { useEffect, useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Bottone } from '@/ui/Bottone';
import { CardAzione } from '@/ui/Card';
import { Testata } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { bersaglio, colori, contorno, raggio, spazi, testoSu } from '@/ui/tema';

export interface GiocatoreChiInizia {
  id: string;
  nome: string;
  colore: string;
}

interface Props {
  giocatori: GiocatoreChiInizia[];
  /** Chi inizia se si salta: già sorteggiato quando la partita è stata creata. */
  iniziaId: string;
  /** Contro un bot il tiro al bull non c'è: non ha una freccetta vera. */
  conBull?: boolean;
  onScelta: (giocatoreId: string) => void;
  onEsci: () => void;
}

type Modo = 'bull' | 'sorte' | 'scelta';
type Fase = { tipo: 'menu' } | { tipo: 'elenco'; modo: 'bull' | 'scelta' } | { tipo: 'sorte' } | { tipo: 'risultato'; id: string; modo: Modo };

const SPIEGAZIONE: Record<Modo, string> = {
  bull: 'Il più vicino al bull',
  sorte: 'Ha deciso la fortuna',
  scelta: 'Scelto da voi',
};

/**
 * "Chi tira per primo?": prima del prematch si decide chi inizia il primo
 * leg, con il tiro al bull, la moneta (o il sorteggio con 3+ giocatori) o a
 * scelta. SALTA tiene chi è uscito a sorte alla creazione.
 */
export function ChiInizia({ giocatori, iniziaId, conBull = true, onScelta, onEsci }: Props) {
  const [fase, setFase] = useState<Fase>({ tipo: 'menu' });
  const predefinito = giocatori.find((g) => g.id === iniziaId) ?? giocatori[0];

  const risultato = (id: string, modo: Modo) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setFase({ tipo: 'risultato', id, modo });
  };

  if (fase.tipo === 'risultato') {
    const g = giocatori.find((x) => x.id === fase.id)!;
    return <Risultato giocatore={g} spiegazione={SPIEGAZIONE[fase.modo]} onAvanti={() => onScelta(g.id)} onRifai={() => setFase({ tipo: 'menu' })} />;
  }

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Testata titolo="Chi tira per primo?" onIndietro={fase.tipo === 'menu' ? onEsci : () => setFase({ tipo: 'menu' })}
        etichettaIndietro={fase.tipo === 'menu' ? 'ESCI' : 'Indietro'} />
      <View style={stili.colonna}>
        {fase.tipo === 'menu' && (
          <View style={stili.voci}>
            {conBull && <CardAzione titolo="Tiro al bull" descrizione="Una freccetta a testa: chi va più vicino inizia." figura={<Bull dimensione={44} />}
              onPress={() => setFase({ tipo: 'elenco', modo: 'bull' })} accessibilityLabel="BULL" />}
            <CardAzione titolo={giocatori.length === 2 ? 'Lancio della moneta' : 'Sorteggio'} descrizione="Decide la fortuna."
              figura={<MonetaIcona colori={giocatori.map((g) => g.colore)} />} onPress={() => setFase({ tipo: 'sorte' })} accessibilityLabel="SORTE" />
            <CardAzione titolo="Scelgo io" descrizione="Tocca chi inizia." figura={<View style={stili.icona}><Feather name="user-check" size={26} color={colori.testo} /></View>}
              onPress={() => setFase({ tipo: 'elenco', modo: 'scelta' })} accessibilityLabel="SCELTA" />
          </View>
        )}

        {fase.tipo === 'elenco' && (
          <View style={stili.voci}>
            {fase.modo === 'bull' && (
              <View style={stili.bullGrande}>
                <Bull dimensione={150} />
              </View>
            )}
            <Testo style={stili.centro}>{fase.modo === 'bull' ? 'Chi è andato più vicino al centro?' : 'Chi inizia?'}</Testo>
            {giocatori.map((g) => (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                aria-label={`INIZIA-${g.nome}`}
                onPress={() => risultato(g.id, fase.modo)}
                style={({ pressed }) => [stili.giocatore, { backgroundColor: g.colore, opacity: pressed ? 0.7 : 1 }, contorno(g.colore)]}
              >
                <Testo variante="titolo" accessibilityRole="none" style={{ color: testoSu(g.colore) }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
              </Pressable>
            ))}
          </View>
        )}

        {fase.tipo === 'sorte' &&
          (giocatori.length === 2 ? (
            <Moneta giocatori={giocatori as [GiocatoreChiInizia, GiocatoreChiInizia]} onFine={(id) => risultato(id, 'sorte')} />
          ) : (
            <Sorteggio giocatori={giocatori} onFine={(id) => risultato(id, 'sorte')} />
          ))}

        {fase.tipo === 'menu' && (
          <Bottone testo={`Salta, inizia ${predefinito.nome}`} variante="neutro" onPress={() => onScelta(predefinito.id)} accessibilityLabel="SALTA" />
        )}
      </View>
    </SafeAreaView>
  );
}

export function Bull({ dimensione }: { dimensione: number }) {
  const r = dimensione / 2;
  return (
    <Svg width={dimensione} height={dimensione}>
      <Circle cx={r} cy={r} r={r - 1} fill={bersaglio.nero} stroke={colori.linea} strokeWidth={2} />
      <Circle cx={r} cy={r} r={r * 0.72} fill={bersaglio.crema} />
      <Circle cx={r} cy={r} r={r * 0.5} fill={bersaglio.nero} />
      <Circle cx={r} cy={r} r={r * 0.3} fill={bersaglio.verde} />
      <Circle cx={r} cy={r} r={r * 0.14} fill={bersaglio.rosso} />
    </Svg>
  );
}

export function MonetaIcona({ colori: c }: { colori: string[] }) {
  return (
    <View style={[stili.monetaIcona, { backgroundColor: c[0] ?? colori.primario, borderColor: c[1] ?? colori.secondario }]}>
      <Testo variante="titolo" accessibilityRole="none" style={{ color: testoSu(c[0] ?? colori.primario) }}>?</Testo>
    </View>
  );
}

const MEZZI_GIRI = 11;

/** Moneta con le due facce dei colori dei giocatori: gira, sale, ricade. `deciso`: online il sorteggio lo ha già fatto il server. */
export function Moneta({ giocatori, deciso, onFine }: { giocatori: [GiocatoreChiInizia, GiocatoreChiInizia]; deciso?: string; onFine: (id: string) => void }) {
  // Pari = faccia del primo giocatore, dispari = del secondo.
  const [vincitore] = useState(() => (deciso ? Number(giocatori[1].id === deciso) : Math.random() < 0.5 ? 0 : 1));
  // Numero di mezzi giri con la parità giusta per finire sulla faccia del vincitore.
  const totale = MEZZI_GIRI + ((MEZZI_GIRI + vincitore) % 2);
  const v = useRef(new Animated.Value(0)).current;
  const fine = useRef(onFine);
  fine.current = onFine;

  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const a = Animated.timing(v, { toValue: totale, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start(({ finished }) => {
      if (finished) setTimeout(() => fine.current(giocatori[vincitore].id), 600);
    });
    return () => a.stop();
  }, []);

  // Larghezza: 1 sulle facce, 0 di taglio. Faccia visibile: cambia quando è di taglio.
  const punti = Array.from({ length: totale * 2 + 1 }, (_, i) => i / 2);
  const scaleX = v.interpolate({ inputRange: punti, outputRange: punti.map((p) => (Number.isInteger(p) ? 1 : 0.04)) });
  const passi: number[] = [];
  const opacitaA: number[] = [];
  for (let k = 0; k <= totale; k++) {
    const a = k % 2 === 0 ? 1 : 0;
    if (k > 0) {
      passi.push(k - 0.5 + 0.001);
      opacitaA.push(a);
    }
    passi.push(k === totale ? k : k + 0.5);
    opacitaA.push(a);
  }
  const opA = v.interpolate({ inputRange: passi, outputRange: opacitaA });
  const opB = v.interpolate({ inputRange: passi, outputRange: opacitaA.map((x) => 1 - x) });
  const salto = v.interpolate({ inputRange: [0, totale * 0.45, totale], outputRange: [0, -200, 0], easing: Easing.inOut(Easing.quad) });

  const faccia = (g: GiocatoreChiInizia, op: Animated.AnimatedInterpolation<number>) => (
    <Animated.View style={[stili.faccia, { backgroundColor: g.colore, opacity: op }, contorno(g.colore)]}>
      <Testo variante="punteggio" style={{ color: testoSu(g.colore) }}>{g.nome.slice(0, 1).toUpperCase()}</Testo>
      <Testo variante="sottotitolo" style={{ color: testoSu(g.colore) }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
    </Animated.View>
  );

  return (
    <View style={stili.sorte}>
      <Animated.View style={[stili.moneta, { transform: [{ translateY: salto }, { scaleX }] }]}>
        {faccia(giocatori[0], opA)}
        {faccia(giocatori[1], opB)}
      </Animated.View>
      <View style={stili.ombra} />
    </View>
  );
}

/** Con 3 o più giocatori i nomi scorrono rallentando fino a fermarsi. */
function Sorteggio({ giocatori, onFine }: { giocatori: GiocatoreChiInizia[]; onFine: (id: string) => void }) {
  const [vincitore] = useState(() => Math.floor(Math.random() * giocatori.length));
  const passiTotali = giocatori.length * 4 + vincitore;
  const [i, setI] = useState(0);
  const fine = useRef(onFine);
  fine.current = onFine;

  useEffect(() => {
    if (i >= passiTotali) {
      const t = setTimeout(() => fine.current(giocatori[vincitore].id), 700);
      return () => clearTimeout(t);
    }
    // Da 60 ms a circa 380 ms tra un nome e l'altro.
    const attesa = 60 + 320 * Math.pow(i / passiTotali, 2.2);
    const t = setTimeout(() => {
      Haptics.selectionAsync().catch(() => {});
      setI((x) => x + 1);
    }, attesa);
    return () => clearTimeout(t);
  }, [i]);

  const attuale = i % giocatori.length;
  return (
    <View style={[stili.voci, { marginTop: spazi.l }]}>
      {giocatori.map((g, k) => (
        <View
          key={g.id}
          style={[
            stili.giocatore,
            k === attuale ? { backgroundColor: g.colore, transform: [{ scale: 1.03 }], ...contorno(g.colore) } : { backgroundColor: colori.superficie, opacity: 0.6 },
          ]}
        >
          <Testo variante="titolo" accessibilityRole="none" style={{ color: k === attuale ? testoSu(g.colore) : colori.testoTenue }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
        </View>
      ))}
    </View>
  );
}

export function Risultato({ giocatore, spiegazione, onAvanti, onRifai }: { giocatore: GiocatoreChiInizia; spiegazione: string; onAvanti: () => void; onRifai?: () => void }) {
  const entra = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entra, { toValue: 1, duration: 450, easing: Easing.back(1.6), useNativeDriver: true }).start();
  }, []);
  const testo = testoSu(giocatore.colore);
  return (
    <SafeAreaView style={[stili.schermo, { backgroundColor: giocatore.colore }]}>
      <View style={[stili.colonna, { justifyContent: 'space-between' }]}>
        <View />
        <Animated.View style={{ alignItems: 'center', gap: spazi.s, opacity: entra, transform: [{ scale: entra.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <Testo variante="sottotitolo" style={{ color: testo }}>Inizia</Testo>
          <Testo variante={giocatore.nome.length <= 9 ? 'punteggio' : 'enorme'} style={[stili.risultatoNome, { color: testo }]} numberOfLines={1} adjustsFontSizeToFit>{giocatore.nome}</Testo>
          <Testo style={{ color: testo }}>{spiegazione}</Testo>
        </Animated.View>
        <View style={{ gap: spazi.s }}>
          <Bottone testo="Avanti" variante="pieno" onPress={onAvanti} accessibilityLabel="AVANTI" />
          {onRifai && <Bottone testo="Rifai" variante="velato" onPress={onRifai} accessibilityLabel="RIFAI" />}
        </View>
      </View>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: spazi.m, paddingTop: spazi.s, paddingBottom: spazi.m, gap: spazi.m },
  voci: { gap: spazi.s, flex: 1 },
  centro: { textAlign: 'center' },
  icona: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  monetaIcona: { width: 44, height: 44, borderRadius: 22, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  bullGrande: { alignItems: 'center', marginVertical: spazi.m },
  giocatore: { height: 72, borderRadius: raggio.bottone, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spazi.l },
  sorte: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  moneta: { width: 220, height: 220 },
  faccia: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 110, borderWidth: 8, borderColor: '#00000033', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spazi.l },
  ombra: { width: 160, height: 18, borderRadius: 9, backgroundColor: '#00000066', marginTop: spazi.l },
  risultatoNome: { width: '100%', textAlign: 'center' },
});
