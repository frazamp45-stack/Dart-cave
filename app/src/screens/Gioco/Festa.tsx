import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { suggerisciChiusura, type Freccetta as DatiFreccetta } from '@dartcave/core';
import { colori, caratteri, coloriGiocatori, testoSu } from '@/ui/tema';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Bersaglio, Freccetta, puntoFreccetta } from './Bersaglio';

export type LivelloFesta = '90' | '120' | '140' | '160' | 'co70' | 'co90' | 'co100' | 'co120' | 'bigfish' | '180';

/**
 * Che festa merita un turno, dal più piccolo al più grande:
 * 90+, 120+, 140+, 160+, chiusure da 70+, 90+, 100+, 120+, Big Fish (chiusura 170), 180.
 * Una chiusura vince sul punteggio (un 95 chiuso è una festa da chiusura).
 */
export function livelloFesta(punteggio: number, chiusura: boolean): LivelloFesta | null {
  if (punteggio === 180) return '180';
  if (chiusura) {
    if (punteggio === 170) return 'bigfish';
    if (punteggio >= 120) return 'co120';
    if (punteggio >= 100) return 'co100';
    if (punteggio >= 90) return 'co90';
    if (punteggio >= 70) return 'co70';
  }
  if (punteggio >= 160) return '160';
  if (punteggio >= 140) return '140';
  if (punteggio >= 120) return '120';
  if (punteggio >= 90) return '90';
  return null;
}

/** Durata di ogni festa, in millisecondi: più è importante, più dura. */
export const DURATE: Record<LivelloFesta, number> = {
  '90': 1500,
  '120': 1200,
  '140': 2100,
  '160': 2300,
  co70: 1800,
  co90: 2100,
  co100: 2500,
  co120: 2900,
  bigfish: 4600,
  '180': 2800,
};

/** Stelle, raggio dell'esplosione e grandezza della scritta per i livelli "a stelle". */
const STELLE: Partial<Record<LivelloFesta, { quante: number; raggio: number; scritta: number; anelli: number }>> = {
  '120': { quante: 18, raggio: 160, scritta: 72, anelli: 0 },
};

interface Props {
  livello: LivelloFesta;
  punteggio: number;
  colore: string;
  /** Le freccette del turno, se inserite una per una (per le chiusure). */
  freccette?: DatiFreccetta[];
  /** Con quante freccette si è chiuso (per le chiusure inserite a totale). */
  numeroFreccette?: 1 | 2 | 3;
  onFine: () => void;
}

/**
 * Animazione sopra la partita. Non blocca i tocchi: si può continuare a
 * inserire punteggi mentre gira.
 */
export function Festa({ livello, punteggio, colore, freccette, numeroFreccette, onFine }: Props) {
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
        <Lancio colore={colore} freccette={[T20, T20, T20]} evidenzia={[T20]} scritta="180!" />
      ) : livello === '160' ? (
        <>
          <Velo durata={durata} />
          <Aletta colore={colore} />
        </>
      ) : livello === '140' ? (
        <>
          <Velo durata={durata} />
          <Cifre testo={String(punteggio)} colore={colore} />
        </>
      ) : livello === '90' ? (
        <>
          <Coriandoli colore={colore} />
          <Stelle quante={12} colore={colore} raggio={130} />
          <Scritta testo={`${punteggio}!`} colore={colore} dimensione={64} />
        </>
      ) : livello === 'bigfish' ? (
        <>
          <Lancio colore={colore} freccette={[T20, T20, BULL]} evidenzia={[T20, BULL]} sparisceDopo={1150} />
          <Pesca colore={colore} ritardo={1250} />
        </>
      ) : livello === 'co70' || livello === 'co90' || livello === 'co100' || livello === 'co120' ? (
        <Chiusura livello={livello} punteggio={punteggio} colore={colore} freccette={freccette} numeroFreccette={numeroFreccette} />
      ) : (
        <>
          {Array.from({ length: STELLE[livello]!.anelli }, (_, i) => (
            <Anello key={i} colore={colore} ritardo={i * 220} />
          ))}
          <Stelle quante={STELLE[livello]!.quante} colore={colore} raggio={STELLE[livello]!.raggio} />
          <Scritta testo={`${punteggio}!`} colore={colore} dimensione={STELLE[livello]!.scritta} />
        </>
      )}
    </View>
  );
}

