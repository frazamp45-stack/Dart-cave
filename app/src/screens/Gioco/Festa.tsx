import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colori, caratteri, testoSu } from '@/ui/tema';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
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
const DURATE: Record<LivelloFesta, number> = { '90': 1000, '120': 1200, '140': 1500, '160': 1700, chiusura: 2000, bigfish: 4200, '180': 2800 };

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
      ) : livello === '160' ? (
        <Fascia colore={colore} punteggio={punteggio} />
      ) : livello === 'bigfish' ? (
        <>
          <Lancio colore={colore} bersagli={[T20, T20, BULL]} sparisceDopo={1150} />
          <Pesca colore={colore} ritardo={1250} />
        </>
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

/**
 * 160+: due fasce oblique (una bianca, una del colore del giocatore) entrano
 * da sinistra come una grafica TV, il punteggio sbatte dentro e poi tutto
 * esce a destra.
 */
function Fascia({ colore, punteggio }: { colore: string; punteggio: number }) {
  const { width: W } = useWindowDimensions();
  const bianca = useRef(new Animated.Value(0)).current;
  const piena = useRef(new Animated.Value(0)).current;
  const numero = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const entra = (v: Animated.Value, ritardo: number) =>
      Animated.sequence([
        Animated.delay(ritardo),
        Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.delay(1000 - ritardo),
        Animated.timing(v, { toValue: 2, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]);
    Animated.parallel([
      entra(bianca, 0),
      entra(piena, 90),
      Animated.sequence([
        Animated.delay(300),
        Animated.spring(numero, { toValue: 1, friction: 5, tension: 160, useNativeDriver: true }),
      ]),
    ]).start();
  }, [bianca, piena, numero]);
  const corsa = (v: Animated.Value) => ({
    transform: [{ rotate: '-8deg' }, { translateX: v.interpolate({ inputRange: [0, 1, 2], outputRange: [-W * 1.6, 0, W * 1.6] }) }],
  });
  return (
    <View style={stili.centro}>
      <Animated.View style={[stili.fascia, { width: W * 1.5, height: 190, backgroundColor: '#FFFFFF' }, corsa(bianca)]} />
      <Animated.View style={[stili.fascia, { width: W * 1.5, height: 160, backgroundColor: colore }, corsa(piena)]}>
        <Animated.Text
          style={[
            stili.scritta,
            { fontSize: 130, color: testoSu(colore), textShadowColor: 'transparent' },
            { transform: [{ scale: numero.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }], opacity: numero.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }) },
          ]}
        >
          {punteggio}
        </Animated.Text>
      </Animated.View>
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
function Lancio({ colore, bersagli, scritta, stelle, sparisceDopo = 2350 }: { colore: string; bersagli: Punto[]; scritta?: string; stelle?: boolean; sparisceDopo?: number }) {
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
    const t = setTimeout(() => Animated.timing(sfondo, { toValue: 0, duration: 400, useNativeDriver: true }).start(), sparisceDopo);
    return () => clearTimeout(t);
  }, [sfondo, lanci, lampo, sparisceDopo]);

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
        {scritta && <Scritta testo={scritta} colore={colori.primario} dimensione={scritta.length > 4 ? 88 : 120} ritardo={1100} />}
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', opacity: lampo.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) }]} />
    </Animated.View>
  );
}

/**
 * Big Fish: una canna da pesca, il mulinello che gira e il pesce che esce
 * dall'acqua appeso al filo. Parte dopo `ritardo` ms.
 */
