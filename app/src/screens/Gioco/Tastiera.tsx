import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { etichettaFreccetta, valoreFreccetta, type Freccetta, type Moltiplicatore, type Settore } from '@dartcave/core';
import { colori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';

export type Modo = 'totale' | 'freccette';

interface Props {
  modo: Modo;
  onCambiaModo: (m: Modo) => void;
  /** Colore di chi tira. */
  colore: string;
  freccette: Freccetta[];
  onFreccetta: (f: Freccetta) => void;
  valore: string;
  onCambiaValore: (v: string) => void;
  onInvia: () => void;
  onAnnulla: () => void;
  /** false quando non c'è ancora niente da annullare. */
  puoAnnullare: boolean;
  errore?: string;
  /** Turno completo da confermare: al posto della somma compare INVIA. */
  onConferma?: () => void;
  /** true quando non si può inviare (es. senza rete). */
  bloccata?: boolean;
  /** true quando chi tira è sui doppi: compare il tasto MANCATO ×3. */
  aiDoppi: boolean;
  /** Tre freccette fuori (o tutte quelle rimaste nel turno). */
  onMancatoTre: () => void;
  /** Schermo molto basso: numeri più piccoli. */
  piccola: boolean;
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
    <View style={stili.contenitore}>
      <Barra {...p} />
      {p.modo === 'freccette' ? <TastieraFreccette {...p} /> : <TastieraTotale {...p} />}
    </View>
  );
}