/** Festoni: coriandoli e stelle filanti colorati che cadono dall'alto. */
function Coriandoli({ colore, quanti = 40 }: { colore: string; quanti?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  const pezzi = useMemo(() => {
    const tinte = [colore, ...coloriGiocatori, '#FFFFFF'];
    return Array.from({ length: quanti }, (_, i) => {
      // pseudo-casuale ma sempre uguale: niente salti tra un disegno e l'altro
      const caso = (k: number) => (((i + 1) * (k * 7919 + 104729)) % 997) / 997;
      const filante = i % 4 === 0;
      return {
        x: ((i * 37) % quanti) / quanti * W + caso(1) * 10,
        ritardo: caso(2) * 0.25,
        caduta: H * (0.55 + caso(3) * 0.45),
        ondeggia: (caso(4) - 0.5) * 80,
        giri: (caso(5) - 0.5) * 1440,
        tinta: tinte[i % tinte.length],
        w: filante ? 5 : 8 + caso(6) * 6,
        h: filante ? 26 + caso(7) * 18 : 10 + caso(7) * 6,
      };
    });
  }, [W, H, colore, quanti]);
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [v]);
  return (
    <>
      {pezzi.map((p, i) => {
        const t = v.interpolate({ inputRange: [0, p.ritardo, 1], outputRange: [0, 0, 1] });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: -30,
              width: p.w,
              height: p.h,
              borderRadius: 2,
              backgroundColor: p.tinta,
              opacity: t.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, p.caduta] }) },
                { translateX: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.ondeggia, -p.ondeggia / 2] }) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.giri}deg`] }) },
              ],
            }}
          />
        );
      })}
    </>
  );
}

/**
 * 160+: una freccetta enorme entra girando su se stessa e si ferma con
 * "160+" stampato sull'aletta.
 */
function Aletta({ colore }: { colore: string }) {
  const { width: W, height: H } = useWindowDimensions();
  const larghezza = Math.min(W * 0.84, 400);
  const altezza = larghezza * 0.5;
  // Il bersaglio visto di lato, sul bordo destro dello schermo.
  const spessore = 48;
  const facciaX = W - spessore;
  const altezzaBersaglio = Math.min(H * 0.5, 420);
  const vola = useRef(new Animated.Value(0)).current;
  const scritta = useRef(new Animated.Value(0)).current;
  const colpo = useRef(new Animated.Value(0)).current;
  const via = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(vola, { toValue: 1, duration: 850, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      // L'impatto: bersaglio e freccetta vibrano, poi esce la scritta.
      Animated.parallel([
        Animated.timing(colpo, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(scritta, { toValue: 1, duration: 260, delay: 80, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
      ]),
      Animated.delay(550),
      Animated.timing(via, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [vola, scritta, colpo, via]);
  const vibra = colpo.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1], outputRange: [0, 6, -5, 4, -2, 1, 0] });
  const strisce = ['#1E1E1E', '#C62828', '#EFE3C2', '#1E9E57', '#1E1E1E', '#C62828', '#1E9E57', '#EFE3C2', '#1E1E1E'];
  // Il giro su se stessa: l'aletta si schiaccia e si ribalta più volte, rallentando.
  const giro = vola.interpolate({
    inputRange: [0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1],
    outputRange: [1, 0.05, -1, -0.05, 1, 0.05, -1, -0.05, 1],
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: via.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      {/* Bersaglio di profilo */}
      <Animated.View style={{ position: 'absolute', left: facciaX, top: H / 2 - altezzaBersaglio / 2, transform: [{ translateX: vibra.interpolate({ inputRange: [-6, 6], outputRange: [-2, 2] }) }] }}>
        <Svg width={spessore} height={altezzaBersaglio}>
          <Rect x={12} y={0} width={spessore - 12} height={altezzaBersaglio} rx={6} fill="#16171B" stroke="#000" strokeWidth={2} />
          {strisce.map((c, i) => (
            <Rect key={i} x={0} y={(altezzaBersaglio / strisce.length) * i} width={14} height={altezzaBersaglio / strisce.length} fill={c} />
          ))}
          <Rect x={0} y={0} width={14} height={altezzaBersaglio} fill="none" stroke="#9AA3AD" strokeWidth={1.5} />
        </Svg>
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          // la punta (in fondo a destra del disegno) entra di poco nel bersaglio
          left: facciaX - larghezza * 0.97,
          top: H / 2 - altezza / 2,
          width: larghezza,
          height: altezza,
          transform: [
            { translateX: vola.interpolate({ inputRange: [0, 1], outputRange: [-W * 1.2, 0] }) },
            { translateY: vibra.interpolate({ inputRange: [-6, 6], outputRange: [-5, 5] }) },
            { scaleY: giro },
          ],
        }}
      >
        <Svg width={larghezza} height={altezza} viewBox="0 0 320 160">
          <Defs>
            <LinearGradient id="barile" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#E4E8EC" />
              <Stop offset="0.5" stopColor="#8A939C" />
              <Stop offset="1" stopColor="#3A4048" />
            </LinearGradient>
          </Defs>
          {/* Aletta */}
          <Path d="M 4 2 L 150 62 L 150 98 L 4 158 Q 26 80 4 2 Z" fill={colore} stroke="#101114" strokeWidth={4} />
          <Path d="M 4 2 L 150 62 L 150 80 L 14 80 Q 22 40 4 2 Z" fill="#FFFFFF" opacity={0.15} />
          {/* Fusto */}
          <Rect x={140} y={72} width={50} height={16} rx={4} fill="#2B2B2B" />
          {/* Barile con le zigrinature */}
          <Rect x={186} y={64} width={86} height={32} rx={10} fill="url(#barile)" stroke="#1A1E23" strokeWidth={2} />
          {[200, 212, 224, 236, 248, 260].map((x) => (
            <Rect key={x} x={x} y={66} width={3} height={28} fill="#00000040" />
          ))}
          {/* Punta */}
          <Path d="M 270 72 L 318 80 L 270 88 Z" fill="#D9DDE2" stroke="#1A1E23" strokeWidth={1.5} />
        </Svg>
        <Animated.Text
          style={[
            stili.scrittaAletta,
            {
              left: 0,
              width: larghezza * 0.42,
              top: altezza * 0.3,
              fontSize: altezza * 0.3,
              color: testoSu(colore),
              opacity: scritta,
              transform: [{ scale: scritta.interpolate({ inputRange: [0, 1], outputRange: [2, 1] }) }],
            },
          ]}
        >
          160+
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * 140+: tre freccette si piantano una per cifra nel punteggio. Ogni cifra
 * compare al colpo con un tremolio, poi tutto sparisce insieme.
 */
function Cifre({ testo, colore }: { testo: string; colore: string }) {
  const { width: W, height: H } = useWindowDimensions();
  const cifre = testo.split('');
  const dimensione = Math.min(190, (W * 0.86) / (cifre.length * 0.56));
  const larghezzaCifra = dimensione * 0.56;
  const sinistra = (W - larghezzaCifra * cifre.length) / 2;
  const alto = H * 0.42 - dimensione / 2;
  const colpi = useRef(cifre.map(() => new Animated.Value(0))).current;
  const via = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.stagger(
        330,
        colpi.map((c) => Animated.timing(c, { toValue: 1, duration: 620, easing: Easing.linear, useNativeDriver: true })),
      ),
      Animated.delay(450),
      Animated.timing(via, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [colpi, via]);

  const lunghezza = dimensione * 1.05;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: via.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      {cifre.map((c, i) => {
        const v = colpi[i];
        // 0–0.4 volo, 0.4 colpo, poi tremolio fino a 1.
        const vola = v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });
        const vibra = v.interpolate({ inputRange: [0.4, 0.5, 0.6, 0.7, 0.8, 1], outputRange: [0, 7, -6, 4, -2, 0], extrapolate: 'clamp' });
        const x = sinistra + larghezzaCifra * i + larghezzaCifra / 2;
        const y = alto + dimensione * 0.55;
        return (
          <View key={i} style={StyleSheet.absoluteFill}>
            <Animated.Text
              style={[
                stili.scritta,
                {
                  position: 'absolute',
                  left: sinistra + larghezzaCifra * i,
                  top: alto,
                  width: larghezzaCifra,
                  fontSize: dimensione,
                  lineHeight: dimensione * 1.05,
                  color: colore,
                  opacity: v.interpolate({ inputRange: [0, 0.39, 0.4], outputRange: [0, 0, 1], extrapolate: 'clamp' }),
                  transform: [
                    { translateX: vibra },
                    { scale: v.interpolate({ inputRange: [0.4, 0.5, 1], outputRange: [1.35, 0.95, 1], extrapolate: 'clamp' }) },
                  ],
                },
              ]}
            >
              {c}
            </Animated.Text>
            {/* La freccetta: la punta è al centro del contenitore, il corpo va in basso a destra. */}
            <Animated.View
              style={{
                position: 'absolute',
                left: x - lunghezza,
                top: y - 17,
                width: lunghezza * 2,
                height: 34,
                transform: [
                  { translateX: vola.interpolate({ inputRange: [0, 1], outputRange: [W * 0.55, 0] }) },
                  { translateY: vola.interpolate({ inputRange: [0, 1], outputRange: [H * 0.8, 0] }) },
                  { translateX: vibra.interpolate({ inputRange: [-7, 7], outputRange: [-3, 3] }) },
                  { rotate: '-125deg' },
                ],
              }}
            >
              <Svg width={lunghezza} height={34} viewBox="0 0 160 28">
                <Path d="M 2 0 L 52 9 L 52 19 L 2 28 Q 12 14 2 0 Z" fill={colore} stroke="#101114" strokeWidth={2.5} />
                <Rect x={48} y={11} width={26} height={6} rx={2} fill="#2B2B2B" />
                <Rect x={72} y={7} width={52} height={14} rx={5} fill="#B8C0C8" stroke="#1A1E23" strokeWidth={1.5} />
                {[82, 92, 102, 112].map((k) => (
                  <Rect key={k} x={k} y={8} width={2} height={12} fill="#00000040" />
                ))}
                <Path d="M 122 10 L 160 14 L 122 18 Z" fill="#D9DDE2" stroke="#1A1E23" strokeWidth={1} />
              </Svg>
            </Animated.View>
          </View>
        );
      })}
    </Animated.View>
  );
}

/** Quanto è grande una chiusura: più è alta, più roba si vede. */
const LIVELLI_CHIUSURA = {
  co70: { anelli: 0, stelle: 0, titolo: 'CHECKOUT' },
  co90: { anelli: 1, stelle: 0, titolo: 'CHECKOUT' },
  co100: { anelli: 1, stelle: 30, titolo: 'TON CHECKOUT' },
  co120: { anelli: 2, stelle: 46, titolo: 'HIGH FINISH' },
} as const;

/**
 * Chiusure 70+, 90+, 100+, 120+: le freccette del turno volano sul
 * bersaglio, il doppio finale si accende del colore del giocatore e compare
 * il punteggio chiuso. Più è alta la chiusura, più è grande la festa.
 */
function Chiusura({ livello, punteggio, colore, freccette, numeroFreccette = 3 }: { livello: keyof typeof LIVELLI_CHIUSURA; punteggio: number; colore: string; freccette?: DatiFreccetta[]; numeroFreccette?: 1 | 2 | 3 }) {
  const cfg = LIVELLI_CHIUSURA[livello];
  // Le freccette vere se inserite una per una, altrimenti la chiusura consigliata
  // con lo stesso numero di freccette (1, 2 o 3) che ha usato il giocatore.
  const percorso = (freccette?.filter((f) => f.settore !== 0) ?? suggerisciChiusura(punteggio, numeroFreccette) ?? suggerisciChiusura(punteggio, 3) ?? []).slice(-3);
  const doppio = percorso[percorso.length - 1];
  const tempoLancio = 150 + percorso.length * 280 + 200;
  return (
    <>
      <Lancio colore={colore} freccette={percorso} evidenzia={doppio ? [doppio] : []} coloreEvidenza={colore} sparisceDopo={DURATE[livello] - 450} />
      <View style={stili.centro}>
        {Array.from({ length: cfg.anelli }, (_, i) => (
          <AnelloRitardato key={i} colore={colore} ritardo={tempoLancio + i * 220} />
        ))}
        {cfg.stelle > 0 && <StelleRitardate colore={colore} quante={cfg.stelle} ritardo={tempoLancio} />}
        <Scritta testo={`${cfg.titolo} ${punteggio}!`} colore={colori.primario} dimensione={livello === 'co120' ? 64 : 54} ritardo={tempoLancio} basso />
      </View>
    </>
  );
}

/** Scurisce la partita dietro l'animazione, poi sparisce. */
function Velo({ durata }: { durata: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(Math.max(0, durata - 600)),
      Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [v, durata]);
  return <Animated.View style={[StyleSheet.absoluteFill, stili.velo, { opacity: v }]} />;
}

function AnelloRitardato({ colore, ritardo }: { colore: string; ritardo: number }) {
  const [via, setVia] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVia(true), ritardo);
    return () => clearTimeout(t);
  }, [ritardo]);
  return via ? <Anello colore={colore} ritardo={0} /> : null;
}

function Scritta({ testo, colore, dimensione, ritardo = 0, basso }: { testo: string; colore: string; dimensione: number; ritardo?: number; basso?: boolean | `${number}%` }) {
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
    <View style={[stili.centro, basso && { justifyContent: 'flex-end', paddingBottom: basso === true ? '16%' : basso }]}>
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

const T20: DatiFreccetta = { settore: 20, moltiplicatore: 3 };
const BULL: DatiFreccetta = { settore: 25, moltiplicatore: 2 };

/** Freccette sullo stesso punto: un po' affiancate, non sovrapposte. */
function scarto(freccette: DatiFreccetta[], i: number): number {
  const uguale = (a: DatiFreccetta, b: DatiFreccetta) => a.settore === b.settore && a.moltiplicatore === b.moltiplicatore;
  const uguali = freccette.map((_, j) => j).filter((j) => uguale(freccette[j], freccette[i]));
  return uguali.indexOf(i) - (uguali.length - 1) / 2;
}

/** Tre freccette che volano sul bersaglio (es. T20 T20 T20), poi la scritta. */
function Lancio({
  colore,
  freccette,
  evidenzia,
  coloreEvidenza,
  scritta,
  stelle,
  sparisceDopo = 2350,
}: {
  colore: string;
  freccette: DatiFreccetta[];
  evidenzia?: DatiFreccetta[];
  coloreEvidenza?: string;
  scritta?: string;
  stelle?: boolean;
  sparisceDopo?: number;
}) {
  const bersagli = freccette.map((f) => puntoFreccetta(f) ?? { x: 0, y: 0 });
  const { width, height } = useWindowDimensions();
  const lato = Math.min(width * 0.75, 340);
  const scala = lato / 2 / 112;
  const altezzaFreccetta = lato * 0.42;
  const sfondo = useRef(new Animated.Value(0)).current;
  const lanci = useRef(freccette.map(() => new Animated.Value(0))).current;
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
          <Bersaglio dimensione={lato} evidenzia={evidenzia} coloreEvidenza={coloreEvidenza} />
          {lanci.map((l, i) => (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                // la punta della freccetta tocca il punto del bersaglio
                left: lato / 2 + bersagli[i].x * scala - altezzaFreccetta * 0.14 + scarto(freccette, i) * lato * 0.05,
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

  const base = { x: W * 0.04, y: H * 0.97 };
  const punta = { x: W * 0.78, y: H * 0.1 };
  const mulinello = { x: base.x + (punta.x - base.x) * 0.3, y: base.y + (punta.y - base.y) * 0.3 };
  const acqua = H * 0.72;
  const pesce = Math.min(W * 0.56, 250);
  // La bocca del pesce è al 6% dall'alto del disegno: lì si attacca il filo.
  const bocca = pesce * 0.06;
  // Il pesce parte sott'acqua e arriva poco sopra metà schermo.
  const daY = H + pesce * 0.1;
  const aY = H * 0.26;

  useEffect(() => {
    const t = setTimeout(() => {
      setVia(true);
      Animated.timing(sfondo, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      Animated.timing(giro, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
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
  const perp = (d: number) => ({ x: -Math.sin(angolo) * d, y: Math.cos(angolo) * d });
  const p1 = perp(11);
  const p2 = perp(2.5);
  const canna = `M ${base.x + p1.x} ${base.y + p1.y} L ${punta.x + p2.x} ${punta.y + p2.y} L ${punta.x - p2.x} ${punta.y - p2.y} L ${base.x - p1.x} ${base.y - p1.y} Z`;
  const impugnatura = (() => {
    const f = 0.12;
    const e = { x: base.x + (punta.x - base.x) * f, y: base.y + (punta.y - base.y) * f };
    const q = perp(14);
    return `M ${base.x + q.x} ${base.y + q.y} L ${e.x + q.x} ${e.y + q.y} L ${e.x - q.x} ${e.y - q.y} L ${base.x - q.x} ${base.y - q.y} Z`;
  })();
  const onde = [0, 1, 2].map((i) => {
    const y = acqua + i * 24;
    let d = `M 0 ${y}`;
    for (let x = -20; x <= W; x += 40) d += ` Q ${x + 20} ${y - 10} ${x + 40} ${y}`;
    return d;
  });
  const RM = 30; // raggio del mulinello
  const lato = RM * 3.4;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: sfondo }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B1220' }]} />
      {/* Filo dalla punta alla bocca del pesce */}
      <Animated.View
        style={{
          position: 'absolute',
          left: punta.x - 1,
          top: punta.y,
          width: 2,
          backgroundColor: '#F5F2EB',
          height: filo.interpolate({ inputRange: [0, 1], outputRange: [daY + bocca - punta.y, aY + bocca - punta.y] }),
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
            // ruota attorno alla bocca, dove è appeso
            { translateY: -pesce / 2 + bocca },
            { rotate: dondola.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] }) },
            { translateY: pesce / 2 - bocca },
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
      {/* L'acqua sta sopra il pesce: finché è sotto si intravede appena */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Rect x={0} y={acqua} width={W} height={H - acqua} fill="#0E3A5C" opacity={0.92} />
        {onde.map((d, i) => (
          <Path key={i} d={d} stroke="#3FA7E0" strokeWidth={3} fill="none" opacity={0.8 - i * 0.2} />
        ))}
      </Svg>
      <Gocce ritardo={450} x={punta.x} y={acqua} />
      {/* Canna e mulinello davanti a tutto */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Path d={canna} fill="#C9A56A" stroke="#4A3620" strokeWidth={1.5} />
        <Path d={impugnatura} fill="#5A3B22" />
        <Circle cx={mulinello.x} cy={mulinello.y} r={RM} fill="#9AA3AD" stroke="#5F6770" strokeWidth={4} />
        <Circle cx={mulinello.x} cy={mulinello.y} r={RM * 0.6} fill="#E8E2CF" />
        <Circle cx={mulinello.x} cy={mulinello.y} r={RM * 0.3} fill="#5F6770" />
        <Circle cx={punta.x} cy={punta.y} r={5} fill="#E0E0E0" />
      </Svg>
      {/* Manovella del mulinello che gira */}
      <Animated.View
        style={{
          position: 'absolute',
          left: mulinello.x - lato / 2,
          top: mulinello.y - lato / 2,
          width: lato,
          height: lato,
          transform: [{ rotate: giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '2160deg'] }) }],
        }}
      >
        <Svg width={lato} height={lato}>
          <Rect x={lato / 2 - 3} y={lato / 2 - RM * 1.4} width={6} height={RM * 1.4} rx={3} fill="#D9D9D9" stroke="#3A4048" strokeWidth={1} />
          <Circle cx={lato / 2} cy={lato / 2 - RM * 1.4} r={9} fill={colore} stroke="#101114" strokeWidth={2} />
        </Svg>
      </Animated.View>
      <Scritta testo="BIG FISH!" colore={colori.primario} dimensione={92} ritardo={1700} basso="2%" />
    </Animated.View>
  );
}

/** Gocce d'acqua che saltano quando il pesce esce dall'acqua. */
function Gocce({ ritardo, x, y }: { ritardo: number; x: number; y: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const gocce = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({ dx: (i - 7.5) * 9 + (i % 3) * 4, su: 60 + ((i * 37) % 70), r: 4 + (i % 3) * 2 })),
    [],
  );
  useEffect(() => {
    Animated.sequence([Animated.delay(ritardo), Animated.timing(v, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true })]).start();
  }, [v, ritardo]);
  return (
    <>
      {gocce.map((g, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: x - g.r,
            top: y - g.r,
            width: g.r * 2,
            height: g.r * 2,
            borderRadius: g.r,
            backgroundColor: '#8FD8FF',
            opacity: v.interpolate({ inputRange: [0, 0.05, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, g.dx * 2.2] }) },
              // parabola: sale e ricade
              { translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -g.su, 10] }) },
            ],
          }}
        />
      ))}
    </>
  );
}

function StelleRitardate({ colore, quante = 40, ritardo = 1100 }: { colore: string; quante?: number; ritardo?: number }) {
  const [via, setVia] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVia(true), ritardo);
    return () => clearTimeout(t);
  }, [ritardo]);
  return via ? <Stelle quante={quante} colore={colore} raggio={300} /> : null;
}

const stili = StyleSheet.create({
  fascia: { position: 'absolute', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, elevation: 12 },
  centro: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  velo: { backgroundColor: '#000000CC' },
  scrittaAletta: { position: 'absolute', fontFamily: caratteri.titolo, textAlign: 'center' },
  scritta: { fontFamily: caratteri.titolo, textAlign: 'center', textShadowColor: '#000', textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
});

