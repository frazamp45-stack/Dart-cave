import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { generici, marchi, nomeSponsor, principali, type Logo, type Sponsor } from '@/sponsor';
import { Maglia, type AspettoMaglia } from './Maglia';
import { Testo } from './Testo';
import { caratteri, spazi } from './tema';

/** Il logo di uno sponsor. Il testo si adatta alla toppa, non alla grandezza dei caratteri del telefono. */
export function Toppa({ logo: { sopra, nome, fondo, inchiostro, segno }, larga, alta, style }: { logo: Logo; larga: number; alta: number; style?: ViewStyle }) {
  const figura = segno ? alta * 0.56 : 0;
  const spazio = larga * 0.9 - (segno ? figura + alta * 0.12 : 0);
  // Un nome senza riga piccola va a capo: accanto al segno resta grande.
  const [prima, ...resto] = nome.split(' ');
  const righe = sopra || !resto.length ? [nome] : [prima, resto.join(' ')];
  const corpo = Math.min(alta * (sopra || righe[1] ? 0.4 : 0.56), spazio / (Math.max(...righe.map((r) => r.length)) * 0.46));
  const piccolo = Math.min(alta * 0.23, spazio / ((sopra?.length ?? 1) * 0.58));
  const riga = (misura: number, fontFamily: string) => ({ fontFamily, fontSize: misura, lineHeight: misura * 1.4, color: inchiostro });
  return (
    <View accessible accessibilityLabel={nomeSponsor({ sopra, nome, fondo, inchiostro })}
      style={[s.toppa, { width: larga, height: alta, borderRadius: alta * 0.16, backgroundColor: fondo, gap: alta * 0.12 }, style]}>
      {segno && <Svg width={figura} height={figura} viewBox="0 0 24 24">
        <Path d={segno.d} fill={segno.tratto ? 'none' : inchiostro} stroke={segno.tratto ? inchiostro : undefined} strokeWidth={segno.tratto} />
      </Svg>}
      <View style={s.scritte}>
        {!!sopra && <Testo allowFontScaling={false} numberOfLines={1} style={riga(piccolo, caratteri.etichetta)}>{sopra}</Testo>}
        {righe.map((r) => <Testo key={r} allowFontScaling={false} numberOfLines={1} style={[riga(corpo, caratteri.titolo), righe.length > 1 && { lineHeight: corpo * 1.15 }]}>{r}</Testo>)}
      </View>
    </View>
  );
}

export const loghiDi = (s: Sponsor) => ({ marchio: marchi[s.marchio], principale: principali[s.principale], altri: s.altri.map((a) => generici[a]) });

/** Dove stanno le toppe sulla maglia, nelle misure del suo disegno: x, y, larga, alta. */
const POSTI = { marchio: [51.5, 31, 23, 12], principale: [26, 46, 48, 19], altri: [[25.5, 31, 23, 12], [25.5, 68, 23, 12], [51.5, 68, 23, 12]] };

/** La maglia grande con tutti gli sponsor. */
export function MagliaSponsor({ sponsor, lato, ...aspetto }: AspettoMaglia & { sponsor?: Sponsor; lato: number }) {
  const loghi = sponsor && loghiDi(sponsor);
  const k = lato / 108;
  const toppa = (logo: Logo, [x, y, l, a]: number[]) => (
    <Toppa key={logo.nome} logo={logo} larga={l * k} alta={a * k} style={{ position: 'absolute', left: (x + 4) * k, top: (y + 2) * k }} />
  );
  return (
    <View style={{ width: lato, height: lato }}>
      <Maglia {...aspetto} lato={lato} />
      {loghi && <>
        {toppa(loghi.marchio, POSTI.marchio)}
        {toppa(loghi.principale, POSTI.principale)}
        {loghi.altri.map((l, i) => toppa(l, POSTI.altri[i]))}
      </>}
    </View>
  );
}

/** I cinque sponsor, come sul cartellone dietro ai giocatori. Con poco spazio stanno su una riga sola. */
export function Cartellone({ sponsor, basso }: { sponsor: Sponsor; basso?: boolean }) {
  const { marchio, principale, altri } = loghiDi(sponsor);
  if (basso) return <View style={s.fila}>{[principale, marchio, ...altri].map((l) => <Toppa key={l.nome} logo={l} larga={60} alta={30} />)}</View>;
  return (
    <View style={s.cartellone}>
      <Toppa logo={principale} larga={190} alta={56} />
      <View style={s.fila}>{[marchio, ...altri].map((l) => <Toppa key={l.nome} logo={l} larga={78} alta={34} />)}</View>
    </View>
  );
}

const s = StyleSheet.create({
  toppa: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#00000059' },
  scritte: { alignItems: 'center' },
  cartellone: { alignItems: 'center', gap: spazi.s },
  fila: { flexDirection: 'row', gap: spazi.s },
});
