import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as Scritta } from 'react-native-svg';
import { Card } from '@/ui/Card';
import { decimali } from '@/ui/numeri';
import { Testo } from '@/ui/Testo';
import { caratteri, colori, misure, spazi, suScuro } from '@/ui/tema';
import type { RigaConfronto } from './confronto';

export type Voce = [nome: string, valore: string | number | undefined, nota?: string];

/** Una card con un titolo e un dato per riga. I dati che mancano sono «–». */
export function Elenco({ titolo, voci }: { titolo: string; voci: Voce[] }) {
  return (
    <Card style={stili.elenco}>
      <Testo variante="sottotitolo">{titolo}</Testo>
      {voci.map(([nome, valore, nota], i) => (
        <View key={nome} style={[stili.riga, i > 0 && stili.bordo]}>
          <View style={stili.nome}>
            <Testo>{nome}</Testo>
            {!!nota && <Testo variante="nota" colore="testoTenue">{nota}</Testo>}
          </View>
          <Testo variante="sottotitolo">{valore ?? '–'}</Testo>
        </View>
      ))}
    </Card>
  );
}

/** Tre dati affiancati. */
export function Riquadri({ voci }: { voci: Voce[] }) {
  return (
    <View style={stili.riquadri}>
      {voci.map(([nome, valore, nota]) => (
        <Card key={nome} style={stili.riquadro}>
          <Testo variante="nota" colore="testoTenue" numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
          <Testo variante="titolo" accessibilityRole="none">{valore ?? '–'}</Testo>
          {!!nota && <Testo variante="nota" colore="testoTenue">{nota}</Testo>}
        </Card>
      ))}
    </View>
  );
}

/** Il numero che conta di più in una scheda, con un secondo a destra. */
export function Grande({ nome, valore, lato, children }: { nome: string; valore: string; lato?: Voce; children?: ReactNode }) {
  return (
    <Card>
      <View style={stili.grande}>
        <View>
          <Testo variante="etichetta" colore="testoTenue">{nome}</Testo>
          <Testo variante="enorme" colore="secondarioVivo">{valore}</Testo>
        </View>
        {lato && <View style={stili.lato}>
          <Testo variante="nota" colore="testoTenue">{lato[0]}</Testo>
          <Testo variante="titolo" accessibilityRole="none">{lato[1] ?? '–'}</Testo>
        </View>}
      </View>
      {children}
    </Card>
  );
}

/** Una barra con nome e valore sopra. `parte` va da 0 a 1. */
export function Barra({ nome, valore, parte }: { nome: string; valore: string; parte: number }) {
  return (
    <View style={stili.barra}>
      <View style={stili.fila}><Testo>{nome}</Testo><Testo variante="sottotitolo">{valore}</Testo></View>
      <View style={stili.fondo}>
        <View style={[stili.pieno, { width: `${100 * Math.min(1, parte)}%` }, parte > 0 && { minWidth: 8 }]} />
      </View>
    </View>
  );
}

const ALTEZZA = 120;

