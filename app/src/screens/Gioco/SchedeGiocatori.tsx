import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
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
  /** Chiusure riuscite su freccette al doppio (0–1), se ne ha tirate. */
  chiusure?: number;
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
  /** Toccando una scheda si apre il dettaglio della partita. */
  onDettaglio: () => void;
}

/** Le schede colorate dei giocatori, una accanto all'altra (2 per riga se sono di più). */
export function SchedeGiocatori({ schede, attivoId, mostraSet, impulso, densita, onDettaglio }: Props) {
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
          onDettaglio={onDettaglio}
          impulso={impulso?.id === s.id ? impulso.n : 0}
        />
      ))}
    </View>
  );
}

function Scheda({ s, attiva, compatta, stretta, minima, mostraSet, impulso, onDettaglio }: { s: DatiScheda; attiva: boolean; compatta: boolean; stretta: boolean; minima: boolean; mostraSet: boolean; impulso: number; onDettaglio: () => void }) {
  // Chi tira ha la scheda piena di colore, gli altri una scheda scura con il proprio colore.
  const colore = attiva ? testoSu(s.colore) : suScuro(s.colore);
  const testo = attiva ? colore : colori.testo;
  const scala = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!impulso) return;
    scala.setValue(1.15);
    Animated.spring(scala, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [impulso, scala]);

  const tocco = {
    accessibilityRole: 'button' as const,
    accessibilityLabel: `${s.nome}, resta ${s.rimanente}, media ${decimali(s.media)}, ultimo turno ${s.ultimo ?? 'nessuno'}`,
    accessibilityHint: 'Apre le statistiche della partita',
    onPress: onDettaglio,
  };

  // In tanti su uno schermo basso: nome e punti su una riga sola, il resto si vede a fine partita.
  if (minima) return (
    <Pressable {...tocco} style={[stili.scheda, stili.schedaMinima, { backgroundColor: attiva ? s.colore : colori.superficie }]}>
      <Testo variante="sottotitolo" style={{ color: colore, flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{s.nome}</Testo>
      <Animated.Text maxFontSizeMultiplier={MASSIMO} style={[tipografia.titolo, { color: colore, transform: [{ scale: scala }] }]}>{s.rimanente}</Animated.Text>
    </Pressable>
  );

  return (
    <Pressable
      {...tocco}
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
          <View style={[stili.dati, { gap: spazi.s }]}>
            <Dato sigla="Med" valore={decimali(s.media)} colore={testo} piccolo />
            <Dato sigla="Ult" valore={s.ultimo ?? '–'} colore={testo} piccolo />
          </View>
        )}
      </View>
      {!compatta && !stretta && (
        <View style={stili.dati}>
          <Dato sigla="Med" valore={decimali(s.media)} colore={testo} />
          <Dato sigla="Ult" valore={s.ultimo ?? '–'} colore={testo} />
          <Dato sigla="Chk%" valore={s.chiusure === undefined ? '–' : decimali(s.chiusure * 100, 0)} colore={testo} />
        </View>
      )}
    </Pressable>
  );
}

/** Le schede hanno un'altezza calcolata: oltre questo ingrandimento i numeri uscirebbero. */
const MASSIMO = 1.15;

/** Una sigla e il suo numero, grande: si legge anche da lontano. Il nome per esteso è nel dettaglio. */
function Dato({ sigla, valore, colore, piccolo }: { sigla: string; valore: string; colore: string; piccolo?: boolean }) {
  return (
    <View style={stili.dato}>
      <Testo variante="etichetta" style={{ color: colore }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{sigla}</Testo>
      <Testo variante={piccolo ? 'sottotitolo' : 'titolo'} accessibilityRole="none" style={{ color: colore }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{valore}</Testo>
    </View>
  );
}

const stili = StyleSheet.create({
  blocco: { flexDirection: 'row', gap: spazi.s },
  scheda: { flex: 1, padding: spazi.m, borderRadius: raggio.card },
  schedaMinima: { flexBasis: '45%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  schedaStretta: { paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  rimanentePiccolo: { ...tipografia.punteggio, fontSize: 46, lineHeight: 56 },
  dati: { flexDirection: 'row', justifyContent: 'space-between', gap: spazi.xs },
  dato: { alignItems: 'center' },
});
