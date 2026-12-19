import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colori, caratteri, testoSu } from '@/ui/tema';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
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
const DURATE: Record<LivelloFesta, number> = { '90': 1000, '120': 1200, '140': 1500, '160': 1700, chiusura: 2000, bigfish: 4600, '180': 2800 };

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
          160+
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
 * Big Fish: in primo piano un grosso mulinello che recupera il filo, la canna
 * piegata dal peso e il pesce che viene tirato fuori dall'acqua.
 * Parte dopo `ritardo` ms.
 */
function Pesca({ colore, ritardo }: { colore: string; ritardo: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const [via, setVia] = useState(false);
  const sfondo = useRef(new Animated.Value(0)).current;
  const giro = useRef(new Animated.Value(0)).current;
  const sale = useRef(new Animated.Value(0)).current; // pesce (driver nativo)
  const filo = useRef(new Animated.Value(0)).current; // lunghezza del filo (driver JS)
  const dondola = useRef(new Animated.Value(0)).current;
  const tremola = useRef(new Animated.Value(0)).current;

  // Mulinello grande in basso a destra, canna che sale verso sinistra.
  const R = Math.min(W * 0.24, 120);
  const mul = { x: W * 0.7, y: H * 0.74 };
  const piede = { x: mul.x + R * 0.2, y: H * 1.05 };
  const punta = { x: W * 0.3, y: H * 0.1 };
  const controllo = { x: W * 0.74, y: H * 0.2 }; // la canna si piega verso l'alto a destra
  const acqua = H * 0.6;
  const pesceL = Math.min(W * 0.3, 140);
  const pesceA = pesceL * 1.6;
  const daY = acqua + pesceA * 0.9;
  const aY = H * 0.24;
  const DURATA = 1900;

  useEffect(() => {
    const t = setTimeout(() => {
      setVia(true);
      Animated.timing(sfondo, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      Animated.timing(giro, { toValue: 1, duration: DURATA, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      const salita = { toValue: 1, duration: DURATA, delay: 100, easing: Easing.inOut(Easing.cubic) };
      Animated.timing(sale, { ...salita, useNativeDriver: true }).start();
      Animated.timing(filo, { ...salita, useNativeDriver: false }).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(dondola, { toValue: 1, duration: 160, useNativeDriver: true }),
          Animated.timing(dondola, { toValue: -1, duration: 320, useNativeDriver: true }),
          Animated.timing(dondola, { toValue: 0, duration: 160, useNativeDriver: true }),
        ]),
      ).start();
      // La canna vibra mentre si recupera, poi si ferma.
      Animated.sequence([
        Animated.loop(
          Animated.sequence([
            Animated.timing(tremola, { toValue: 1, duration: 45, useNativeDriver: true }),
            Animated.timing(tremola, { toValue: -1, duration: 90, useNativeDriver: true }),
            Animated.timing(tremola, { toValue: 0, duration: 45, useNativeDriver: true }),
          ]),
          { iterations: Math.round(DURATA / 180) },
        ),
      ]).start();
    }, ritardo);
    return () => clearTimeout(t);
  }, [ritardo, sfondo, giro, sale, filo, dondola, tremola]);

  if (!via) return null;

  const canna = `M ${piede.x} ${piede.y} Q ${controllo.x} ${controllo.y} ${punta.x} ${punta.y}`;
  // Il filo esce dalla bobina, passa dagli anelli della canna e arriva in punta.
  const anello = (f: number) => {
    const a = (1 - f) * (1 - f);
    const b = 2 * (1 - f) * f;
    const c = f * f;
    return { x: a * piede.x + b * controllo.x + c * punta.x, y: a * piede.y + b * controllo.y + c * punta.y };
  };
  const anelli = [0.35, 0.55, 0.72, 0.86].map(anello);
  const filoCanna = [{ x: mul.x - R * 0.1, y: mul.y - R * 0.55 }, ...anelli, punta].map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  const onde = [0, 1, 2, 3].map((i) => {
    const y = acqua + i * 26;
    let d = `M 0 ${y}`;
    for (let x = -20; x <= W; x += 46) d += ` Q ${x + 23} ${y - 12} ${x + 46} ${y}`;
    return d;
  });
  const vibra = { transform: [{ translateX: tremola.interpolate({ inputRange: [-1, 1], outputRange: [-2.5, 2.5] }) }] };
  const lato = R * 2.7;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: sfondo }]}>
      {/* Cielo notturno */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#060A14" />
            <Stop offset="1" stopColor="#12304A" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={H} fill="url(#cielo)" />
        <Circle cx={W * 0.82} cy={H * 0.12} r={28} fill="#F5EFD8" opacity={0.9} />
      </Svg>

      {/* Filo dalla punta al pesce */}
      <Animated.View
        style={{
          position: 'absolute',
          left: punta.x - 1,
          top: punta.y,
          width: 2,
          backgroundColor: '#F5F2EB',
          height: filo.interpolate({ inputRange: [0, 1], outputRange: [daY - punta.y, aY - punta.y + 6] }),
        }}
      />

      {/* Il pesce, appeso per la bocca */}
      <Animated.View
        style={{
          position: 'absolute',
          left: punta.x - pesceL / 2,
          top: 0,
          width: pesceL,
          height: pesceA,
          transform: [
            { translateY: sale.interpolate({ inputRange: [0, 1], outputRange: [daY, aY] }) },
            { rotate: dondola.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) },
          ],
        }}
      >
        <Pesce colore={colore} larghezza={pesceL} altezza={pesceA} />
      </Animated.View>

      {/* L'acqua sopra il pesce: finché è sotto si vede appena */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="acqua" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1B6FA8" stopOpacity="0.8" />
            <Stop offset="1" stopColor="#0A2740" stopOpacity="0.97" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={acqua} width={W} height={H - acqua} fill="url(#acqua)" />
        {onde.map((d, i) => (
          <Path key={i} d={d} stroke="#6CC6F5" strokeWidth={3} fill="none" opacity={0.85 - i * 0.2} />
        ))}
      </Svg>
      <SpruzziAcqua ritardo={Math.round(DURATA * 0.42)} y={acqua} />

      {/* Canna e mulinello in primo piano */}
      <Animated.View style={[StyleSheet.absoluteFill, vibra]}>
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          <Path d={canna} stroke="#1E1A16" strokeWidth={16} fill="none" strokeLinecap="round" />
          <Path d={canna} stroke="#C9A56A" strokeWidth={9} fill="none" strokeLinecap="round" />
          {anelli.map((a, i) => (
            <Circle key={i} cx={a.x} cy={a.y} r={6 - i} fill="none" stroke="#D9DDE2" strokeWidth={2} />
          ))}
          <Path d={filoCanna} stroke="#F5F2EB" strokeWidth={1.5} fill="none" />
          <Circle cx={punta.x} cy={punta.y} r={5} fill="#F5F2EB" />
          {/* Corpo del mulinello */}
          <Defs>
            <LinearGradient id="metallo" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#C8D0D8" />
              <Stop offset="0.5" stopColor="#6B7580" />
              <Stop offset="1" stopColor="#2B3138" />
            </LinearGradient>
          </Defs>
          <Rect x={mul.x - R * 0.18} y={mul.y + R * 0.55} width={R * 0.36} height={R * 0.9} rx={8} fill="#3A4048" />
          <Circle cx={mul.x} cy={mul.y} r={R} fill="url(#metallo)" stroke="#1A1E23" strokeWidth={4} />
          <Circle cx={mul.x} cy={mul.y} r={R * 0.78} fill="#252A31" />
          {/* Filo avvolto sulla bobina */}
          <Circle cx={mul.x} cy={mul.y} r={R * 0.62} fill="none" stroke="#E8E2CF" strokeWidth={R * 0.26} />
          <Circle cx={mul.x} cy={mul.y} r={R * 0.62} fill="none" stroke="#B9B19A" strokeWidth={1} strokeDasharray="3 5" />
        </Svg>
        {/* Bobina e manovella che girano */}
        <Animated.View
          style={{
            position: 'absolute',
            left: mul.x - lato / 2,
            top: mul.y - lato / 2,
            width: lato,
            height: lato,
            transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2520deg'] }) }],
          }}
        >
          <Svg width={lato} height={lato}>
            <G x={lato / 2} y={lato / 2}>
              {[0, 120, 240].map((a) => (
                <Rect key={a} x={-R * 0.06} y={-R * 0.48} width={R * 0.12} height={R * 0.48} fill="#8B95A1" rotation={a} />
              ))}
              <Rect x={-R * 0.09} y={-R * 1.3} width={R * 0.18} height={R * 1.3} rx={R * 0.09} fill="#C8D0D8" stroke="#1A1E23" strokeWidth={2} />
              <Circle cx={0} cy={-R * 1.3} r={R * 0.2} fill={colore} stroke="#1A1E23" strokeWidth={3} />
              <Circle cx={0} cy={0} r={R * 0.16} fill="#C8D0D8" stroke="#1A1E23" strokeWidth={2} />
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>

      <View style={[stili.centro, { justifyContent: 'flex-start', paddingTop: H * 0.03 }]}>
        <Scritta testo="BIG FISH!" colore={colori.primario} dimensione={92} ritardo={DURATA + 100} />
      </View>
    </Animated.View>
  );
}

