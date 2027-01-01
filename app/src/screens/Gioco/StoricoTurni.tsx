import { useEffect, useRef, type ComponentRef } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Leg, Turno } from '@dartcave/core';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi } from '@/ui/tema';
import { turniDelLeg } from './turniDelLeg';

interface Props {
  leg: Leg;
  /** Nell'ordine delle schede: ogni colonna sta sotto la sua. */
  giocatori: { id: string; nome: string; colore: string }[];
  /** Chi sta tirando adesso. */
  attivoId: string;
  /** Come può chiudere chi sta tirando, es. «T20 D16». */
  chiusura?: string;
  /** Come i tasti di cui prende il posto, così le schede non cambiano misura a ogni turno. */
  massima?: number;
  /** Toccando un turno si corregge. Riceve la sua posizione in `leg.turni`. */
  onTurno?: (indice: number) => void;
  /** I turni che non si possono toccare, es. quelli di un bot. */
  fissi?: string[];
  /** Si tocca solo il turno in questa posizione di `leg.turni`, e ha una matita. */
  solo?: number;
}

/** I turni del leg, mentre tira l'avversario o per correggerne uno: punti segnati, rimanente e puntini per chi deve ancora tirare. */
export function StoricoTurni({ leg, giocatori, attivoId, chiusura, massima, onTurno, fissi = [], solo }: Props) {
  const elenco = useRef<ComponentRef<typeof ScrollView>>(null);
  const attivo = giocatori.find((g) => g.id === attivoId);
  const giri = turniDelLeg(leg, giocatori.map((g) => g.id));
  // In più di due il numero del turno sta a sinistra una volta sola, e il rimanente sotto i punti.
  const tanti = giocatori.length > 2;
  const conNumero = (i: number) => (tanti ? i === 0 : i > 0);
  return (
    <View style={[stili.scheda, { maxHeight: massima }]}>
      <View style={stili.riga}>
        {giocatori.map((g, i) => [
          conNumero(i) && <Testo key={'n' + g.id} variante="etichetta" colore="testoTenue" style={stili.numero}>Turno</Testo>,
          <Testo key={g.id} variante="etichetta" numberOfLines={1} style={[stili.colonna, stili.centro, { color: g.colore }]}>{g.nome}</Testo>,
        ])}
      </View>
      {/* Sempre in vista il giro in corso, che è l'ultimo. */}
      <ScrollView ref={elenco} style={stili.elenco} onContentSizeChange={() => elenco.current?.scrollToEnd({ animated: false })}
        onLayout={() => elenco.current?.scrollToEnd({ animated: false })}>
        {giri.map((giro, r) => (
          <View key={giro.numero} style={[stili.riga, stili.giro, r === giri.length - 1 && stili.corrente]}>
            {giocatori.map((g, i) => [
              conNumero(i) && <Testo key={'n' + g.id} variante="etichetta" colore="testoTenue" style={stili.numero}>{giro.numero}</Testo>,
              <Cella key={g.id} nome={g.nome} colore={g.colore} turno={giro.turni[i]} tira={g.id === attivoId} inPiedi={tanti} matita={solo !== undefined}
                onPress={onTurno && giro.turni[i] !== 'attesa' && !fissi.includes(g.id) && (solo === undefined || leg.turni[solo] === giro.turni[i]) ? () => onTurno(leg.turni.indexOf(giro.turni[i] as Turno)) : undefined} />,
            ])}
          </View>
        ))}
      </ScrollView>
      {chiusura && attivo && (
        <View style={[stili.chiusura, { borderColor: attivo.colore }]} accessibilityLiveRegion="polite">
          <Testo variante="etichetta" numberOfLines={1} style={stili.puo}>{attivo.nome} può chiudere</Testo>
          <Testo variante="titolo" accessibilityRole="none" style={{ color: attivo.colore }} maxFontSizeMultiplier={1.15}>{chiusura}</Testo>
        </View>
      )}
    </View>
  );
}

function Cella({ nome, colore, turno, tira, inPiedi, matita, onPress }: { nome: string; colore: string; turno: Turno | 'attesa'; tira: boolean; inPiedi: boolean; matita: boolean; onPress?: () => void }) {
  if (turno === 'attesa') return (
    <View style={[stili.colonna, stili.cella]} accessible accessibilityLabel={tira ? `${nome} sta tirando` : `${nome} deve ancora tirare`}>
      <Puntini colore={tira ? colore : colori.testoTenue} vivi={tira} />
    </View>
  );
  const resta = turno.bust ? turno.rimanentePrima : turno.rimanentePrima - turno.punteggio;
  const etichetta = `${nome}: ${turno.bust ? 'bust' : turno.punteggio}, resta ${resta}`;
  const dentro = (
    <View style={[stili.cella, inPiedi && stili.inPiedi]}>
      <Testo variante="titolo" accessibilityRole="none" colore={turno.bust ? 'pericolo' : 'testo'} maxFontSizeMultiplier={1.15}>{turno.bust ? 'Bust' : turno.punteggio}</Testo>
      <Testo variante="nota" colore="testoTenue" maxFontSizeMultiplier={1.15}>{resta}</Testo>
      {matita && onPress && <Feather name="edit-2" size={16} color={colori.testo} />}
    </View>
  );
  if (!onPress) return <View style={stili.colonna} accessible accessibilityLabel={etichetta}>{dentro}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etichetta} accessibilityHint="Corregge questo turno" onPress={onPress}
      style={({ pressed }) => [stili.colonna, stili.toccabile, pressed && { opacity: 0.6 }]}>
      {dentro}
    </Pressable>
  );
}

/** Tre puntini. Per chi sta tirando pulsano. */
function Puntini({ colore, vivi }: { colore: string; vivi: boolean }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!vivi) return v.setValue(1);
    const giro = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0.25, duration: 600, useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]));
    giro.start();
    return () => giro.stop();
  }, [v, vivi]);
  return (
    <Animated.View style={[stili.puntini, { opacity: v }]}>
      {[0, 1, 2].map((i) => <View key={i} style={[stili.puntino, { backgroundColor: colore }]} />)}
    </Animated.View>
  );
}

const stili = StyleSheet.create({
  scheda: { flex: 1, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.sm, gap: spazi.xs },
  elenco: { flex: 1 },
  riga: { flexDirection: 'row', alignItems: 'center' },
  giro: { minHeight: 44, paddingVertical: spazi.xs },
  corrente: { backgroundColor: colori.superficieAlta, borderRadius: raggio.icona },
  colonna: { flex: 1 },
  cella: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: spazi.s },
  inPiedi: { flexDirection: 'column', alignItems: 'center', gap: 0 },
  toccabile: { minHeight: 48, justifyContent: 'center', marginHorizontal: 2, paddingVertical: spazi.xs, backgroundColor: colori.superficieAlta, borderRadius: raggio.icona },
  centro: { textAlign: 'center' },
  numero: { width: 48, textAlign: 'center' },
  chiusura: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, borderWidth: 2, borderRadius: raggio.icona, paddingHorizontal: spazi.sm, paddingVertical: spazi.xs },
  puo: { flexShrink: 1 },
  puntini: { flexDirection: 'row', gap: 6, height: 32, alignItems: 'center' },
  puntino: { width: 9, height: 9, borderRadius: 5 },
});
