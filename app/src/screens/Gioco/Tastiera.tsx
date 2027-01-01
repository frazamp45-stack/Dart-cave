import { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';
import { etichettaFreccetta, valoreFreccetta, type Freccetta, type Moltiplicatore, type Settore } from '@dartcave/core';
import { TastoRilievo } from '@/ui/TastoRilievo';
import { Testo } from '@/ui/Testo';
import { colori, contorno, raggio, spazi, testoSu } from '@/ui/tema';

export type Modo = 'totale' | 'freccette';

interface Props {
  modo: Modo;
  /** Se manca si segna solo freccetta per freccetta. */
  onCambiaModo?: (m: Modo) => void;
  /** Colore di chi tira. */
  colore: string;
  freccette: Freccetta[];
  /** Il suono della freccetta, a ogni numero toccato. */
  onColpo: () => void;
  onFreccetta: (f: Freccetta) => void;
  valore: string;
  onCambiaValore: (v: string) => void;
  onInvia: () => void;
  onAnnulla: () => void;
  /** false quando non c'è ancora niente da annullare. */
  puoAnnullare: boolean;
  errore?: string;
  /** Turno completo da confermare: al posto della somma compare Invia, o il testo dato. */
  onConferma?: () => void;
  testoConferma?: string;
  /** true quando non si può inviare (es. senza rete). */
  bloccata?: boolean;
  /** true quando chi tira è sui doppi: compare il tasto Mancato ×3. */
  aiDoppi: boolean;
  /** Tre freccette fuori (o tutte quelle rimaste nel turno). */
  onMancatoTre: () => void;
  /** Schermo molto basso: numeri più piccoli. */
  piccola: boolean;
  /** Altezza massima: oltre, i tasti si allungherebbero troppo e lo spazio va alle schede. */
  massima: number;
}

const RAPIDI = [26, 41, 45, 60, 81, 85, 100, 140, 180];
const NUMERI: Settore[][] = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15],
  [16, 17, 18, 19, 20],
];

/** Barra di inserimento + tastierino (per freccetta o per totale). */
export function Tastiera(p: Props) {
  return (
    <View style={[stili.contenitore, { maxHeight: p.massima }]}>
      <Barra {...p} />
      {p.modo === 'freccette' ? <TastieraFreccette {...p} /> : <TastieraTotale {...p} />}
    </View>
  );
}

function Barra({ modo, onCambiaModo, freccette, valore, onInvia, errore, onConferma, testoConferma = 'Invia', bloccata }: Props) {
  const somma = freccette.reduce((n, f) => n + valoreFreccetta(f), 0);
  const invia = (testo: string, etichetta: string, spento: boolean | undefined, premi: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={etichetta} disabled={spento} onPress={premi}
      style={({ pressed }) => [stili.somma, stili.invia, pressed && { opacity: 0.7 }, spento && { opacity: 0.4 }]}>
      <Testo variante="bottone" colore="suPrimario" maxFontSizeMultiplier={1.15}>{testo}</Testo>
    </Pressable>
  );
  return (
    <View style={stili.barra}>
      {onCambiaModo && <Pressable
        accessibilityRole="button"
        accessibilityLabel={modo === 'freccette' ? 'Passa al totale' : 'Passa alle freccette'}
        onPress={() => onCambiaModo(modo === 'freccette' ? 'totale' : 'freccette')}
        style={({ pressed }) => [stili.cambio, pressed && { opacity: 0.5 }]}
      >
        {modo === 'freccette' ? <Testo variante="bottone" maxFontSizeMultiplier={1.15}>123</Testo> : <Feather name="target" size={22} color={colori.testo} />}
      </Pressable>}
      {errore ? (
        <Testo variante="etichetta" colore="pericolo" style={stili.errore} numberOfLines={2} maxFontSizeMultiplier={1.15}>{errore}</Testo>
      ) : modo === 'freccette' ? (
        [0, 1, 2].map((i) => (
          <Numero key={i} testo={freccette[i] ? (freccette[i].settore === 0 ? '0' : etichettaFreccetta(freccette[i])) : ''} />
        ))
      ) : (
        <Numero testo={valore} />
      )}
      {modo === 'totale' ? invia('Invia', 'OK', !valore || bloccata, onInvia)
        : onConferma ? invia(`${testoConferma} ${somma}`, `${testoConferma} ${somma}`, bloccata, onConferma)
          : <View style={stili.somma}><Testo variante="titolo" accessibilityRole="none" maxFontSizeMultiplier={1.15}>{somma}</Testo></View>}
    </View>
  );
}

