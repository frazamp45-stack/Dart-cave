import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { magliaInScheda, type DatiMaglia } from './maglie';
import { colori, secondoPer, testoSu } from './tema';
import { disegni, type Disegno } from './disegni';

export interface AspettoMaglia {
  colore: string;
  disegno?: string;
  secondo?: string;
}

const formeDi = (disegno?: string) => (disegno && Object.hasOwn(disegni, disegno) ? disegni[disegno as Disegno].forme : []);

function Forme({ disegno, secondo }: Pick<AspettoMaglia, 'disegno' | 'secondo'>) {
  return formeDi(disegno).map(({ d, tratto }) => (
    <Path key={d} d={d} fill={tratto ? 'none' : secondo} stroke={tratto ? secondo : undefined} strokeWidth={tratto} />
  ));
}

/** Una banda sola: in un riquadro molto alto o molto basso sparirebbe o coprirebbe tutto, quindi segue le proporzioni. */
const ELASTICI = ['fascia', 'colonna', 'fianchi'];

/**
 * Il disegno della maglia che riempie tutto il riquadro in cui sta, dietro al resto.
 * Sui telefoni il 100% di un elemento assoluto non conta i margini interni del
 * riquadro (sul web sì): per questo a riempirlo è una View con i soli bordi, e l'Svg sta dentro.
 */
export const FondoMaglia = memo(function FondoMaglia({ colore, disegno, secondo }: AspettoMaglia) {
  if (!formeDi(disegno).length) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio={ELASTICI.includes(disegno!) ? 'none' : 'xMidYMid slice'}>
        <Rect x={-100} y={-100} width={300} height={300} fill={colore} />
        <Forme disegno={disegno} secondo={secondo} />
      </Svg>
    </View>
  );
});

/** Uno schermo pieno con la maglia di un giocatore: il disegno e il colore delle scritte. */
export function vestito({ colore, maglia }: { colore: string; maglia?: DatiMaglia }) {
  if (!maglia) return { testo: testoSu(colore), disegno: null };
  const m = magliaInScheda(colore, maglia, true);
  return { testo: m.testo, disegno: <FondoMaglia colore={m.colore} secondo={m.secondo} disegno={maglia.disegno} /> };
}

const SAGOMA = 'M34 8 L10 18 L-2 42 L16 50 L20 42 V96 H80 V42 L84 50 L102 42 L90 18 L66 8 Q50 22 34 8 Z';

/** Una maglietta intera, per scegliere e riconoscere un giocatore. */
export const Maglia = memo(function Maglia({ colore, disegno, secondo: scelto, lato }: AspettoMaglia & { lato: number }) {
  const secondo = scelto && secondoPer(colore, scelto);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={lato} height={lato} viewBox="-4 0 108 104">
      <Defs><ClipPath id={id}><Path d={SAGOMA} /></ClipPath></Defs>
      <G clipPath={`url(#${id})`}>
        <Rect x={-10} y={-10} width={120} height={120} fill={colore} />
        <Forme disegno={disegno} secondo={secondo} />
      </G>
      <Path d={SAGOMA} fill="none" stroke={colori.bordoMaglia} strokeWidth={2} />
      <Path d="M34 8 Q50 22 66 8" fill="none" stroke={secondo ?? colori.bordoMaglia} strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
});