function Pesca({ colore, ritardo }: { colore: string; ritardo: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const [via, setVia] = useState(false);
  const sfondo = useRef(new Animated.Value(0)).current;
  const giro = useRef(new Animated.Value(0)).current;
  const sale = useRef(new Animated.Value(0)).current; // pesce (driver nativo)
  const filo = useRef(new Animated.Value(0)).current; // lunghezza del filo (driver JS)
  const dondola = useRef(new Animated.Value(0)).current;

  const base = { x: W * 0.12, y: H * 0.9 };
  const punta = { x: W * 0.74, y: H * 0.16 };
  const mulinello = { x: base.x + (punta.x - base.x) * 0.2, y: base.y + (punta.y - base.y) * 0.2 };
  const acqua = H * 0.74;
  const pesce = Math.min(W * 0.42, 190);
  // Il pesce parte sott'acqua e arriva a metà schermo.
  const daY = H + pesce * 0.2;
  const aY = H * 0.36;

  useEffect(() => {
    const t = setTimeout(() => {
      setVia(true);
      Animated.timing(sfondo, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      Animated.timing(giro, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: true }).start();
      const salita = { toValue: 1, duration: 1600, delay: 150, easing: Easing.out(Easing.cubic) };
      Animated.timing(sale, { ...salita, useNativeDriver: true }).start();
      Animated.timing(filo, { ...salita, useNativeDriver: false }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(dondola, { toValue: 1, duration: 140, useNativeDriver: true }),
          Animated.timing(dondola, { toValue: -1, duration: 280, useNativeDriver: true }),
          Animated.timing(dondola, { toValue: 0, duration: 140, useNativeDriver: true }),
        ]),
      ).start();
    }, ritardo);
    return () => clearTimeout(t);
  }, [ritardo, sfondo, giro, sale, filo, dondola]);

  if (!via) return null;

  const angolo = Math.atan2(punta.y - base.y, punta.x - base.x);
  const lunghezza = Math.hypot(punta.x - base.x, punta.y - base.y);
  const perp = (d: number) => ({ x: -Math.sin(angolo) * d, y: Math.cos(angolo) * d });
  const p1 = perp(7);
  const p2 = perp(1.5);
  const canna = `M ${base.x + p1.x} ${base.y + p1.y} L ${punta.x + p2.x} ${punta.y + p2.y} L ${punta.x - p2.x} ${punta.y - p2.y} L ${base.x - p1.x} ${base.y - p1.y} Z`;
  const impugnatura = (() => {
    const f = 0.12;
    const e = { x: base.x + (punta.x - base.x) * f, y: base.y + (punta.y - base.y) * f };
    const q = perp(9);
    return `M ${base.x + q.x} ${base.y + q.y} L ${e.x + q.x} ${e.y + q.y} L ${e.x - q.x} ${e.y - q.y} L ${base.x - q.x} ${base.y - q.y} Z`;
  })();
  const onde = [0, 1, 2].map((i) => {
    const y = acqua + i * 22;
    let d = `M 0 ${y}`;
    for (let x = 0; x <= W; x += 40) d += ` Q ${x + 20} ${y - 10} ${x + 40} ${y}`;
    return d;
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: sfondo }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B1220F7' }]} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Rect x={0} y={acqua} width={W} height={H - acqua} fill="#0E3A5C" />
        {onde.map((d, i) => (
          <Path key={i} d={d} stroke="#3FA7E0" strokeWidth={3} fill="none" opacity={0.8 - i * 0.2} />
        ))}
        <Path d={canna} fill="#C9A56A" />
        <Path d={impugnatura} fill="#5A3B22" />
        <Circle cx={mulinello.x} cy={mulinello.y} r={20} fill="#9AA3AD" stroke="#5F6770" strokeWidth={3} />
        <Circle cx={mulinello.x} cy={mulinello.y} r={7} fill="#5F6770" />
        <Circle cx={punta.x} cy={punta.y} r={4} fill="#E0E0E0" />
      </Svg>
      {/* Manovella del mulinello che gira */}
      <Animated.View
        style={{
          position: 'absolute',
          left: mulinello.x - 30,
          top: mulinello.y - 30,
          width: 60,
          height: 60,
          transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2160deg'] }) }],
        }}
      >
        <Svg width={60} height={60}>
          <Rect x={28} y={4} width={4} height={26} fill="#D9D9D9" />
          <Circle cx={30} cy={6} r={6} fill={colore} />
        </Svg>
      </Animated.View>
      {/* Filo dalla punta al pesce */}
      <Animated.View
        style={{
          position: 'absolute',
          left: punta.x - 1,
          top: punta.y,
          width: 2,
          backgroundColor: '#F5F2EB',
          height: filo.interpolate({ inputRange: [0, 1], outputRange: [daY - punta.y, aY - punta.y] }),
        }}
      />
      {/* Il pesce, appeso per la bocca */}
      <Animated.View
        style={{
          position: 'absolute',
          left: punta.x - pesce * 0.5,
          top: 0,
          width: pesce,
          height: pesce,
          transform: [
            { translateY: sale.interpolate({ inputRange: [0, 1], outputRange: [daY, aY] }) },
            { rotate: dondola.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] }) },
          ],
        }}
      >
        <Svg width={pesce} height={pesce} viewBox="0 0 100 100">
          <G rotation={-90} origin="50, 50">
            <Path d="M 6 50 L 0 30 L 0 70 Z" fill={colore} />
            <Path d="M 8 50 Q 45 10 92 50 Q 45 90 8 50 Z" fill={colore} />
            <Path d="M 40 30 Q 55 18 66 32 Z" fill="#00000040" />
            <Path d="M 30 50 Q 50 62 72 52" stroke="#00000040" strokeWidth={3} fill="none" />
            <Circle cx={78} cy={45} r={5} fill="#FFFFFF" />
            <Circle cx={79} cy={45} r={2.5} fill="#101114" />
          </G>
        </Svg>
      </Animated.View>
      <SpruzziAcqua ritardo={500} y={acqua} />
      <View style={[stili.centro, { justifyContent: 'flex-start', paddingTop: H * 0.06 }]}>
        <Scritta testo="BIG FISH!" colore={colori.primario} dimensione={96} ritardo={1700} />
      </View>
    </Animated.View>
  );
}

/** Schizzi quando il pesce esce dall'acqua. */
function SpruzziAcqua({ ritardo, y }: { ritardo: number; y: number }) {
  const [via, setVia] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVia(true), ritardo);
    return () => clearTimeout(t);
  }, [ritardo]);
  if (!via) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { top: y - 300, height: 600 }]}>
      <Stelle quante={24} colore="#7FD3FF" raggio={160} />
    </View>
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
  fascia: { position: 'absolute', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, elevation: 12 },
  centro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  velo: { backgroundColor: '#000000CC' },
  scritta: { fontFamily: caratteri.titolo, textAlign: 'center', textShadowColor: '#000', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
});

