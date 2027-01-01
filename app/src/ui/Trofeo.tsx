import Feather from '@expo/vector-icons/Feather';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { pezziDi, TRAGUARDI_APP } from '@/trofei/catalogo';
import type { Traguardo } from '@dartcave/stats';
import { FacciaBot } from './FacciaBot';
import { Testo } from './Testo';
import { caratteri, colori, daVincere, gemma, metalli } from './tema';

const CONCA = 'M26 12 H94 V40 Q94 78 60 84 Q26 78 26 40 Z';
const MANICI = 'M27 22 H12 Q10 52 34 60 M93 22 H108 Q110 52 86 60';

/** La coppa di un bot: l'oro sale di un pezzo per ogni livello battuto. Il nome va scritto accanto. */
export function Coppa({ personaggio, battuti, lato }: { personaggio: string; battuti: number; lato: number }) {
  const ritaglio = `conca-${useId().replace(/\W/g, '')}`;
  const pezzi = pezziDi(personaggio).length;
  const [oro, vuoto] = [metalli[2], daVincere];
  const piena = battuti >= pezzi;
  const base = battuti > 0 ? oro : vuoto;
  const alto = 84 - (72 * Math.min(battuti, pezzi)) / pezzi;
  const faccia = lato * 0.46;
  return (
    <View style={{ width: lato, height: lato }} accessible={false}>
      <Svg width={lato} height={lato} viewBox="0 0 120 120">
        <Defs><ClipPath id={ritaglio}><Path d={CONCA} /></ClipPath></Defs>
        <Path d={MANICI} fill="none" stroke={piena ? oro.ombra : vuoto.luce} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M53 80 H67 L70 98 H50 Z" fill={base.ombra} />
        <Path d="M38 98 H82 Q86 98 86 102 V112 H34 V102 Q34 98 38 98 Z" fill={base.pieno} />
        <Path d="M34 108 H86 V112 H34 Z" fill={base.ombra} />
        <Path d={CONCA} fill={vuoto.ombra} />
        <G clipPath={`url(#${ritaglio})`}>
          <Rect x={20} y={alto} width={80} height={84} fill={oro.pieno} />
          <Rect x={82} y={alto} width={14} height={84} fill={oro.ombra} opacity={0.55} />
          <Rect x={31} y={alto} width={6} height={84} fill={oro.luce} opacity={0.75} />
          {/* Le tacche dei pezzi, così si vede quanti ne mancano. */}
          {Array.from({ length: pezzi - 1 }, (_, i) => <Rect key={i} x={20} y={84 - (72 * (i + 1)) / pezzi - 1} width={80} height={2} fill={colori.sfondo} opacity={0.5} />)}
        </G>
        <Path d={CONCA} fill="none" stroke={base.luce} strokeWidth={2} />
        <Rect x={21} y={7} width={78} height={9} rx={4.5} fill={piena ? oro.luce : vuoto.luce} />
      </Svg>
      <View style={[s.centro, { top: lato * 0.15, height: faccia, opacity: battuti ? 1 : 0.5 }]}>
        <FacciaBot personaggio={personaggio} grado={Math.max(1, personaggio === 'gemello' ? 1 : battuti)} dimensione={faccia} />
      </View>
    </View>
  );
}