/** Un valore nel tempo: una linea, con scritti solo il primo e l'ultimo. */
export function Andamento({ punti, cosa = 'della media', cifre = 1 }: { punti: { nome: string; valore: number }[]; cosa?: string; cifre?: number }) {
  const { width } = useWindowDimensions();
  if (punti.length < 2) return null;
  // Larghezza della card: schermo (o colonna) meno i margini fuori e dentro.
  const larga = Math.min(width, misure.colonna) - 4 * spazi.m;
  const valori = punti.map((p) => p.valore);
  const minimo = Math.min(...valori);
  // Sotto i 6 punti di differenza la linea resta quasi piatta: le piccole variazioni non sembrano salti.
  const campo = Math.max(6, Math.max(...valori) - minimo);
  const x = (i: number) => 22 + (i * (larga - 44)) / (punti.length - 1);
  const y = (v: number) => ALTEZZA - 34 - ((v - minimo) / campo) * (ALTEZZA - 62);
  const ultimo = punti.length - 1;
  return (
    <View accessible accessibilityLabel={`Andamento ${cosa}: ${punti.map((p) => `${p.nome} ${decimali(p.valore, cifre)}`).join(', ')}`}>
      <Svg width={larga} height={ALTEZZA}>
        <Line x1={0} x2={larga} y1={ALTEZZA - 22} y2={ALTEZZA - 22} stroke={colori.linea} />
        <Polyline points={punti.map((p, i) => `${x(i)},${y(p.valore)}`).join(' ')} fill="none" stroke={colori.secondarioVivo} strokeWidth={2} strokeLinejoin="round" />
        {punti.map((p, i) => <Circle key={i} cx={x(i)} cy={y(p.valore)} r={5} fill={colori.secondarioVivo} stroke={colori.superficie} strokeWidth={2} />)}
        {punti.map((p, i) => <Scritta key={i} x={x(i)} y={ALTEZZA - 5} fill={colori.testoTenue} fontSize={13} fontFamily={caratteri.testo} textAnchor="middle">{p.nome}</Scritta>)}
        {[0, ultimo].map((i) => <Scritta key={i} x={x(i)} y={y(punti[i].valore) - 11} fill={colori.testo} fontSize={14} fontFamily={caratteri.tasto} textAnchor="middle">{decimali(punti[i].valore, cifre)}</Scritta>)}
      </Svg>
    </View>
  );
}

/** Un dato di due giocatori: il più alto è in bianco, la barra si divide in proporzione. */
export function RigaDoppia({ riga, coloreA, coloreB, prima }: { riga: RigaConfronto; coloreA: string; coloreB: string; prima: boolean }) {
  const { voce, a, b, testoA, testoB } = riga;
  return (
    <View style={[stili.doppia, !prima && stili.bordo]}>
      <View style={stili.fila}>
        <Testo variante="sottotitolo" colore={a >= b ? 'testo' : 'testoTenue'} style={stili.numero}>{testoA}</Testo>
        <Testo variante="nota">{voce}</Testo>
        <Testo variante="sottotitolo" colore={b >= a ? 'testo' : 'testoTenue'} style={[stili.numero, stili.destra]}>{testoB}</Testo>
      </View>
      {a + b > 0 && <View style={stili.divisa}>
        {/* In parti di 100: sotto 1 in tutto la barra non si riempirebbe. */}
        <View style={{ flex: (100 * a) / (a + b), backgroundColor: suScuro(coloreA) }} />
        <View style={{ flex: (100 * b) / (a + b), backgroundColor: suScuro(coloreB) }} />
      </View>}
    </View>
  );
}

/** V o P in un cerchio; un trattino se non c'è un risultato. */
export function Esito({ esito }: { esito?: 'V' | 'P' }) {
  return <Testo accessible={false} variante="bottone" colore={esito === 'V' ? 'suSecondario' : esito ? 'testo' : 'testoTenue'} style={[stili.esito, esito === 'V' && stili.vinta]}>{esito ?? '–'}</Testo>;
}

const stili = StyleSheet.create({
  esito: { width: 36, lineHeight: 36, borderRadius: 18, overflow: 'hidden', textAlign: 'center', backgroundColor: colori.superficieAlta },
  vinta: { backgroundColor: colori.secondario },
  elenco: { gap: 0, paddingBottom: spazi.s },
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, paddingVertical: spazi.s + 2 },
  bordo: { borderTopWidth: 1, borderTopColor: colori.linea },
  nome: { flexShrink: 1 },
  riquadri: { flexDirection: 'row', gap: spazi.s },
  riquadro: { flex: 1, gap: spazi.xs, paddingHorizontal: spazi.sm, paddingVertical: spazi.sm },
  grande: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  lato: { alignItems: 'flex-end', paddingBottom: spazi.s },
  barra: { gap: spazi.xs, paddingVertical: spazi.xs },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spazi.s },
  fondo: { height: 8, borderRadius: 4, backgroundColor: colori.superficieAlta, overflow: 'hidden' },
  pieno: { height: 8, borderRadius: 4, backgroundColor: colori.secondarioVivo },
  doppia: { gap: spazi.xs, paddingVertical: spazi.s + 2 },
  numero: { width: 84 },
  destra: { textAlign: 'right' },
  divisa: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 },
});
