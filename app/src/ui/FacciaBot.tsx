import type { ReactNode } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import { bersaglio as b, colori } from './tema';

const RAGGIO = 58;
/** I quattro archi intorno al volto: se ne accendono quanti il grado. */
const arco = (i: number) => {
  const p = (gradi: number) => {
    const a = ((gradi - 90) * Math.PI) / 180;
    return `${(RAGGIO * Math.cos(a)).toFixed(1)} ${(RAGGIO * Math.sin(a)).toFixed(1)}`;
  };
  return `M ${p(i * 90 + 6)} A ${RAGGIO} ${RAGGIO} 0 0 1 ${p(i * 90 + 84)}`;
};

const NERO = '#231A15';

interface Volto {
  fondo: string;
  pelle: string;
  /** Capelli, vestiti: tutto quello che sta dietro al viso. */
  dietro?: ReactNode;
  /** Baffi, occhiali, cappelli. */
  davanti?: ReactNode;
  /** La bocca è coperta. */
  senzaBocca?: boolean;
}

const VOLTI: Record<string, Volto> = {
  turista: {
    fondo: '#2C7DA0', pelle: '#F0A080',
    dietro: <G><Path d="M-34 60 Q-32 32 0 32 Q32 32 34 60 Z" fill="#F2B705" /><G fill="#D6248A"><Circle cx={-18} cy={46} r={5} /><Circle cx={17} cy={44} r={5} /><Circle cx={2} cy={53} r={4} /></G></G>,
    davanti: (
      <G>
        <Path d="M-7 3 Q0 -3 7 3 L6 8 Q0 11 -6 8 Z" fill="#FFFFFF" />
        <Ellipse cy={-22} rx={42} ry={8} fill="#D9BC7A" />
        <Path d="M-25 -23 Q-24 -49 0 -49 Q24 -49 25 -23 Q0 -16 -25 -23 Z" fill="#EBD398" />
        <Path d="M-25 -28 Q0 -20 25 -28 L25 -22 Q0 -14 -25 -22 Z" fill={b.rosso} />
        <Path d="M-20 34 L-6 44 M20 34 L8 44" stroke={NERO} strokeWidth={2} />
        <Rect x={-13} y={40} width={26} height={17} rx={3} fill="#30343B" /><Circle cy={49} r={6} fill="#8FD3DC" stroke="#FFFFFF" strokeWidth={1.5} />
      </G>
    ),
  },
  birretta: {
    fondo: '#8A5A12', pelle: '#EDB08C',
    dietro: <G><Path d="M-38 60 Q-36 30 0 30 Q36 30 38 60 Z" fill="#2E7D5B" /><Path d="M-29 -12 Q-35 4 -28 12 M29 -12 Q35 4 28 12" stroke="#A9A39B" strokeWidth={8} /></G>,
    davanti: (
      <G>
        <Circle cx={-17} cy={7} r={6} fill="#E0604A" opacity={0.6} /><Circle cx={17} cy={7} r={6} fill="#E0604A" opacity={0.6} />
        <Circle cy={4} r={7} fill="#D9402F" />
        <Path d="M0 12 C-6 7 -20 9 -24 18 C-15 21 -6 20 0 16 C6 20 15 21 24 18 C20 9 6 7 0 12 Z" fill="#C9C3BA" />
        <Path d="M-28 -17 Q-28 -40 0 -40 Q28 -40 28 -17 Q0 -26 -28 -17 Z" fill="#5C4433" /><Path d="M-30 -16 Q0 -30 32 -16 Q14 -13 0 -17 Q-14 -13 -30 -16 Z" fill="#43301F" />
        <G><Rect x={21} y={26} width={20} height={25} rx={3} fill="#F2B705" /><Path d="M41 31 Q51 31 51 39 Q51 47 41 46" fill="none" stroke="#F7F3EC" strokeWidth={4} /><Path d="M19 28 Q18 19 26 21 Q31 15 36 21 Q44 19 43 28 Z" fill="#FFFFFF" /></G>
      </G>
    ),
  },
  geometra: {
    fondo: '#3D5A80', pelle: '#F2C6A0',
    dietro: <G><Path d="M-34 60 Q-32 32 0 32 Q32 32 34 60 Z" fill="#C6CCD6" /><Path d="M-10 32 L0 42 L10 32 Z" fill="#FFFFFF" /><Path d="M-4 40 H4 L7 60 H-7 Z" fill={b.rosso} /></G>,
    davanti: (
      <G>
        <Path d="M-28 -8 Q-31 -38 2 -39 Q31 -38 28 -8 Q24 -22 15 -25 Q-6 -22 -16 -29 Q-24 -22 -28 -8 Z" fill="#4A2F1D" />
        <G fill="#FFFFFF" fillOpacity={0.25} stroke={NERO} strokeWidth={2.5}><Rect x={-22} y={-11} width={19} height={15} rx={4} /><Rect x={3} y={-11} width={19} height={15} rx={4} /><Path d="M-3 -5 H3 M-22 -6 L-28 -8 M22 -6 L28 -8" /></G>
        <G rotation={-62} origin="29, -14"><Rect x={20} y={-17} width={26} height={6} fill="#F2B705" /><Path d="M20 -17 L12 -14 L20 -11 Z" fill="#F2D2A8" /><Rect x={43} y={-17} width={6} height={6} fill="#E58A8A" /></G>
      </G>
    ),
  },
  macellaio: {
    fondo: '#8E1B2B', pelle: '#E8A585',
    dietro: <G><Path d="M-42 60 Q-40 28 0 28 Q40 28 42 60 Z" fill="#F7F3EC" /><Path d="M-18 36 L-20 60 M0 38 V60 M18 36 L20 60" stroke={b.rosso} strokeWidth={5} /></G>,
    davanti: (
      <G>
        <Path d="M0 9 C-8 4 -22 8 -27 21 C-16 19 -8 21 0 15 C8 21 16 19 27 21 C22 8 8 4 0 9 Z" fill={NERO} />
        <Path d="M-27 -19 L-29 -42 Q0 -50 29 -42 L27 -19 Q0 -27 -27 -19 Z" fill="#FFFFFF" /><Path d="M-28 -26 Q0 -34 28 -26 L27 -19 Q0 -27 -27 -19 Z" fill="#D5D8DC" />
        <G rotation={14} origin="38, 28"><Rect x={27} y={4} width={22} height={26} rx={2} fill="#C9D0D8" /><Path d="M27 4 V30" stroke="#FFFFFF" strokeWidth={3} /><Circle cx={44} cy={9} r={2.2} fill="#8E1B2B" /><Rect x={40} y={30} width={8} height={20} rx={3} fill="#5C3A21" /></G>
      </G>
    ),
  },
  cavernicolo: {
    fondo: '#5B3A8C', pelle: '#C98A62',
    dietro: <G><Path d="M-44 60 Q-40 30 0 30 Q40 30 44 60 Z" fill="#D98E3F" /><G fill={NERO}><Circle cx={-24} cy={48} r={4} /><Circle cx={20} cy={52} r={5} /><Circle cx={27} cy={42} r={3} /></G><Path d="M-34 24 L-42 8 L-37 4 L-45 -14 L-36 -16 L-38 -34 L-25 -32 L-20 -47 L-8 -39 L3 -50 L11 -39 L25 -46 L27 -32 L39 -31 L36 -16 L45 -11 L37 4 L42 10 L34 24 Z" fill="#3A2417" /></G>,
    davanti: (
      <G>
        <Path d="M-28 2 Q-31 36 0 40 Q31 36 28 2 Q21 12 12 11 Q0 7 -12 11 Q-21 12 -28 2 Z" fill="#3A2417" />
        <Path d="M-14 17 Q0 12 14 17 Q10 27 0 27 Q-10 27 -14 17 Z" fill="#7A1E1E" /><Path d="M-10 16 L-7 24 L-4 15 Z M10 16 L7 24 L4 15 Z" fill="#FFFFFF" />
        <Path d="M-28 -12 Q-20 -30 0 -28 Q20 -30 28 -12 Q18 -23 0 -21 Q-18 -23 -28 -12 Z" fill="#3A2417" />
        <G rotation={-12} origin="0, -39" fill="#F7F3EC"><Rect x={-19} y={-42} width={38} height={6} /><Circle cx={-20} cy={-42} r={4.5} /><Circle cx={-20} cy={-35.5} r={4.5} /><Circle cx={20} cy={-42} r={4.5} /><Circle cx={20} cy={-35.5} r={4.5} /></G>
      </G>
    ),
    senzaBocca: true,
  },
  fungaiolo: {
    fondo: '#2F5D3A', pelle: '#EBB08A',
    dietro: <G><Path d="M-40 60 Q-38 30 0 30 Q38 30 40 60 Z" fill="#7A4A24" /><Path d="M-14 31 L-20 60 M14 31 L20 60" stroke="#CDB487" strokeWidth={5} /></G>,
    davanti: (
      <G>
        <Path d="M-28 0 Q-32 30 -14 42 Q0 54 14 42 Q32 30 28 0 Q23 11 12 11 Q0 7 -12 11 Q-23 11 -28 0 Z" fill="#B8642B" />
        <Path d="M-12 30 Q-8 38 -9 44 M0 30 V47 M12 30 Q8 38 9 44" stroke="#8E4719" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        <Path d="M0 12 C-5 8 -15 9 -19 16 C-11 18 -5 18 0 15 C5 18 11 18 19 16 C15 9 5 8 0 12 Z" fill="#D07F3F" />
        <Circle cy={5} r={5.5} fill="#DD8A6A" />
        <Path d="M-41 -19 Q-38 -51 0 -52 Q38 -51 41 -19 Q20 -11 0 -11 Q-20 -11 -41 -19 Z" transform="translate(0 -3)" fill={b.rosso} />
        <Path d="M-41 -22 Q-20 -14 0 -14 Q20 -14 41 -22 Q20 -21 0 -21 Q-20 -21 -41 -22 Z" fill={b.crema} />
        <G fill="#FFFFFF"><Ellipse cx={-20} cy={-36} rx={6} ry={5} /><Ellipse cx={4} cy={-43} rx={7} ry={5} /><Ellipse cx={24} cy={-33} rx={5} ry={4.5} /><Circle cx={-3} cy={-29} r={3.5} /><Circle cx={-32} cy={-27} r={2.5} /></G>
      </G>
    ),
  },
};

