import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { PunteggioGiocatore } from '@dartcave/core';
import { decimali } from '@/ui/numeri';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi, suScuro, testoSu, tipografia } from '@/ui/tema';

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

/** Quanto spazio c'è in altezza: con poco, i dati stanno accanto al punteggio. */
export type Densita = 'comoda' | 'compatta' | 'minima';

interface Props {
  densita: Densita;
  schede: DatiScheda[];
  attivoId: string;
  mostraSet: boolean;
  /** Cambia a ogni turno inserito: fa "pulsare" il punteggio di chi ha tirato. */
  impulso: { id: string; n: number } | null;
}

/** Le schede colorate dei giocatori, una accanto all'altra (2 per riga se sono di più). */
export function SchedeGiocatori({ schede, attivoId, mostraSet, impulso, densita }: Props) {
  const compatte = schede.length > 2;
  return (
    <View style={[stili.blocco, compatte && { flexWrap: 'wrap' }]}>
      {schede.map((s) => (
        <Scheda
          key={s.id}
          s={s}
          attiva={s.id === attivoId}
          compatta={compatte}
          stretta={densita !== 'comoda'}
          minima={compatte && densita === 'minima'}
          mostraSet={mostraSet}
          impulso={impulso?.id === s.id ? impulso.n : 0}
        />
      ))}
    </View>
  );
}

function Scheda({ s, attiva, compatta, stretta, minima, mostraSet, impulso }: { s: DatiScheda; attiva: boolean; compatta: boolean; stretta: boolean; minima: boolean; mostraSet: boolean; impulso: number }) {
  // Chi tira ha la scheda piena di colore, gli altri una scheda scura con il proprio colore.
  const colore = attiva ? testoSu(s.colore) : suScuro(s.colore);
  const testo = attiva ? colore : colori.testo;
  const scala = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!impulso) return;
    scala.setValue(1.15);
    Animated.spring(scala, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [impulso, scala]);

  // In tanti su uno schermo basso: nome e punti su una riga sola, il resto si vede a fine partita.
  if (minima) return (
    <View style={[stili.scheda, stili.schedaMinima, { backgroundColor: attiva ? s.colore : colori.superficie }]}>
      <Testo variante="sottotitolo" style={{ color: colore, flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{s.nome}</Testo>
      <Animated.Text maxFontSizeMultiplier={MASSIMO} style={[tipografia.titolo, { color: colore, transform: [{ scale: scala }] }]}>{s.rimanente}</Animated.Text>
    </View>
  );

  return (
    <View
      style={[
        stili.scheda,
        { backgroundColor: attiva ? s.colore : colori.superficie },
        compatta && { flexBasis: '45%', flexGrow: 1 },
        stretta && stili.schedaStretta,
      ]}
    >
      <View style={stili.riga}>
        <Testo variante="sottotitolo" style={{ color: colore, flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{s.nome}</Testo>
        <Testo variante="sottotitolo" style={{ color: testo }} maxFontSizeMultiplier={MASSIMO}>
          {mostraSet ? `${s.punteggio.setVinti}·${s.punteggio.legVintiNelSet}` : s.punteggio.legVintiNelSet}
        </Testo>
      </View>
      <View style={stili.riga}>
        <Animated.Text maxFontSizeMultiplier={MASSIMO} style={[stretta || compatta ? stili.rimanentePiccolo : tipografia.punteggio, { color: colore, transform: [{ scale: scala }] }]}>
          {s.rimanente}
        </Animated.Text>
        {(stretta || compatta) && (
          <View style={{ flexShrink: 1 }}>
            <Riga etichetta="Med." valore={decimali(s.media)} colore={testo} piccola />
            <Riga etichetta="Ult." valore={s.ultimo ?? '–'} colore={testo} piccola />
          </View>
        )}
      </View>
      {!compatta && !stretta && (
        <View>
          <Riga etichetta="Media" valore={decimali(s.media)} colore={testo} />
          <Riga etichetta="Ultimo" valore={s.ultimo ?? '–'} colore={testo} />
          <Riga etichetta="Freccette" valore={String(s.freccetteLeg)} colore={testo} />
        </View>
      )}
    </View>
  );
}

/** Le schede hanno un'altezza calcolata: oltre questo ingrandimento i numeri uscirebbero. */
const MASSIMO = 1.15;

function Riga({ etichetta, valore, colore, piccola }: { etichetta: string; valore: string; colore: string; piccola?: boolean }) {
  return (
    <View style={[stili.riga, piccola && { gap: spazi.xs }]}>
      <Testo variante="nota" style={{ color: colore }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{etichetta}</Testo>
      <Testo variante="sottotitolo" style={[{ color: colore }, stili.valore, piccola && stili.valorePiccolo]} maxFontSizeMultiplier={MASSIMO}>{valore}</Testo>
    </View>
  );
}

const stili = StyleSheet.create({
  blocco: { flexDirection: 'row', gap: spazi.s },
  scheda: { flex: 1, padding: spazi.m, borderRadius: raggio.card },
  schedaMinima: { flexBasis: '45%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  schedaStretta: { paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  rimanentePiccolo: { ...tipografia.punteggio, fontSize: 60, lineHeight: 60 },
  valore: { lineHeight: 24 },
  valorePiccolo: { fontSize: 16, lineHeight: 20 },
});
