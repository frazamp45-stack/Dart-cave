import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { colori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';

export interface GiocatoreChiInizia {
  id: string;
  nome: string;
  colore: string;
}

interface Props {
  giocatori: GiocatoreChiInizia[];
  /** Chi inizierebbe senza scegliere (l'ordine della partita). */
  iniziaId: string;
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
 * scelta. SALTA lascia l'ordine della partita.
 */
export function ChiInizia({ giocatori, iniziaId, onScelta, onEsci }: Props) {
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
    <SafeAreaView style={stili.schermo}>
      <View style={stili.colonna}>
        <Pressable onPress={onEsci} hitSlop={12} style={stili.esci} accessibilityRole="button" aria-label="ESCI">
          <Text style={stili.indietroTesto}>‹ ESCI</Text>
        </Pressable>
        <Text style={stili.titolo}>CHI TIRA PER PRIMO?</Text>

        {fase.tipo === 'menu' && (
          <View style={stili.voci}>
            <Voce titolo="TIRO AL BULL" testo="Una freccetta a testa al centro: chi va più vicino inizia." icona={<Bull dimensione={56} />} onPress={() => setFase({ tipo: 'elenco', modo: 'bull' })} etichetta="BULL" />
            <Voce
              titolo={giocatori.length === 2 ? 'LANCIO DELLA MONETA' : 'SORTEGGIO'}
              testo="Decide la fortuna."
              icona={<MonetaIcona colori={giocatori.map((g) => g.colore)} />}
              onPress={() => setFase({ tipo: 'sorte' })}
              etichetta="SORTE"
            />
            <Voce titolo="SCELGO IO" testo="Tocca chi inizia." icona={<Text style={stili.iconaTesto}>☝</Text>} onPress={() => setFase({ tipo: 'elenco', modo: 'scelta' })} etichetta="SCELTA" />
          </View>
        )}

        {fase.tipo === 'elenco' && (
          <View style={stili.voci}>
            {fase.modo === 'bull' && (
              <View style={stili.bullGrande}>
                <Bull dimensione={150} />
              </View>
            )}
            <Text style={stili.domanda}>{fase.modo === 'bull' ? 'Chi è andato più vicino al centro?' : 'Chi inizia?'}</Text>
            {giocatori.map((g) => (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                aria-label={`INIZIA-${g.nome}`}
                onPress={() => risultato(g.id, fase.modo)}
                style={({ pressed }) => [stili.giocatore, { backgroundColor: g.colore, opacity: pressed ? 0.8 : 1 }]}
              >
                <Text style={[stili.giocatoreNome, { color: testoSu(g.colore) }]} numberOfLines={1} adjustsFontSizeToFit>
                  {g.nome.toUpperCase()}
                </Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setFase({ tipo: 'menu' })} style={stili.indietro} accessibilityRole="button">
              <Text style={stili.indietroTesto}>‹ INDIETRO</Text>
            </Pressable>
          </View>
        )}

        {fase.tipo === 'sorte' &&
          (giocatori.length === 2 ? (
            <Moneta giocatori={giocatori as [GiocatoreChiInizia, GiocatoreChiInizia]} onFine={(id) => risultato(id, 'sorte')} />
          ) : (
            <Sorteggio giocatori={giocatori} onFine={(id) => risultato(id, 'sorte')} />
          ))}

        {fase.tipo === 'menu' && (
          <Pressable onPress={() => onScelta(predefinito.id)} style={stili.salta} accessibilityRole="button" aria-label="SALTA">
            <Text style={stili.saltaTesto}>SALTA · INIZIA {predefinito.nome.toUpperCase()}</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function Voce({ titolo, testo, icona, onPress, etichetta }: { titolo: string; testo: string; icona: React.ReactNode; onPress: () => void; etichetta: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" aria-label={etichetta} style={({ pressed }) => [stili.voce, pressed && { backgroundColor: colori.superficieAlta }]}>
      <View style={stili.icona}>{icona}</View>
      <View style={{ flex: 1 }}>
        <Text style={stili.voceTitolo}>{titolo}</Text>
        <Text style={stili.voceTesto}>{testo}</Text>
      </View>
    </Pressable>
  );
}

function Bull({ dimensione }: { dimensione: number }) {
  const r = dimensione / 2;
  return (
    <Svg width={dimensione} height={dimensione}>
      <Circle cx={r} cy={r} r={r - 1} fill="#1A1A1A" stroke="#C9C2B0" strokeWidth={2} />
      <Circle cx={r} cy={r} r={r * 0.72} fill="#EFE6CF" />
      <Circle cx={r} cy={r} r={r * 0.5} fill="#1A1A1A" />
      <Circle cx={r} cy={r} r={r * 0.3} fill="#1F9E5A" />
      <Circle cx={r} cy={r} r={r * 0.14} fill="#E23B3B" />
    </Svg>
  );
}

function MonetaIcona({ colori: c }: { colori: string[] }) {
  return (
    <View style={[stili.monetaIcona, { backgroundColor: c[0] ?? colori.primario, borderColor: c[1] ?? colori.secondario }]}>
      <Text style={stili.monetaIconaTesto}>?</Text>
    </View>
  );
}

const MEZZI_GIRI = 11;

/** Moneta con le due facce dei colori dei giocatori: gira, sale, ricade. */
function Moneta({ giocatori, onFine }: { giocatori: [GiocatoreChiInizia, GiocatoreChiInizia]; onFine: (id: string) => void }) {
  // Pari = faccia del primo giocatore, dispari = del secondo.
  const [vincitore] = useState(() => (Math.random() < 0.5 ? 0 : 1));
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
    <Animated.View style={[stili.faccia, { backgroundColor: g.colore, opacity: op }]}>
      <Text style={[stili.facciaIniziale, { color: testoSu(g.colore) }]}>{g.nome.slice(0, 1).toUpperCase()}</Text>
      <Text style={[stili.facciaNome, { color: testoSu(g.colore) }]} numberOfLines={1} adjustsFontSizeToFit>
        {g.nome.toUpperCase()}
      </Text>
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
            k === attuale ? { backgroundColor: g.colore, transform: [{ scale: 1.06 }] } : { backgroundColor: colori.superficie, opacity: 0.6 },
          ]}
        >
          <Text style={[stili.giocatoreNome, { color: k === attuale ? testoSu(g.colore) : colori.testoTenue }]} numberOfLines={1} adjustsFontSizeToFit>
            {g.nome.toUpperCase()}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Risultato({ giocatore, spiegazione, onAvanti, onRifai }: { giocatore: GiocatoreChiInizia; spiegazione: string; onAvanti: () => void; onRifai: () => void }) {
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
          <Text style={[stili.risultatoSopra, { color: testo }]}>INIZIA</Text>
          <Text style={[stili.risultatoNome, { color: testo, fontSize: giocatore.nome.length <= 7 ? 96 : giocatore.nome.length <= 10 ? 72 : 54 }]} numberOfLines={1} adjustsFontSizeToFit>
            {giocatore.nome.toUpperCase()}
          </Text>
          <Text style={[stili.risultatoSotto, { color: testo }]}>{spiegazione}</Text>
        </Animated.View>
        <View style={{ gap: spazi.s }}>
          <Pressable onPress={onAvanti} style={stili.avanti} accessibilityRole="button" aria-label="AVANTI">
            <Text style={stili.avantiTesto}>AVANTI</Text>
          </Pressable>
          <Pressable onPress={onRifai} style={stili.rifai} accessibilityRole="button" aria-label="RIFAI">
            <Text style={[stili.rifaiTesto, { color: testo }]}>RIFAI</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: spazi.l, gap: spazi.l },
  titolo: { fontFamily: caratteri.titolo, fontSize: 46, color: colori.primario, textAlign: 'center' },
  esci: { alignSelf: 'flex-start', paddingVertical: spazi.s },
  voci: { gap: spazi.sm, flex: 1 },
  voce: { flexDirection: 'row', alignItems: 'center', gap: spazi.m, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, borderWidth: 1, borderColor: colori.linea },
  icona: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  iconaTesto: { fontSize: 44, color: colori.testo },
  voceTitolo: { fontFamily: caratteri.titolo, fontSize: 28, color: colori.testo },
  voceTesto: { fontSize: 15, color: colori.testoTenue, marginTop: 2 },
  monetaIcona: { width: 54, height: 54, borderRadius: 27, borderWidth: 5, alignItems: 'center', justifyContent: 'center' },
  monetaIconaTesto: { fontFamily: caratteri.titolo, fontSize: 30, color: '#FFFFFF' },
  bullGrande: { alignItems: 'center', marginVertical: spazi.s },
  domanda: { fontFamily: caratteri.medio, fontSize: 24, color: colori.testo, textAlign: 'center', marginBottom: spazi.s },
  giocatore: { height: 72, borderRadius: raggio.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spazi.l },
  giocatoreNome: { fontFamily: caratteri.titolo, fontSize: 38 },
  indietro: { alignSelf: 'center', padding: spazi.m },
  indietroTesto: { fontFamily: caratteri.medio, fontSize: 20, color: colori.testoTenue },
  salta: { alignSelf: 'center', paddingVertical: spazi.m, paddingHorizontal: spazi.l, borderRadius: raggio.bottone, borderWidth: 1, borderColor: colori.linea },
  saltaTesto: { fontFamily: caratteri.medio, fontSize: 18, color: colori.testoTenue, letterSpacing: 1 },
  sorte: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  moneta: { width: 220, height: 220 },
  faccia: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 110, borderWidth: 8, borderColor: '#00000033', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  facciaIniziale: { fontFamily: caratteri.titolo, fontSize: 96, lineHeight: 100 },
  facciaNome: { fontFamily: caratteri.titolo, fontSize: 22 },
  ombra: { width: 160, height: 18, borderRadius: 9, backgroundColor: '#00000066', marginTop: spazi.l },
  risultatoSopra: { fontFamily: caratteri.medio, fontSize: 26, letterSpacing: 6 },
  risultatoNome: { fontFamily: caratteri.titolo, fontSize: 96, width: '100%', textAlign: 'center' },
  risultatoSotto: { fontFamily: caratteri.medio, fontSize: 22, opacity: 0.85 },
  avanti: { backgroundColor: '#FFFFFF', borderRadius: raggio.bottone, height: 64, alignItems: 'center', justifyContent: 'center' },
  avantiTesto: { fontFamily: caratteri.titolo, fontSize: 30, color: colori.testoSuChiaro },
  rifai: { alignSelf: 'center', padding: spazi.m },
  rifaiTesto: { fontFamily: caratteri.medio, fontSize: 20, opacity: 0.85 },
});
