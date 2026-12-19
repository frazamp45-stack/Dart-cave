import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colori, caratteri } from '@/ui/tema';
import { Bersaglio, Freccetta } from './Bersaglio';

export type LivelloFesta = '90' | '120' | '140' | '160' | 'chiusura' | 'bigfish' | '180';

/**
 * Che festa merita un turno, dal più piccolo al più grande:
 * 90+, 120+, 140+, 160+, chiusura da 100+, Big Fish (chiusura 170), 180.
 */
export function livelloFesta(punteggio: number, chiusura: boolean): LivelloFesta | null {
  if (punteggio === 180) return '180';
  if (chiusura && punteggio === 170) return 'bigfish';
  if (chiusura && punteggio >= 100) return 'chiusura';
  if (punteggio >= 160) return '160';
  if (punteggio >= 140) return '140';
  if (punteggio >= 120) return '120';
  if (punteggio >= 90) return '90';
  return null;
}

/** Durata di ogni festa, in millisecondi. */
const DURATE: Record<LivelloFesta, number> = { '90': 1000, '120': 1200, '140': 1500, '160': 1800, chiusura: 2000, bigfish: 3000, '180': 2800 };

/** Stelle, raggio dell'esplosione e grandezza della scritta per i livelli "a stelle". */
const STELLE: Partial<Record<LivelloFesta, { quante: number; raggio: number; scritta: number; anelli: number }>> = {
  '90': { quante: 10, raggio: 110, scritta: 56, anelli: 0 },
  '120': { quante: 18, raggio: 160, scritta: 72, anelli: 0 },
  '140': { quante: 28, raggio: 220, scritta: 92, anelli: 1 },
  '160': { quante: 40, raggio: 280, scritta: 110, anelli: 2 },
  chiusura: { quante: 36, raggio: 260, scritta: 84, anelli: 1 },
};

interface Props {
  livello: LivelloFesta;
  punteggio: number;
  colore: string;
  onFine: () => void;
}

/**
 * Animazione sopra la partita. Non blocca i tocchi: si può continuare a
 * inserire punteggi mentre gira.
 */
export function Festa({ livello, punteggio, colore, onFine }: Props) {
  const durata = DURATE[livello];
  const fine = useRef(onFine);
  fine.current = onFine;
  useEffect(() => {
    const t = setTimeout(() => fine.current(), durata);
    return () => clearTimeout(t);
  }, [durata]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {livello === '180' ? (
        <Lancio colore={colore} bersagli={[T20, T20, T20]} scritta="180!" />
      ) : livello === 'bigfish' ? (
        <Lancio colore={colore} bersagli={[T20, T20, BULL]} scritta="BIG FISH!" stelle />
      ) : (
        <>
          {Array.from({ length: STELLE[livello]!.anelli }, (_, i) => (
            <Anello key={i} colore={colore} ritardo={i * 220} />
          ))}
          <Stelle quante={STELLE[livello]!.quante} colore={colore} raggio={STELLE[livello]!.raggio} />
          <Scritta testo={livello === 'chiusura' ? `CHECKOUT ${punteggio}!` : `${punteggio}!`} colore={colore} dimensione={STELLE[livello]!.scritta} />
        </>
      )}
    </View>
  );
}

