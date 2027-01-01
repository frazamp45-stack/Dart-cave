import { useEffect, useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import type { DatiBot } from '@dartcave/core';
import type { Sponsor } from '@/sponsor';
import { Bottone } from '@/ui/Bottone';
import { CardAzione } from '@/ui/Card';
import { nomeBreve } from '@/bot/livelli';
import { FacciaBot } from '@/ui/FacciaBot';
import { FondoMaglia, Maglia, vestito } from '@/ui/Maglia';
import type { DatiMaglia } from '@/ui/maglie';
import { Cartellone } from '@/ui/Sponsor';
import { Testata } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { bersaglio, colori, contorno, raggio, secondoPer, spazi, testoSu } from '@/ui/tema';

export interface GiocatoreChiInizia {
  id: string;
  nome: string;
  soprannome?: string;
  colore: string;
  maglia?: DatiMaglia;
  sponsor?: Sponsor;
  /** Un bot non ha la maglia: si vede la sua faccia. */
  bot?: DatiBot;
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
              figura={<MonetaIcona giocatori={giocatori} />} onPress={() => setFase({ tipo: 'sorte' })} accessibilityLabel="SORTE" />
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
                style={({ pressed }) => pressed && { opacity: 0.7 }}
              >
                <Riga giocatore={g} />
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

/** Il disegno della maglia con i suoi colori veri, o la faccia del bot: qui sopra non ci sono numeri da leggere. */
function Emblema({ giocatore: { colore, maglia, bot }, lato }: { giocatore: GiocatoreChiInizia; lato: number }) {
  if (bot) return <FacciaBot personaggio={bot.personaggio} grado={bot.grado} dimensione={lato} />;
  return maglia ? <FondoMaglia colore={colore} disegno={maglia.disegno} secondo={secondoPer(colore, maglia.secondo)} /> : null;
}

/** Del bot basta il personaggio: il nome intero non ci sta. */
const corto = (g: GiocatoreChiInizia) => (g.bot ? nomeBreve(g.bot.personaggio) : g.nome);

/** Le due facce della moneta, una davanti all'altra. */
export function MonetaIcona({ giocatori }: { giocatori: GiocatoreChiInizia[] }) {
  return (
    <View style={stili.icona}>
      {giocatori.slice(0, 2).map((g, i) => (
        <View key={g.id} style={[stili.monetina, { backgroundColor: g.colore }, i ? { right: 0, bottom: 0 } : { left: 0, top: 0 }, g.bot && stili.volto]}><Emblema giocatore={g} lato={MONETINA} /></View>
      ))}
    </View>
  );
}

/** Un giocatore da scegliere o in sorteggio, con la sua maglia. */
function Riga({ giocatore: g, spenta }: { giocatore: GiocatoreChiInizia; spenta?: boolean }) {
  const testo = testoSu(g.colore);
  return (
    <View style={[stili.giocatore, { backgroundColor: g.colore }, contorno(g.colore), spenta && { opacity: 0.35 }]}>
      {g.bot && <View style={stili.maglietta}><FacciaBot personaggio={g.bot.personaggio} grado={g.bot.grado} dimensione={60} /></View>}
      {g.maglia && <View style={stili.maglietta}><Maglia colore={g.colore} disegno={g.maglia.disegno} secondo={g.maglia.secondo} lato={60} /></View>}
      <Testo variante="titolo" accessibilityRole="none" style={{ color: testo }} numberOfLines={1} adjustsFontSizeToFit>{g.nome}</Testo>
      {!!g.soprannome && <Testo variante="nota" style={{ color: testo }} numberOfLines={1}>{g.soprannome}</Testo>}
    </View>
  );
}

const MEZZI_GIRI = 11;
const MONETA = 220;
const MONETINA = 30;

/** Moneta con una faccia per giocatore, vestita come la sua maglia: gira, sale, ricade. `deciso`: online il sorteggio lo ha già fatto il server. */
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

  const faccia = (g: GiocatoreChiInizia, op: Animated.AnimatedInterpolation<number>) => {
    const testo = testoSu(g.colore);
    return (
      <Animated.View style={[stili.faccia, { backgroundColor: g.colore, borderColor: g.maglia ? secondoPer(g.colore, g.maglia.secondo) : '#00000033', opacity: op }, g.bot && stili.volto]}>
        <Emblema giocatore={g} lato={MONETA} />
        {!g.maglia && !g.bot && <Testo variante="punteggio" style={{ color: testo }}>{g.nome.slice(0, 1).toUpperCase()}</Testo>}
        <View style={(g.maglia || g.bot) && [stili.targa, { backgroundColor: g.colore }]}>
          <Testo variante="sottotitolo" style={{ color: testo }} numberOfLines={1} adjustsFontSizeToFit>{corto(g)}</Testo>
        </View>
      </Animated.View>
    );
  };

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
        <View key={g.id} style={k === attuale && { transform: [{ scale: 1.03 }] }}><Riga giocatore={g} spenta={k !== attuale} /></View>
      ))}
    </View>
  );
}