const Numero = ({ testo }: { testo: string }) => (
  <Testo variante="titolo" accessibilityRole="none" colore={testo ? 'testo' : 'testoTenue'} style={stili.casella} maxFontSizeMultiplier={1.15}>{testo || '–'}</Testo>
);

function TastieraFreccette({ colore, onColpo, onFreccetta, onAnnulla, puoAnnullare, aiDoppi, onMancatoTre, freccette, piccola }: Props) {
  const [molt, setMolt] = useState<Moltiplicatore>(1);
  // Con una sola freccetta rimasta basta Mancato.
  const conMancatoTre = aiDoppi && freccette.length < 2;
  const tira = (settore: Settore, m: Moltiplicatore = molt) => {
    onColpo();
    onFreccetta({ settore, moltiplicatore: settore === 0 ? 1 : m });
    setMolt(1);
  };
  const scheda = (testo: string, etichetta: string, onPress: () => void, attiva = false) => (
    <Pressable key={etichetta} accessibilityRole="button" accessibilityLabel={etichetta} accessibilityState={{ selected: attiva }} onPress={onPress}
      style={({ pressed }) => [stili.scheda, attiva && { backgroundColor: colori.secondario }, pressed && { opacity: 0.7 }]}>
      <Testo variante="bottone" colore={attiva ? 'suSecondario' : 'testo'} style={stili.schedaTesto} numberOfLines={1} maxFontSizeMultiplier={1.1}>{testo}</Testo>
    </Pressable>
  );
  return (
    <View style={stili.tasti}>
      <View style={[stili.riga, stili.schede]}>
        {scheda('Singolo', 'SINGOLO', () => setMolt(1), molt === 1)}
        {scheda('Doppio', 'DOPPIO', () => setMolt(2), molt === 2)}
        {scheda('Triplo', 'TRIPLO', () => setMolt(3), molt === 3)}
        {scheda('Bull 50', 'BULL', () => tira(25, 2))}
        {scheda('Est. 25', '25', () => tira(25, 1))}
      </View>
      {NUMERI.map((r, i) => (
        <View key={r[0]} style={[stili.riga, stili.fila]}>
          {r.map((n, k) => (
            <TastoRilievo key={n} numero testo={String(n)} onPress={() => tira(n)} piccolo={piccola} aspetto={molt === 1 ? spicchio(i, k) : ANELLO[spicchio(i, k)]} />
          ))}
        </View>
      ))}
      <View style={[stili.riga, stili.filaBassa]}>
        <TastoRilievo testo="Annulla" icona={conMancatoTre ? undefined : 'corner-up-left'} etichetta="ANNULLA" onPress={() => { setMolt(1); onAnnulla(); }} disabilitato={!puoAnnullare} />
        <TastoRilievo testo="Mancato" etichetta="MISS" onPress={() => tira(0)} />
        {conMancatoTre && <MancatoTre quante={3 - freccette.length} colore={colore} onPress={() => { onColpo(); onMancatoTre(); }} />}
      </View>
    </View>
  );
}

/** Crema e nero si alternano come gli spicchi del bersaglio. L'1 è crema. */
const spicchio = (riga: number, colonna: number) => ((riga + colonna) % 2 ? 'scuro' : 'chiaro');
/** Con Doppio e Triplo i tasti prendono il colore dell'anello: verde sugli spicchi crema, rosso sui neri. */
const ANELLO = { chiaro: 'verde', scuro: 'rosso' } as const;