const BOCCHE = ['M-9 17 Q0 27 9 17', 'M-9 19 Q0 25 9 19', 'M-8 21 H8', 'M-8 22 Q0 17 8 22'];

interface Props {
  personaggio: string;
  /** Da 1 a 4: più è forte, più lo sguardo si fa cattivo. */
  grado?: number;
  dimensione: number;
}

/** Il volto di un bot. Il Gemello è un fantasma. Solo disegno: il nome va scritto accanto. */
export function FacciaBot({ personaggio, grado = 1, dimensione }: Props) {
  const v = VOLTI[personaggio];
  if (!v) return <Fantasma dimensione={dimensione} />;
  const rabbia = grado - 1;
  // I baffi del Macellaio, di Zio Birretta e del Fungaiolo coprono già la bocca.
  const bocca = !v.senzaBocca && personaggio !== 'macellaio' && personaggio !== 'birretta' && personaggio !== 'fungaiolo';
  return (
    <Svg width={dimensione} height={dimensione} viewBox="-62 -62 124 124" accessible={false}>
      <Defs><ClipPath id={`cerchio-${personaggio}`}><Circle r={52} /></ClipPath></Defs>
      <Circle r={52} fill={v.fondo} />
      <G clipPath={`url(#cerchio-${personaggio})`}>
        {v.dietro}
        <Rect x={-10} y={20} width={20} height={17} rx={8} fill={v.pelle} />
        <Path d="M-10 27 Q0 36 10 27 V31 Q0 40 -10 31 Z" fill={NERO} opacity={0.15} />
        <Circle cx={-28} cy={-1} r={6} fill={v.pelle} /><Circle cx={28} cy={-1} r={6} fill={v.pelle} />
        <Path d="M-28 -10 Q-28 -36 0 -36 Q28 -36 28 -10 Q28 30 0 31 Q-28 30 -28 -10 Z" fill={v.pelle} />
        <Ellipse cx={-12} cy={-3} rx={3.6} ry={5 - rabbia * 0.7} fill={NERO} />
        <Ellipse cx={12} cy={-3} rx={3.6} ry={5 - rabbia * 0.7} fill={NERO} />
        {bocca && <Path d={BOCCHE[rabbia]} fill="none" stroke={NERO} strokeWidth={3} strokeLinecap="round" />}
        {v.davanti}
        <Path d={`M-20 ${-13 - rabbia} L-6 ${-14 + rabbia * 1.8} M20 ${-13 - rabbia} L6 ${-14 + rabbia * 1.8}`} stroke={NERO} strokeWidth={3.5} strokeLinecap="round" />
      </G>
      {[0, 1, 2, 3].map((i) => <Path key={i} d={arco(i)} fill="none" stroke={i < grado ? colori.primarioVivo : colori.linea} strokeWidth={5} strokeLinecap="round" />)}
    </Svg>
  );
}