export function Risultato({ giocatore, spiegazione, onAvanti, onRifai }: { giocatore: GiocatoreChiInizia; spiegazione: string; onAvanti: () => void; onRifai?: () => void }) {
  const entra = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entra, { toValue: 1, duration: 450, easing: Easing.back(1.6), useNativeDriver: true }).start();
  }, []);
  const { testo, disegno } = vestito(giocatore);
  const nome = corto(giocatore);
  return (
    <SafeAreaView style={[stili.schermo, { backgroundColor: giocatore.colore }]}>
      {disegno}
      <View style={[stili.colonna, { justifyContent: 'space-between' }]}>
        <View />
        <Animated.View style={{ alignItems: 'center', gap: spazi.s, opacity: entra, transform: [{ scale: entra.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          {giocatore.bot && <FacciaBot personaggio={giocatore.bot.personaggio} grado={giocatore.bot.grado} dimensione={200} />}
          <Testo variante="sottotitolo" style={{ color: testo }}>Inizia</Testo>
          <Testo variante={nome.length <= 9 ? 'punteggio' : 'enorme'} style={[stili.risultatoNome, { color: testo }]} numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
          {!!giocatore.soprannome && <Testo variante="titolo" accessibilityRole="none" style={{ color: testo }} numberOfLines={1}>“{giocatore.soprannome}”</Testo>}
          <Testo style={{ color: testo }}>{spiegazione}</Testo>
        </Animated.View>
        <View style={{ gap: spazi.s }}>
          {giocatore.sponsor && <View style={stili.sponsor}><Cartellone sponsor={giocatore.sponsor} /></View>}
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
  monetina: { position: 'absolute', width: MONETINA, height: MONETINA, borderRadius: 15, borderWidth: 1.5, borderColor: colori.testo, overflow: 'hidden' },
  maglietta: { position: 'absolute', left: spazi.m },
  targa: { position: 'absolute', bottom: 22, maxWidth: 150, paddingHorizontal: spazi.m, borderRadius: raggio.card },
  sponsor: { alignItems: 'center', marginBottom: spazi.m },
  bullGrande: { alignItems: 'center', marginVertical: spazi.m },
  giocatore: { height: 76, borderRadius: raggio.bottone, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 84 },
  sorte: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  moneta: { width: MONETA, height: MONETA },
  // La faccia del bot è già tonda, con il suo bordo.
  volto: { borderWidth: 0, paddingHorizontal: 0, backgroundColor: 'transparent' },
  faccia: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 110, borderWidth: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spazi.l },
  ombra: { width: 160, height: 18, borderRadius: 9, backgroundColor: '#00000066', marginTop: spazi.l },
  risultatoNome: { width: '100%', textAlign: 'center' },
});