/** Un pesce visto di lato, appeso per la bocca (testa in alto). */
function Pesce({ colore, larghezza, altezza }: { colore: string; larghezza: number; altezza: number }) {
  return (
    <Svg width={larghezza} height={altezza} viewBox="0 0 100 160">
      <Defs>
        <LinearGradient id="pancia" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
          <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.3" />
        </LinearGradient>
      </Defs>
      {/* Coda */}
      <Path d="M 50 118 Q 40 135 22 156 Q 50 146 78 156 Q 60 135 50 118 Z" fill={colore} stroke="#00000055" strokeWidth={2} />
      {/* Pinne */}
      <Path d="M 80 58 Q 100 72 84 92 Z" fill={colore} opacity={0.85} />
      <Path d="M 20 70 Q 2 84 18 100 Z" fill={colore} opacity={0.85} />
      {/* Corpo */}
      <Path d="M 50 6 C 84 26 88 92 50 124 C 12 92 16 26 50 6 Z" fill={colore} />
      <Path d="M 50 6 C 84 26 88 92 50 124 C 12 92 16 26 50 6 Z" fill="url(#pancia)" />
      {/* Branchie e squame */}
      <Path d="M 30 44 Q 50 58 70 44" stroke="#00000055" strokeWidth={3} fill="none" />
      {[64, 78, 92].map((y) => (
        <Path key={y} d={`M 34 ${y} Q 42 ${y + 6} 50 ${y} Q 58 ${y + 6} 66 ${y}`} stroke="#00000033" strokeWidth={2} fill="none" />
      ))}
      {/* Occhio e bocca */}
      <Circle cx={62} cy={30} r={7} fill="#FFFFFF" />
      <Circle cx={63.5} cy={30} r={3.5} fill="#101114" />
      <Path d="M 44 8 Q 50 14 56 8" stroke="#101114" strokeWidth={2.5} fill="none" />
    </Svg>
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

