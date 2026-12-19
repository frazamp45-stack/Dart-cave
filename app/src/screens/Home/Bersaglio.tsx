import Svg, { Circle, G, Path } from 'react-native-svg';
import { colori } from '@/ui/tema';

// Illustrazione decorativa. Gli spicchi sono ruotati intorno al bull.
export function Bersaglio() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 210 190" accessible={false}>
      <G x={91} y={101}>
        <Circle r={88} fill={colori.sfondo} stroke={colori.superficieAlta} strokeWidth={3} />
        <Circle r={82} fill="none" stroke={colori.testoTenue} strokeDasharray="1 5.44" />
        {Array.from({ length: 20 }, (_, i) => (
          <G key={i} rotation={18 * i}>
            <Path d="M0 0 L-11.73 -74.08 A75 75 0 0 1 11.73 -74.08 Z"
              fill={i % 2 ? colori.testo : colori.superficieAlta} />
            <Path d="M-11.1 -70.13 A71 71 0 0 1 11.1 -70.13 M-6.88 -43.46 A44 44 0 0 1 6.88 -43.46"
              stroke={i % 2 ? colori.secondario : colori.primario} strokeWidth={7} fill="none" />
          </G>
        ))}
        <Circle r={12} fill={colori.secondario} stroke={colori.sfondo} strokeWidth={2} />
        <Circle r={6} fill={colori.primario} stroke={colori.sfondo} strokeWidth={2} />
        <G rotation={-39} stroke={colori.sfondo} strokeLinejoin="round" strokeWidth={2}>
          <Path d="M0 0 L27 -3 L85 -4 L85 4 L27 3 Z" fill={colori.testo} />
          <Path d="M22 0 L32 -6 H64 L70 0 L64 6 H32 Z" fill={colori.primario} />
          <Path d="M39 -6 V6 M46 -6 V6 M53 -6 V6 M60 -6 V6" />
          <Path d="M79 0 L97 -19 L133 -18 L119 0 L133 18 L97 19 Z" fill={colori.primario} />
          <Path d="M79 0 H119 L133 18 H98 Z" fill={colori.sfondo} opacity={0.28} />
        </G>
      </G>
    </Svg>
  );
}
