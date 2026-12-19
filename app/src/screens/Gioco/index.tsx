import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  annullaUltimoTurno,
  creaPartita,
  eChiudibile,
  eTotaleValido,
  minimoFreccettePerChiudere,
  nuovoId,
  registraTurno,
  statoPartita,
  valoreFreccetta,
  type Freccetta,
  type InputTurno,
  type Partita,
} from '@dartcave/core';
import { mediaTreFreccette, turniPartita } from '@dartcave/stats';
import { caricaPartita, salvaPartita } from '@/storage';
import { colori, raggio, spazi } from '@/ui/tema';
import { DomandaChiusura, type RispostaChiusura } from './DomandaChiusura';
import { SchedaGiocatore } from './SchedaGiocatore';
import { TastierinoFreccette } from './TastierinoFreccette';
import { TastierinoTotale } from './TastierinoTotale';

type Modo = 'totale' | 'freccette';

/**
 * Schermata di gioco (compito C3).
 *
 * Si apre con `router.push({ pathname: '/gioco', params: { id } })` dopo aver
 * salvato la partita con `salvaPartita`. Senza id crea una partita di prova.
 */
export default function GiocoSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [partita, setPartita] = useState<Partita | null>(null);
  const [modo, setModo] = useState<Modo>('totale');
  const [valore, setValore] = useState('');
  const [freccette, setFreccette] = useState<Freccetta[]>([]);
  const [domanda, setDomanda] = useState<{ punteggio: number; chiude: boolean; minimo: 1 | 2 | 3 } | null>(null);
  const [errore, setErrore] = useState<string>();

  useEffect(() => {
    (async () => {
      const trovata = id ? await caricaPartita(id) : undefined;
      if (trovata) return setPartita(trovata);
      const prova = partitaDiProva();
      await salvaPartita(prova);
      setPartita(prova);
    })();
  }, [id]);

  // A partita finita si passa al riepilogo.
  const finita = partita !== null && partita.stato !== 'in_corso';
  useEffect(() => {
    if (finita) router.replace({ pathname: '/fine-partita', params: { id: partita!.id } });
  }, [finita, partita]);

  if (!partita || finita) {
    return (
      <View style={stili.caricamento}>
        <ActivityIndicator color={colori.primario} />
      </View>
    );
  }

  const stato = statoPartita(partita);
  const attivo = stato.punteggi.find((p) => p.giocatoreId === stato.giocatoreDiTurnoId)!;
  const turni = turniPartita(partita);
  const set = partita.set[partita.set.length - 1];
  const leg = set.legs[set.legs.length - 1];
  const rimanenteLive = attivo.rimanente - freccette.reduce((n, f) => n + valoreFreccetta(f), 0);

  async function aggiorna(nuova: Partita) {
    setPartita(nuova);
    setValore('');
    setFreccette([]);
    setErrore(undefined);
    await salvaPartita(nuova);
  }

  function prova(input: InputTurno) {
    try {
      void aggiorna(registraTurno(partita!, input));
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Inserimento non valido');
      setFreccette([]);
    }
  }

  function inviaTotale() {
    const punteggio = Number(valore || '0');
    if (!eTotaleValido(punteggio)) return setErrore('Punteggio non valido');
    const prima = attivo.rimanente;
    const chiude = punteggio === prima;
    if (chiude && !eChiudibile(prima)) return setErrore('Questo punteggio non si può chiudere');
    // Vicino alla chiusura chiediamo le freccette al doppio, per la % di chiusura.
    if (chiude || (prima <= 50 && eChiudibile(prima))) {
      return setDomanda({ punteggio, chiude, minimo: minimoFreccettePerChiudere(prima) });
    }
    prova({ tipo: 'totale', punteggio });
  }

  function rispondi(r: RispostaChiusura) {
    const d = domanda!;
    setDomanda(null);
    prova({ tipo: 'totale', punteggio: d.punteggio, freccetteLanciate: r.freccetteLanciate, freccetteAlDoppio: r.freccetteAlDoppio });
  }

  function aggiungiFreccetta(f: Freccetta) {
    setErrore(undefined);
    const nuove = [...freccette, f];
    const dopo = attivo.rimanente - nuove.reduce((n, x) => n + valoreFreccetta(x), 0);
    // Il turno finisce dopo 3 freccette, con un bust (sotto 2) o con la chiusura.
    const fineTurno = nuove.length === 3 || dopo < 2;
    if (fineTurno) prova({ tipo: 'freccette', freccette: nuove });
    else setFreccette(nuove);
  }

  function annulla() {
    setErrore(undefined);
    if (modo === 'freccette' && freccette.length > 0) return setFreccette(freccette.slice(0, -1));
    void aggiorna(annullaUltimoTurno(partita!));
  }

  const imp = partita.impostazioni;
  const titolo = [
    String(imp.punteggioIniziale),
    imp.setPerPartita > 1 ? `Set ${stato.numeroSet}` : null,
    `Leg ${stato.numeroLeg}`,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Stack.Screen options={{ title: titolo }} />
      <View style={stili.colonna}>
        <View style={stili.schede}>
          {partita.giocatori.map((g) => {
            const p = stato.punteggi.find((x) => x.giocatoreId === g.id)!;
            const ultimo = [...leg.turni].reverse().find((t) => t.giocatoreId === g.id);
            const eAttivo = g.id === attivo.giocatoreId;
            return (
              <SchedaGiocatore
                key={g.id}
                nome={g.nome}
                punteggio={p}
                attivo={eAttivo}
                media={mediaTreFreccette(turni.filter((t) => t.giocatoreId === g.id))}
                ultimoTurno={ultimo ? (ultimo.bust ? 'BUST' : `+${ultimo.punteggio}`) : undefined}
                freccetteRimaste={(3 - (eAttivo && modo === 'freccette' ? freccette.length : 0)) as 1 | 2 | 3}
                rimanenteLive={eAttivo && modo === 'freccette' ? rimanenteLive : undefined}
                mostraSet={imp.setPerPartita > 1}
              />
            );
          })}
        </View>

        <View style={stili.selettore}>
          {(['totale', 'freccette'] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => {
                setModo(m);
                setFreccette([]);
                setValore('');
                setErrore(undefined);
              }}
              style={[stili.opzione, modo === m && stili.opzioneAttiva]}
            >
              <Text style={[stili.opzioneTesto, modo === m && { color: colori.testoSuChiaro }]}>{m === 'totale' ? 'TOTALE' : 'FRECCETTE'}</Text>
            </Pressable>
          ))}
        </View>

        {modo === 'totale' ? (
          <TastierinoTotale valore={valore} onCambia={(v) => (setValore(v), setErrore(undefined))} onInvia={inviaTotale} onAnnulla={annulla} errore={errore} />
        ) : (
          <>
            {errore ? <Text style={stili.errore}>{errore}</Text> : null}
            <TastierinoFreccette freccette={freccette} onFreccetta={aggiungiFreccetta} onAnnulla={annulla} />
          </>
        )}
      </View>

      {domanda && <DomandaChiusura chiude={domanda.chiude} minimo={domanda.minimo} onRisposta={rispondi} onChiudi={() => setDomanda(null)} />}
    </SafeAreaView>
  );
}

function partitaDiProva(): Partita {
  return creaPartita({
    id: nuovoId(),
    impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'alMeglioDi' },
    giocatori: [
      { id: nuovoId(), nome: 'Giocatore 1' },
      { id: nuovoId(), nome: 'Giocatore 2' },
    ],
  });
}

const stili = StyleSheet.create({
  caricamento: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center' },
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: spazi.m, gap: spazi.m, justifyContent: 'space-between' },
  schede: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  selettore: { flexDirection: 'row', backgroundColor: colori.superficie, borderRadius: raggio.bottone, padding: 4 },
  opzione: { flex: 1, paddingVertical: spazi.s, borderRadius: raggio.bottone, alignItems: 'center' },
  opzioneAttiva: { backgroundColor: colori.primario },
  opzioneTesto: { color: colori.testoTenue, fontWeight: '700' },
  errore: { color: colori.rosso, textAlign: 'center', fontWeight: '600' },
});
