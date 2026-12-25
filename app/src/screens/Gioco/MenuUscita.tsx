import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { colori, caratteri, raggio, spazi } from '@/ui/tema';
import { Tasto } from './Tasto';

interface Props {
  onContinua: () => void;
  /** Torna alla Home: la partita resta salvata. */
  onEsci: () => void;
  onCancella: () => Promise<void>;
}

/** Uscita dalla partita non finita: si può riprendere dopo oppure cancellarla. */
export function MenuUscita({ onContinua, onEsci, onCancella }: Props) {
  const [conferma, setConferma] = useState(false);
  const [errore, setErrore] = useState(false);
  return (
    <Modal transparent animationType="fade" onRequestClose={onContinua}>
      <View style={stili.velo}>
        <View style={stili.scheda}>
          <Text style={stili.titolo}>{conferma ? 'Cancellare la partita?' : 'Uscire dalla partita?'}</Text>
          <Text style={stili.testo}>
            {errore ? 'Cancellazione non riuscita. Riprova.' : conferma ? 'Non si può recuperare.' : 'Se esci resta salvata e la riprendi dalla Home.'}
          </Text>
          {conferma ? (
            <>
              <Tasto testo="SÌ, CANCELLA" piccolo tipo="primario" onPress={() => void onCancella().catch(() => setErrore(true))} style={stili.tasto} />
              <Tasto testo="NO, TIENILA" piccolo onPress={() => setConferma(false)} style={stili.tasto} />
            </>
          ) : (
            <>
              <Tasto testo="CONTINUA A GIOCARE" piccolo tipo="primario" onPress={onContinua} style={stili.tasto} />
              <Tasto testo="ESCI E RIPRENDI DOPO" piccolo onPress={onEsci} style={stili.tasto} />
              <Tasto testo="CANCELLA PARTITA" piccolo onPress={() => setConferma(true)} style={stili.tasto} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const stili = StyleSheet.create({
  velo: { flex: 1, backgroundColor: '#000a', justifyContent: 'center', padding: spazi.l },
  scheda: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.l, gap: spazi.m, maxWidth: 480, width: '100%', alignSelf: 'center' },
  titolo: { color: colori.testo, fontSize: 30, fontFamily: caratteri.titolo, textAlign: 'center' },
  testo: { color: colori.testoTenue, fontSize: 16, textAlign: 'center' },
  tasto: { flex: 0 },
});
