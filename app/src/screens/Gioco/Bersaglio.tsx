import Svg, { Circle, G, Path } from 'react-native-svg';

/** Ordine dei numeri sul bersaglio, in senso orario partendo dall'alto. */
const NUMERI = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

function spicchio(r1: number, r2: number, a1: number, a2: number): string {
  const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(r1, a1)} L ${p(r2, a1)} A ${r2} ${r2} 0 0 1 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
}

/**
 * Bersaglio disegnato (proporzioni vere, raggio 100 = filo esterno del doppio).
 * `evidenzia` colora il triplo di un numero (es. 20 per l'animazione del 180).
 */
export function Bersaglio({ dimensione, evidenzia, coloreEvidenza = '#FFB020' }: { dimensione: number; evidenzia?: number; coloreEvidenza?: string }) {
  const passo = (Math.PI * 2) / 20;
  return (
    <Svg width={dimensione} height={dimensione} viewBox="-112 -112 224 224">
      <Circle r={112} fill="#16171B" />
      {NUMERI.map((n, i) => {
        const a1 = -Math.PI / 2 + (i - 0.5) * passo;
        const a2 = a1 + passo;
        const pari = i % 2 === 0;
        const singolo = pari ? '#1E1E1E' : '#EFE3C2';
        const anello = pari ? '#C62828' : '#1E9E57';
        const triplo = n === evidenzia ? coloreEvidenza : anello;
        return (
          <G key={n}>
            <Path d={spicchio(9.4, 58, a1, a2)} fill={singolo} />
            <Path d={spicchio(58, 63, a1, a2)} fill={triplo} />
            <Path d={spicchio(63, 95, a1, a2)} fill={singolo} />
            <Path d={spicchio(95, 100, a1, a2)} fill={anello} />
          </G>
        );
      })}
      <Circle r={9.4} fill="#1E9E57" />
      <Circle r={3.7} fill="#C62828" />
    </Svg>
  );
}

/** Una freccetta vista di lato, punta in alto. */
export function Freccetta({ altezza, colore }: { altezza: number; colore: string }) {
  return (
    <Svg width={altezza * 0.28} height={altezza} viewBox="0 0 28 100">
      <Path d="M14 0 L15.5 14 L12.5 14 Z" fill="#D9D9D9" />
      <Path d="M11 14 H17 L18 46 H10 Z" fill="#8A8F98" />
      <Path d="M13 46 H15 V70 H13 Z" fill="#2B2B2B" />
      <Path d="M14 62 L27 86 L27 100 L14 88 L1 100 L1 86 Z" fill={colore} />
    </Svg>
  );
}