function Scritta({ testo, colore, dimensione, ritardo = 0 }: { testo: string; colore: string; dimensione: number; ritardo?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(ritardo),
      Animated.spring(v, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.delay(500),
      Animated.timing(v, { toValue: 2, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [v, ritardo]);
  return (
    <View style={stili.centro}>
      <Animated.Text
        style={[
          stili.scritta,
          { color: colore, fontSize: dimensione },
          {
            opacity: v.interpolate({ inputRange: [0, 0.2, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.3, 1, 1.4] }) }],
          },
        ]}
      >
        {testo}
      </Animated.Text>
    </View>
  );
}

function Stelle({ quante, colore, raggio }: { quante: number; colore: string; raggio: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const stelle = useMemo(
    () =>
      Array.from({ length: quante }, (_, i) => {
        const a = (i / quante) * Math.PI * 2 + Math.random() * 0.4;
        const d = raggio * (0.6 + Math.random() * 0.5);
        return { x: Math.cos(a) * d, y: Math.sin(a) * d, dim: 14 + Math.random() * 18, giro: Math.random() * 360, oro: i % 3 === 0 };
      }),
    [quante, raggio],
  );
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v]);
  return (
    <View style={stili.centro}>
      {stelle.map((s, i) => (
        <Animated.Text
          key={i}
          style={{
            position: 'absolute',
            fontSize: s.dim,
            color: s.oro ? colori.primario : colore,
            opacity: v.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, s.x] }) },
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, s.y] }) },
              { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${s.giro}deg`] }) },
            ],
          }}
        >
          ★
        </Animated.Text>
      ))}
    </View>
  );
}

/** Un'onda che si allarga dal centro. */
function Anello({ colore, ritardo }: { colore: string; ritardo: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([Animated.delay(ritardo), Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true })]).start();
  }, [v, ritardo]);
  return (
    <View style={stili.centro}>
      <Animated.View
        style={{
          width: 200,
          height: 200,
          borderRadius: 100,
          borderWidth: 6,
          borderColor: colore,
          opacity: v.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 2.4] }) }],
        }}
      />
    </View>
  );
}

/** Punto del bersaglio in unità del disegno (raggio esterno 112). */
type Punto = { x: number; y: number };
const T20: Punto = { x: 0, y: -60.5 };
const BULL: Punto = { x: 0, y: 0 };

/** Freccette sullo stesso punto: un po' affiancate, non sovrapposte. */
function scarto(bersagli: Punto[], i: number): number {
  const uguali = bersagli.map((b, j) => j).filter((j) => bersagli[j] === bersagli[i]);
  return uguali.indexOf(i) - (uguali.length - 1) / 2;
}

/** Tre freccette che volano sul bersaglio (es. T20 T20 T20), poi la scritta. */
function Lancio({ colore, bersagli, scritta, stelle }: { colore: string; bersagli: Punto[]; scritta: string; stelle?: boolean }) {
  const { width, height } = useWindowDimensions();
  const lato = Math.min(width * 0.75, 340);
  const scala = lato / 2 / 112;
  const altezzaFreccetta = lato * 0.42;
  const sfondo = useRef(new Animated.Value(0)).current;
  const lanci = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const lampo = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(sfondo, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    Animated.stagger(
      280,
      lanci.map((l) => Animated.timing(l, { toValue: 1, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true })),
    ).start(() => {
      Animated.sequence([
        Animated.timing(lampo, { toValue: 1, duration: 120, useNativeDriver: true }),
        Animated.timing(lampo, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();
    });
    const t = setTimeout(() => Animated.timing(sfondo, { toValue: 0, duration: 400, useNativeDriver: true }).start(), 2350);
    return () => clearTimeout(t);
  }, [sfondo, lanci, lampo]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, stili.velo, { opacity: sfondo }]}>
      <View style={stili.centro}>
        <View style={{ width: lato, height: lato }}>
          <Bersaglio dimensione={lato} evidenzia={20} />
          {lanci.map((l, i) => (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                // la punta della freccetta tocca il punto del bersaglio
                left: lato / 2 + bersagli[i].x * scala - altezzaFreccetta * 0.14 + scarto(bersagli, i) * lato * 0.05,
                top: lato / 2 + bersagli[i].y * scala,
                transform: [
                  { translateY: l.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) },
                  { scale: l.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) },
                  { rotate: `${(i - 1) * 6}deg` },
                ],
              }}
            >
              <Freccetta altezza={altezzaFreccetta} colore={colore} />
            </Animated.View>
          ))}
        </View>
        {stelle && <StelleRitardate colore={colore} />}
        <Scritta testo={scritta} colore={colori.primario} dimensione={scritta.length > 4 ? 88 : 120} ritardo={1100} />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: lampo.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) }]} />
    </Animated.View>
  );
}

function StelleRitardate({ colore }: { colore: string }) {
  const [via, setVia] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVia(true), 1100);
    return () => clearTimeout(t);
  }, []);
  return via ? <Stelle quante={40} colore={colore} raggio={300} /> : null;
}

const stili = StyleSheet.create({
  centro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  velo: { backgroundColor: '#000000CC' },
  scritta: { fontFamily: caratteri.titolo, textAlign: 'center', textShadowColor: '#000', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
});

