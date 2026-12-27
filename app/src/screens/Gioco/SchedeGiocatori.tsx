import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { PunteggioGiocatore } from '@dartcave/core';
import { decimali } from '@/ui/numeri';
import { FondoMaglia } from '@/ui/Maglia';
import { magliaInScheda, type DatiMaglia } from '@/ui/maglie';
import { TestoBordato } from '@/ui/TestoBordato';
import { colori, raggio, spazi, suScuro, testoSu, tipografia } from '@/ui/tema';

export interface DatiScheda {
  id: string;
  nome: string;
  colore: string;
  maglia?: DatiMaglia;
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
  /** Spazio a disposizione: con due giocatori, se ce n'è, il punteggio cresce. */
  altezza: number;
  larghezza: number;
  schede: DatiScheda[];
  attivoId: string;
  mostraSet: boolean;
  /** Cambia a ogni turno inserito: fa "pulsare" il punteggio di chi ha tirato. */
  impulso: { id: string; n: number } | null;
  /** Toccando una scheda si apre il dettaglio della partita. */
  onDettaglio: () => void;
}

/** Le schede colorate dei giocatori, una accanto all'altra (2 per riga se sono di più). */
export function SchedeGiocatori({ schede, attivoId, mostraSet, impulso, densita, altezza, larghezza, onDettaglio }: Props) {
  const { fontScale } = useWindowDimensions();
  const compatte = schede.length > 2;
  // Il punteggio prende gran parte dell'altezza in più, finché tre cifre stanno nella scheda.
  const dentro = (larghezza - spazi.s) / 2 - spazi.m * 2;
  const corpo = Math.max(tipografia.punteggio.fontSize, Math.min(tipografia.punteggio.fontSize + (altezza - ALTEZZA_NATURALE) * 0.7, dentro / 1.55 / Math.min(fontScale, MASSIMO)));
  return (
    <View style={[stili.blocco, { minHeight: Math.max(0, altezza) }, compatte && stili.aCapo]}>
      {schede.map((s) => (
        <Scheda
          key={s.id}
          s={s}
          corpo={corpo}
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

function Scheda({ s, corpo, attiva, compatta, stretta, minima, mostraSet, impulso, onDettaglio }: { s: DatiScheda; corpo: number; attiva: boolean; compatta: boolean; stretta: boolean; minima: boolean; mostraSet: boolean; impulso: number; onDettaglio: () => void }) {
  // Chi tira ha la scheda piena di colore, gli altri una scheda scura con il proprio colore.
  const maglia = s.maglia && magliaInScheda(s.colore, s.maglia, attiva);
  const colore = maglia ? '#FFFFFF' : attiva ? testoSu(s.colore) : suScuro(s.colore);
  const testo = maglia || attiva ? colore : colori.testo;
  const sfondo = { backgroundColor: maglia?.colore ?? (attiva ? s.colore : colori.superficie) };
  const disegno = maglia && <FondoMaglia {...maglia} />;
  // Sopra un disegno le scritte hanno il bordo, come i numeri sulle maglie.
  const bordo = maglia ? 1.5 : 0;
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
    <Pressable {...tocco} style={[stili.scheda, stili.schedaMinima, sfondo]}>
      {disegno}
      <TestoBordato bordo={bordo} variante="sottotitolo" style={{ color: colore, flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{s.nome}</TestoBordato>
      <Animated.View style={{ transform: [{ scale: scala }] }}>
        <TestoBordato bordo={bordo} variante="titolo" accessibilityRole="none" maxFontSizeMultiplier={MASSIMO} style={{ color: colore }}>{s.rimanente}</TestoBordato>
      </Animated.View>
    </Pressable>
  );

  return (
    <Pressable
      {...tocco}
      style={[
        stili.scheda,
        sfondo,
        compatta && { flexBasis: '45%', flexGrow: 1 },
        stretta && stili.schedaStretta,
      ]}
    >
      {disegno}
      <View style={stili.riga}>
        <TestoBordato bordo={bordo} variante="sottotitolo" style={{ color: colore, flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{s.nome}</TestoBordato>
        <TestoBordato bordo={bordo} variante="sottotitolo" style={{ color: testo }} maxFontSizeMultiplier={MASSIMO}>
          {mostraSet ? `${s.punteggio.setVinti}·${s.punteggio.legVintiNelSet}` : s.punteggio.legVintiNelSet}
        </TestoBordato>
      </View>
      <View style={stili.riga}>
        <Animated.View style={{ transform: [{ scale: scala }] }}>
          <TestoBordato bordo={bordo * 1.7} variante="punteggio" maxFontSizeMultiplier={MASSIMO}
            style={[stretta || compatta ? stili.rimanentePiccolo : { fontSize: corpo, lineHeight: corpo * RIGA }, { color: colore }]}>
            {s.rimanente}
          </TestoBordato>
        </Animated.View>
        {(stretta || compatta) && (
          <View style={[stili.dati, { gap: spazi.s }]}>
            <Dato sigla="Med" valore={decimali(s.media)} colore={testo} bordo={bordo} piccolo />
            <Dato sigla="Ult" valore={s.ultimo ?? '–'} colore={testo} bordo={bordo} piccolo />
          </View>
        )}
      </View>
      {!compatta && !stretta && (
        <View style={stili.dati}>
          <Dato sigla="Med" valore={decimali(s.media)} colore={testo} bordo={bordo} />
          <Dato sigla="Ult" valore={s.ultimo ?? '–'} colore={testo} bordo={bordo} />
          <Dato sigla="Chk%" valore={s.chiusure === undefined ? '–' : decimali(s.chiusure * 100, 0)} colore={testo} bordo={bordo} />
        </View>
      )}
    </Pressable>
  );
}

/** Le schede hanno un'altezza calcolata: oltre questo ingrandimento i numeri uscirebbero. */
const MASSIMO = 1.15;

/** Altezza della scheda comoda quando il punteggio non cresce. */
const ALTEZZA_NATURALE = 204;
const RIGA = tipografia.punteggio.lineHeight / tipografia.punteggio.fontSize;

/** Una sigla e il suo numero, grande: si legge anche da lontano. Il nome per esteso è nel dettaglio. */
function Dato({ sigla, valore, colore, bordo, piccolo }: { sigla: string; valore: string; colore: string; bordo: number; piccolo?: boolean }) {
  return (
    <View style={stili.dato}>
      <TestoBordato bordo={bordo} variante="etichetta" style={{ color: colore }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{sigla}</TestoBordato>
      <TestoBordato bordo={bordo} variante={piccolo ? 'sottotitolo' : 'titolo'} accessibilityRole="none" style={{ color: colore }} numberOfLines={1} maxFontSizeMultiplier={MASSIMO}>{valore}</TestoBordato>
    </View>
  );
}

const stili = StyleSheet.create({
  blocco: { flexDirection: 'row', gap: spazi.s },
  aCapo: { flexWrap: 'wrap', alignContent: 'stretch' },
  scheda: { flex: 1, justifyContent: 'space-between', padding: spazi.m, borderRadius: raggio.card, overflow: 'hidden' },
  schedaMinima: { flexBasis: '45%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  schedaStretta: { paddingVertical: spazi.s, paddingHorizontal: spazi.sm },
  riga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  rimanentePiccolo: { ...tipografia.punteggio, fontSize: 46, lineHeight: 56 },
  dati: { flexDirection: 'row', justifyContent: 'space-between', gap: spazi.xs },
  dato: { alignItems: 'center' },
});