const raggi = (punte: number, fuori: number, dentro: number) => Array.from({ length: punte * 2 }, (_, i) => {
  const [r, a] = [i % 2 ? dentro : fuori, (i * Math.PI) / punte - Math.PI / 2];
  return `${i ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(44 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ') + ' Z';
const COCCARDA = raggi(16, 38, 33);
const STELLA = raggi(8, 43, 34);

/** Lo stemma di un traguardo: coccarda, medaglia, scudo o stella, sempre più difficile. La gemma dice che è riuscito contro una persona. */
export function Stemma({ chiave, vinto, conGemma, lato }: { chiave: Traguardo; vinto: boolean; conGemma?: boolean; lato: number }) {
  const { difficolta, segno } = TRAGUARDI_APP[chiave];
  const c = vinto ? metalli[difficolta] : daVincere;
  const nastro = vinto ? colori.primario : daVincere.ombra;
  const inchiostro = vinto ? colori.sfondo : colori.testoTenue;
  const centro = (difficolta === 1 ? 0.56 : 0.44) * lato;
  const testo = typeof segno === 'string' ? segno : '';
  return (
    <View style={{ width: lato, height: lato }} accessible={false}>
      <Svg width={lato} height={lato} viewBox="0 0 100 100">
        {difficolta === 0 && <G>
          <Path d="M36 64 L26 97 L39 90 L48 99 L52 66 Z M64 64 L74 97 L61 90 L52 99 L48 66 Z" fill={nastro} />
          <Path d={COCCARDA} fill={c.ombra} /><Circle cx={50} cy={44} r={30} fill={c.pieno} />
        </G>}
        {difficolta === 1 && <G>
          <Path d="M28 2 H46 L58 30 H42 Z" fill={nastro} /><Path d="M72 2 H54 L42 30 H58 Z" fill={vinto ? colori.primarioVivo : daVincere.pieno} />
          <Circle cx={50} cy={58} r={37} fill={c.ombra} /><Circle cx={50} cy={56} r={37} fill={c.pieno} /><Circle cx={50} cy={56} r={31} fill="none" stroke={c.luce} strokeWidth={2} />
        </G>}
        {difficolta === 2 && <G>
          <Path d="M50 2 L90 14 V46 Q90 82 50 98 Q10 82 10 46 V14 Z" fill={c.ombra} />
          <Path d="M50 8 L84 18 V46 Q84 77 50 91 Q16 77 16 46 V18 Z" fill={c.pieno} />
          <Path d="M50 8 L84 18 V46 Q84 77 50 91 Z" fill={c.ombra} opacity={0.3} />
          <Path d="M38 76 H62" stroke={c.luce} strokeWidth={3} strokeLinecap="round" />
        </G>}
        {difficolta === 3 && <G>
          <Path d="M34 70 L24 98 L50 86 L76 98 L66 70 Z" fill={nastro} />
          <Path d={STELLA} fill={c.ombra} /><Circle cx={50} cy={44} r={32} fill={c.pieno} /><Circle cx={50} cy={44} r={28} fill="none" stroke={c.luce} strokeWidth={2} />
        </G>}
        {difficolta !== 2 && <Path d={difficolta === 1 ? 'M26 48 Q32 32 47 29' : 'M28 38 Q33 24 46 21'} fill="none" stroke={c.luce} strokeWidth={3} strokeLinecap="round" opacity={0.8} />}
        {conGemma && <G transform={difficolta === 1 ? 'translate(50 86) scale(0.8)' : 'translate(50 83)'}><DisegnoGemma /></G>}
      </Svg>
      <View style={[s.centro, { top: 0, height: centro * 2 }]}>
        {typeof segno === 'string'
          ? <Testo allowFontScaling={false} numberOfLines={1} style={{ fontFamily: caratteri.titolo, fontSize: lato * corpo(testo), lineHeight: lato * corpo(testo) * 1.5, color: inchiostro }}>{testo}</Testo>
          : <Feather name={segno.icona} size={lato * 0.32} color={inchiostro} />}
      </View>
    </View>
  );
}

/** Un rubino tagliato, largo 30 e con il centro in 0,0. */
function DisegnoGemma() {
  return (
    <>
      <Path d="M-9 -12 H9 L17 -3 L0 15 L-17 -3 Z" fill={colori.sfondo} stroke={colori.sfondo} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M-9 -12 H9 L17 -3 L0 15 L-17 -3 Z" fill={gemma.pieno} />
      <Path d="M-9 -12 L-17 -3 L0 15 L-7 -3 Z" fill={gemma.ombra} />
      <Path d="M-9 -12 H9 L7 -3 H-7 Z" fill={gemma.luce} />
      <Path d="M9 -12 L17 -3 H7 Z" fill={gemma.ombra} opacity={0.6} />
    </>
  );
}

/** La gemma da sola, accanto a una scritta. */
export function Gemma({ lato }: { lato: number }) {
  return <View accessible={false}><Svg width={lato} height={lato} viewBox="-20 -20 40 40"><DisegnoGemma /></Svg></View>;
}

/** Una scritta lunga si fa più piccola, per stare nello stemma. */
const corpo = (t: string) => [0.38, 0.38, 0.35, 0.28, 0.24, 0.2][t.length] ?? 0.2;

const s = StyleSheet.create({
  centro: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
