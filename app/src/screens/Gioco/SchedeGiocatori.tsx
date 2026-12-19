import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { PunteggioGiocatore } from '@dartcave/core';
import { colori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';

export interface DatiScheda {
  id: string;
  nome: string;
  colore: string;
  punteggio: PunteggioGiocatore;
  media: number;
  ultimo?: string;
  freccetteLeg: number;
  /** Punti rimasti da mostrare (cambia mentre si inseriscono le freccette). */
  rimanente: number;
}

interface Props {
  schede: DatiScheda[];
  attivoId: string;
  mostraSet: boolean;
  /** Cambia a ogni turno inserito: fa "pulsare" il punteggio di chi ha tirato. */
  impulso: { id: string; n: number } | null;
}

/** Le schede colorate dei giocatori, una accanto all'altra (2 per riga se sono di più). */
export function SchedeGiocatori({ schede, attivoId, mostraSet, impulso }: Props) {
  const compatte = schede.length > 2;
  return (
    <View style={[stili.blocco, compatte && { flexWrap: 'wrap', gap: spazi.s }]}>
      {schede.map((s, i) => (
        <Scheda
          key={s.id}
          s={s}
          angoli={compatte ? 'tutti' : schede.length === 1 ? 'tutti' : i === 0 ? 'sinistra' : 'destra'}
          attiva={s.id === attivoId}
          compatta={compatte}
          mostraSet={mostraSet}
          impulso={impulso?.id === s.id ? impulso.n : 0}
        />
      ))}
    </View>
  );
}

type Angoli = 'tutti' | 'sinistra' | 'destra';
const ANGOLI: Record<Angoli, object> = {
  tutti: { borderRadius: raggio.card },
  sinistra: { borderTopLeftRadius: raggio.card, borderBottomLeftRadius: raggio.card },
  destra: { borderTopRightRadius: raggio.card, borderBottomRightRadius: raggio.card },
};

function Scheda({ s, angoli, attiva, compatta, mostraSet, impulso }: { s: DatiScheda; angoli: Angoli; attiva: boolean; compatta: boolean; mostraSet: boolean; impulso: number }) {
  // Chi tira ha la scheda piena di colore, gli altri una scheda scura con il proprio colore.
  const testo = attiva ? testoSu(s.colore) : s.colore;
  const scala = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!impulso) return;
    scala.setValue(1.15);
    Animated.spring(scala, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [impulso, scala]);

  return (
    <View
      style={[
        stili.scheda,
        ANGOLI[angoli],
        attiva ? { backgroundColor: s.colore } : { backgroundColor: colori.superficie },
        compatta && { flexBasis: '48%', flexGrow: 1 },
      ]}
    >
      <View style={stili.riga}>
        <Text style={[stili.nome, { color: testo }]} numberOfLines={1}>
          {s.nome}
        </Text>
        <View style={stili.badge}>
          <Text style={stili.badgeTesto}>{mostraSet ? `${s.punteggio.setVinti}·${s.punteggio.legVintiNelSet}` : s.punteggio.legVintiNelSet}</Text>
        </View>
      </View>
      <Animated.Text style={[stili.rimanente, { color: testo, fontSize: compatta ? 64 : 92, transform: [{ scale: scala }] }]}>{s.rimanente}</Animated.Text>
      {!compatta && (
        <View style={stili.dati}>
          <Riga etichetta="Media" valore={s.media.toFixed(1)} colore={testo} />
          <Riga etichetta="Ultimo" valore={s.ultimo ?? '–'} colore={testo} />
          <Riga etichetta="Freccette" valore={String(s.freccetteLeg)} colore={testo} />
        </View>
      )}
      {compatta && <Riga etichetta="Media" valore={s.media.toFixed(1)} colore={testo} />}
      {attiva && <View style={[stili.punta, { borderTopColor: s.colore }]} />}
    </View>
  );
}

function Riga({ etichetta, valore, colore }: { etichetta: string; valore: string; colore: string }) {
  return (
    <View style={stili.riga}>
      <Text style={[stili.etichetta, { color: colore }]}>{etichetta}</Text>
      <Text style={[stili.valore, { color: colore }]}>{valore}</Text>
    </View>
  );
}

const stili = StyleSheet.create({
  blocco: { flexDirection: 'row' },
  scheda: { flex: 1, padding: spazi.m, paddingBottom: spazi.m + 4 },
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  nome: { fontFamily: caratteri.titolo, fontSize: 24, textTransform: 'uppercase', flexShrink: 1 },
  badge: { backgroundColor: colori.sfondo, borderRadius: 8, minWidth: 34, paddingHorizontal: 8, paddingVertical: 2, alignItems: 'center' },
  badgeTesto: { color: colori.testo, fontFamily: caratteri.numero, fontSize: 22 },
  rimanente: { fontFamily: caratteri.titolo, lineHeight: undefined, marginVertical: -4 },
  dati: { gap: 2 },
  etichetta: { fontSize: 15, fontWeight: '600', opacity: 0.85 },
  valore: { fontFamily: caratteri.numero, fontSize: 20 },
  punta: {
    position: 'absolute',
    bottom: -12,
    left: '50%',
    marginLeft: -12,
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderTopWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