function Barra({ modo, onCambiaModo, freccette, valore, onInvia, errore, onConferma, bloccata }: Props) {
  const somma = freccette.reduce((n, f) => n + valoreFreccetta(f), 0);
  return (
    <View style={stili.barra}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={modo === 'freccette' ? 'Passa al totale' : 'Passa alle freccette'}
        onPress={() => onCambiaModo(modo === 'freccette' ? 'totale' : 'freccette')}
        style={({ pressed }) => [stili.cambio, pressed && { opacity: 0.5 }]}
      >
        <Text style={stili.cambioTesto}>{modo === 'freccette' ? '123' : '◎'}</Text>
      </Pressable>
      {errore ? (
        <Text style={stili.errore} numberOfLines={2}>
          {errore}
        </Text>
      ) : modo === 'freccette' ? (
        [0, 1, 2].map((i) => (
          <View key={i} style={[stili.casella, i < 2 && stili.divisore]}>
            <Text style={stili.casellaTesto}>{freccette[i] ? (freccette[i].settore === 0 ? '0' : etichettaFreccetta(freccette[i])) : ''}</Text>
          </View>
        ))
      ) : (
        <Text style={stili.display}>{valore || '–'}</Text>
      )}
      {modo === 'totale' ? (
        <Pressable accessibilityRole="button" accessibilityLabel="OK" disabled={!valore || bloccata} onPress={onInvia} style={({ pressed }) => [stili.invia, pressed && { opacity: 0.7 }, (!valore || bloccata) && { opacity: 0.4 }]}>
          <Text style={stili.inviaTesto}>INVIA</Text>
        </Pressable>
      ) : onConferma ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Invia ${somma}`} disabled={bloccata} onPress={onConferma} style={({ pressed }) => [stili.invia, pressed && { opacity: 0.7 }, bloccata && { opacity: 0.4 }]}>
          <Text style={stili.inviaTesto}>INVIA {somma}</Text>
        </Pressable>
      ) : (
        <View style={[stili.invia, { backgroundColor: colori.superficieAlta }]}>
          <Text style={[stili.inviaTesto, { color: colori.testo }]}>{somma}</Text>
        </View>
      )}
    </View>
  );
}

function Tasto({ testo, onPress, stile, testoStile, etichetta, disabilitato }: { testo: string; onPress: () => void; stile?: object; testoStile?: object; etichetta?: string; disabilitato?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etichetta ?? testo}
      disabled={disabilitato}
      onPress={onPress}
      style={({ pressed }) => [stili.tasto, stile, pressed && { backgroundColor: colori.superficieAlta }, disabilitato && { opacity: 0.3 }]}
    >
      <Text style={[stili.tastoTesto, testoStile]} numberOfLines={1}>{testo}</Text>
    </Pressable>
  );
}

function TastieraFreccette({ colore, onFreccetta, onAnnulla, puoAnnullare, aiDoppi, onMancatoTre, freccette, piccola }: Props) {
  const [molt, setMolt] = useState<Moltiplicatore>(1);
  // Con una sola freccetta rimasta basta MANCATO.
  const conMancatoTre = aiDoppi && freccette.length < 2;
  const corpo = conMancatoTre ? 21 : piccola ? 22 : 26;
  const tira = (settore: Settore, m: Moltiplicatore = molt) => {
    onFreccetta({ settore, moltiplicatore: settore === 0 ? 1 : m });
    setMolt(1);
  };
  const scheda = (m: Moltiplicatore, nome: string) => (
    <Pressable key={nome} accessibilityRole="button" accessibilityLabel={nome.toUpperCase()} onPress={() => setMolt(m)} style={[stili.scheda, molt === m && { borderBottomColor: colore }]}>
      <Text style={[stili.schedaTesto, molt === m && { color: colori.testo }]}>{nome}</Text>
    </Pressable>
  );
  return (
    <View style={stili.tasti}>
      <View style={[stili.riga, stili.schede]}>
        {scheda(1, 'Singolo')}
        {scheda(2, 'Doppio')}
        {scheda(3, 'Triplo')}
        <Pressable accessibilityRole="button" accessibilityLabel="BULL" onPress={() => tira(25, 2)} style={stili.scheda}>
          <Text style={stili.schedaTesto}>Bull{'\n'}50</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="25" onPress={() => tira(25, 1)} style={stili.scheda}>
          <Text style={stili.schedaTesto}>Esterno{'\n'}25</Text>
        </Pressable>
      </View>
      {NUMERI.map((r) => (
        <View key={r[0]} style={[stili.riga, stili.fila]}>
          {r.map((n) => (
            <Tasto key={n} testo={String(n)} onPress={() => tira(n)} testoStile={piccola ? stili.testoPiccolo : undefined} />
          ))}
        </View>
      ))}
      <View style={[stili.riga, stili.fila]}>
        <Tasto testo="↶ ANNULLA" etichetta="ANNULLA" onPress={() => { setMolt(1); onAnnulla(); }} disabilitato={!puoAnnullare} testoStile={{ fontSize: corpo }} />
        <Tasto testo="MANCATO" etichetta="MISS" onPress={() => tira(0)} testoStile={{ fontSize: corpo }} />
        {conMancatoTre && (
          <Tasto
            testo={freccette.length === 0 ? 'MANCATO ×3' : `MANCATO ×${3 - freccette.length}`}
            etichetta="MISS3"
            onPress={onMancatoTre}
            stile={{ backgroundColor: colore }}
            testoStile={{ fontSize: corpo, color: testoSu(colore) }}
          />
        )}
      </View>
    </View>
  );
}

function TastieraTotale({ valore, onCambiaValore, onAnnulla, puoAnnullare, colore, aiDoppi, onMancatoTre }: Props) {
  const aggiungi = (c: string) => {
    const nuovo = (valore + c).replace(/^0+(?=\d)/, '');
    // Oltre 180 si vede quello che si è scritto e INVIA avvisa: niente cifre scartate di nascosto.
    if (nuovo.length <= 3) onCambiaValore(nuovo);
  };
  return (
    <View style={stili.tasti}>
      {aiDoppi ? (
        <Pressable accessibilityRole="button" accessibilityLabel="MISS3" onPress={onMancatoTre} style={({ pressed }) => [stili.mancatoTre, { backgroundColor: colore }, pressed && { opacity: 0.7 }]}>
          <Text style={[stili.mancatoTreTesto, { color: testoSu(colore) }]}>MANCATO ×3</Text>
        </Pressable>
      ) : (
      <View style={stili.rapidi}>
        {RAPIDI.map((n) => (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Rapido ${n}`} onPress={() => onCambiaValore(String(n))} style={({ pressed }) => [stili.rapido, { borderColor: colore }, pressed && { backgroundColor: colore }]}>
            <Text style={stili.rapidoTesto}>{n}</Text>
          </Pressable>
        ))}
      </View>
      )}
      {[
        ['1', '2', '3'],
        ['4', '5', '6'],
        ['7', '8', '9'],
      ].map((r) => (
        <View key={r[0]} style={[stili.riga, stili.fila]}>
          {r.map((c) => (
            <Tasto key={c} testo={c} onPress={() => aggiungi(c)} />
          ))}
        </View>
      ))}
      <View style={[stili.riga, stili.fila]}>
        <Tasto testo="↶ ANNULLA" etichetta="ANNULLA" onPress={onAnnulla} disabilitato={!puoAnnullare} testoStile={{ fontSize: 22 }} />
        <Tasto testo="0" onPress={() => aggiungi('0')} />
        <Tasto testo="⌫" etichetta="Cancella" onPress={() => onCambiaValore(valore.slice(0, -1))} disabilitato={!valore} />
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  // Riempie lo spazio che resta: le file di tasti si stringono fino a 34 punti.
  contenitore: { gap: spazi.s, flex: 1, maxHeight: 400 },
  tasti: { flex: 1 },
  fila: { flex: 1, minHeight: 34, maxHeight: 60 },
  schede: { flexShrink: 0 },
  barra: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: raggio.bottone, padding: 6, minHeight: 64 },
  cambio: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: '#E3E3E3' },
  cambioTesto: { fontFamily: caratteri.titolo, fontSize: 22, color: colori.testoSuChiaro },
  casella: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 52 },
  divisore: { borderRightWidth: 1, borderRightColor: '#E3E3E3' },
  casellaTesto: { fontFamily: caratteri.titolo, fontSize: 30, color: colori.testoSuChiaro },
  display: { flex: 1, textAlign: 'center', fontFamily: caratteri.titolo, fontSize: 40, color: colori.testoSuChiaro },
  errore: { flex: 1, textAlign: 'center', color: colori.rosso, fontWeight: '700', paddingHorizontal: spazi.s },
  invia: { backgroundColor: colori.verde, borderRadius: raggio.bottone, height: 52, minWidth: 110, paddingHorizontal: spazi.m, alignItems: 'center', justifyContent: 'center' },
  inviaTesto: { fontFamily: caratteri.titolo, fontSize: 26, color: colori.testoSuChiaro },
  riga: { flexDirection: 'row' },
  scheda: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  schedaTesto: { color: colori.testoTenue, fontWeight: '700', fontSize: 15, textAlign: 'center', lineHeight: 17 },
  tasto: { flex: 1, alignItems: 'center', justifyContent: 'center', borderColor: colori.linea, borderTopWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth },
  tastoTesto: { fontFamily: caratteri.titolo, fontSize: 38, color: colori.testo },
  testoPiccolo: { fontSize: 28 },
  // Tutti visibili insieme, 180 compreso, senza scorrere.
  rapidi: { flexDirection: 'row', gap: 4, paddingVertical: 4 },
  rapido: { borderWidth: 2, borderRadius: raggio.bottone, flex: 1, alignItems: 'center', paddingVertical: 4 },
  mancatoTre: { borderRadius: raggio.bottone, height: 40, alignItems: 'center', justifyContent: 'center' },
  mancatoTreTesto: { fontFamily: caratteri.titolo, fontSize: 24 },
  rapidoTesto: { fontFamily: caratteri.numero, fontSize: 20, color: colori.testo },
});