/** Scorciatoia sui doppi, con il colore di chi tira. */
function MancatoTre({ quante, colore, onPress }: { quante: number; colore: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="MISS3" onPress={onPress} style={({ pressed }) => [stili.mancatoTre, { backgroundColor: colore }, contorno(colore), pressed && { opacity: 0.7 }]}>
      <Testo variante="bottone" style={{ color: testoSu(colore) }} numberOfLines={1} maxFontSizeMultiplier={1.1}>Mancato ×{quante}</Testo>
    </Pressable>
  );
}

function TastieraTotale({ valore, onColpo, onCambiaValore, onAnnulla, puoAnnullare, colore, aiDoppi, onMancatoTre, piccola }: Props) {
  const aggiungi = (c: string) => {
    onColpo();
    const nuovo = (valore + c).replace(/^0+(?=\d)/, '');
    // Oltre 180 si vede quello che si è scritto e Invia avvisa: niente cifre scartate di nascosto.
    if (nuovo.length <= 3) onCambiaValore(nuovo);
  };
  return (
    <View style={stili.tasti}>
      <View style={[stili.riga, stili.schede]}>
        {aiDoppi ? <MancatoTre quante={3} colore={colore} onPress={() => { onColpo(); onMancatoTre(); }} /> : RAPIDI.map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Rapido ${n}`} onPress={() => { onColpo(); onCambiaValore(String(n)); }} style={({ pressed }) => [stili.rapido, pressed && { opacity: 0.6 }]}>
            <Testo variante="sottotitolo" maxFontSizeMultiplier={1.1}>{n}</Testo>
          </Pressable>
        ))}
      </View>
      {[1, 4, 7].map((da, i) => (
        <View key={da} style={[stili.riga, stili.fila]}>
          {[0, 1, 2].map((k) => (
            <TastoRilievo key={k} numero testo={String(da + k)} onPress={() => aggiungi(String(da + k))} piccolo={piccola} aspetto={spicchio(i, k)} />
          ))}
        </View>
      ))}
      <View style={[stili.riga, stili.fila]}>
        <TastoRilievo testo="Annulla" icona="corner-up-left" etichetta="ANNULLA" onPress={onAnnulla} disabilitato={!puoAnnullare} />
        <TastoRilievo numero testo="0" aspetto="scuro" onPress={() => aggiungi('0')} piccolo={piccola} />
        <TastoRilievo numero testo="" icona="delete" etichetta="Cancella" onPress={() => onCambiaValore(valore.slice(0, -1))} disabilitato={!valore} />
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  // Riempie lo spazio che resta: le file di tasti si stringono fino a 34 punti.
  contenitore: { gap: spazi.s, flex: 1 },
  tasti: { flex: 1, gap: 6 },
  riga: { flexDirection: 'row', gap: 6 },
  fila: { flex: 1, minHeight: 34 },
  filaBassa: { height: 52 },
  schede: { height: 48, gap: spazi.xs },
  barra: { flexDirection: 'row', alignItems: 'center', height: 52, backgroundColor: colori.superficie, borderRadius: raggio.bottone, borderWidth: 1, borderColor: colori.linea },
  cambio: { width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', backgroundColor: colori.superficieAlta, borderRadius: raggio.bottone },
  casella: { flex: 1, textAlign: 'center' },
  errore: { flex: 1, textAlign: 'center', paddingHorizontal: spazi.s },
  somma: { minWidth: 104, alignSelf: 'stretch', paddingHorizontal: spazi.m, alignItems: 'center', justifyContent: 'center', backgroundColor: colori.superficieAlta, borderRadius: raggio.bottone },
  invia: { backgroundColor: colori.primario },
  scheda: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.bottone },
  schedaTesto: { fontSize: 14 },
  rapido: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.icona, backgroundColor: colori.superficieAlta },
  mancatoTre: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.tasto },
});
