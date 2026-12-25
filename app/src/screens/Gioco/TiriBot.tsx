import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { etichettaFreccetta, type Freccetta, type GiocatorePartita } from '@dartcave/core';
import { puntoDi, type Punto } from '@/bot/motore';
import { FacciaBot } from '@/ui/FacciaBot';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi } from '@/ui/tema';
import { Bersaglio } from './Bersaglio';

interface Props {
  bot: GiocatorePartita;
  colore: string;
  freccette: Freccetta[];
  /** Dove sono cadute. Riprendendo una partita a metà turno mancano: si usa il centro della zona. */
  punti: Punto[];
  /** Come i tasti di cui prende il posto. */
  massima: number;
  onSvelto: () => void;
}

/** Mezzo lato del disegno del bersaglio, nelle sue unità. */
const MEZZO = 112;
const SEGNO = 16;

/** Mentre tira il bot: il bersaglio con le freccette che arrivano e quanto valgono. */
export function TiriBot({ bot, colore, freccette, punti, massima, onSvelto }: Props) {
  const [spazio, misura] = useState({ width: 0, height: 0 });
  const lato = Math.min(spazio.width, spazio.height);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${bot.nome} sta tirando`} accessibilityHint="Tocca per finire subito il suo turno"
      onPress={onSvelto} style={[stili.scheda, { maxHeight: massima }]}>
      <View style={stili.riga}>
        <FacciaBot personaggio={bot.bot!.personaggio} grado={bot.bot!.grado} dimensione={56} />
        {[0, 1, 2].map((i) => (
          <View key={i} style={stili.casella}>
            <Testo variante="titolo" accessibilityRole="none" colore={freccette[i] ? 'testo' : 'testoTenue'} maxFontSizeMultiplier={1.15}>
              {freccette[i] ? (freccette[i].settore === 0 ? 'Fuori' : etichettaFreccetta(freccette[i])) : '–'}
            </Testo>
          </View>
        ))}
      </View>
      <View style={stili.spazio} onLayout={(e) => misura(e.nativeEvent.layout)}>
        {lato > 0 && (
          <View style={{ width: lato, height: lato }}>
            <Bersaglio dimensione={lato} coloreEvidenza={colore} />
            {freccette.map((f, i) => <Segno key={i} punto={punti[i] ?? puntoDi(f)} lato={lato} />)}
          </View>
        )}
      </View>
      <Testo variante="nota" colore="testoTenue" style={stili.centro} maxFontSizeMultiplier={1.15}>Tocca per andare veloce</Testo>
    </Pressable>
  );
}

/** Una freccetta piantata: arriva da vicino e si ferma. */
function Segno({ punto, lato }: { punto: Punto; lato: number }) {
  const arrivo = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(arrivo, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, [arrivo]);
  // Un tiro molto lontano resta comunque visibile sul bordo.
  const r = Math.hypot(punto.x, punto.y);
  const k = r > MEZZO - 5 ? (MEZZO - 5) / r : 1;
  const px = (v: number) => ((v * k + MEZZO) / (MEZZO * 2)) * lato - SEGNO / 2;
  return (
    <Animated.View style={[stili.segno, {
      left: px(punto.x), top: px(punto.y), opacity: arrivo,
      transform: [{ scale: arrivo.interpolate({ inputRange: [0, 1], outputRange: [3, 1] }) }],
    }]} />
  );
}

const stili = StyleSheet.create({
  scheda: { flex: 1, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.sm, gap: spazi.s },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  casella: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colori.superficieAlta, borderRadius: raggio.icona },
  spazio: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  segno: { position: 'absolute', width: SEGNO, height: SEGNO, borderRadius: SEGNO / 2, backgroundColor: colori.primarioVivo, borderWidth: 3, borderColor: '#FFFFFF' },
  centro: { textAlign: 'center' },
});