function Fantasma({ dimensione }: { dimensione: number }) {
  return (
    <Svg width={dimensione} height={dimensione} viewBox="-62 -62 124 124" accessible={false}>
      <Circle r={52} fill={colori.secondario} /><Circle r={58} fill="none" stroke={colori.secondarioVivo} strokeWidth={5} />
      <Path d="M-30 38 V-8 Q-30 -40 0 -40 Q30 -40 30 -8 V38 Q25 45 20 38 Q15 30 10 38 Q5 45 0 38 Q-5 30 -10 38 Q-15 45 -20 38 Q-25 30 -30 38 Z" fill="#F7F3EC" />
      <Path d="M18 -34 Q30 -26 30 -8 V38 Q25 45 20 38 Q22 0 18 -34 Z" fill="#35BFD0" opacity={0.35} />
      <Ellipse cx={-11} cy={-10} rx={5} ry={8} fill={NERO} /><Ellipse cx={11} cy={-10} rx={5} ry={8} fill={NERO} />
      <Circle cx={-9} cy={-13} r={1.8} fill="#FFFFFF" /><Circle cx={13} cy={-13} r={1.8} fill="#FFFFFF" />
      <Path d="M-8 8 Q0 18 8 8 Z" fill={NERO} />
      <G rotation={-28} origin="22, 20">
        <Path d="M-14 18 H6" stroke="#C9D0D8" strokeWidth={2.5} /><Rect x={2} y={15.5} width={20} height={5} rx={2} fill={NERO} />
        <Path d="M20 18 L30 9 H42 L36 18 L42 27 H30 Z" fill={colori.primario} />
      </G>
      <Ellipse cx={24} cy={17} rx={7} ry={6} fill="#F7F3EC" stroke="#B9D9DC" strokeWidth={1.5} />
    </Svg>
  );
}
