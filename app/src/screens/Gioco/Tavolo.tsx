import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import {
  eChiudibile,
  eDoppio,
  eTotaleValido,
  etichettaFreccetta,
  freccetteAlDoppioPossibili,
  minimoFreccettePerChiudere,
  registraTurno,
  statoPartita,
  suggerisciChiusura,
  valoreFreccetta,
  type Freccetta,
  type InputTurno,
  type Partita,
} from '@dartcave/core';
import { mediaTreFreccette, turniPartita } from '@dartcave/stats';
import { caratteri, colori, raggio, spazi } from '@/ui/tema';
import { Avviso, type DatiAvviso } from './Avviso';
import { DomandaChiusura, type RispostaChiusura } from './DomandaChiusura';
import { useEffetti } from './effetti';
import { DURATE, Festa, livelloFesta, type LivelloFesta } from './Festa';
import { SchedeGiocatori, type DatiScheda, type Densita } from './SchedeGiocatori';
import { Tastiera, type Modo } from './Tastiera';
import { turnoCompleto } from './turnoCompleto';

/** Dopo un turno i tocchi si ignorano per un attimo: un doppio tocco non deve segnare all'avversario. */
const PAUSA_DOPO_TURNO_MS = 400;

interface Props {
  partita: Partita;
  coloreDi: (giocatoreId: string) => string;
  /** Le freccette del turno a metà. Le tiene chi usa il tavolo, che può salvarle. */
  freccette: Freccetta[];
  onFreccette: (f: Freccetta[]) => void;
  /** Turno valido inserito: `nuova` è la partita con il turno dentro. */
  onTurno: (input: InputTurno, nuova: Partita) => void;
  /** Toglie l'ultimo turno. Se manca si possono togliere solo le freccette del turno a metà. */
  onAnnullaTurno?: (modo: Modo) => void;
  /** Partita finita, dopo l'eventuale animazione. */
  onFinita: () => void;
  onEsci: () => void;
  mostraIntestazione?: boolean;
  /** Online: chi usa questo telefono. Quando tocca all'altro la tastiera lascia il posto all'attesa. */
  mioId?: string;
  /** Online: l'ultima freccetta si conferma con INVIA, perché dopo non si torna indietro. */
  conferma?: boolean;
  /** Online: perché ora non si può inviare (es. senza rete). */
  bloccato?: string;
  /** Riga sotto le schede, es. l'esito di un invio non riuscito. */
  nota?: string;
}

/**
 * Il tavolo da gioco: schede, tastiera, feste e avvisi. Lo usano la partita
 * locale e quella online. Le feste partono quando nella partita compare un
 * turno nuovo, di chiunque sia: così online si vedono anche i tiri dell'altro.
 */
export function Tavolo(props: Props) {
  const { partita, coloreDi, freccette, onFreccette, onTurno, onAnnullaTurno, onFinita, onEsci, mostraIntestazione = true, mioId, conferma = false, bloccato, nota } = props;
  const [modo, setModo] = useState<Modo>('freccette');
  const [valore, setValore] = useState('');
  const [domanda, setDomanda] = useState<{ prima: number; punteggio: number; minimo: 1 | 2 | 3 } | null>(null);
  const [errore, setErrore] = useState<string>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; colore: string; freccette?: Freccetta[]; numeroFreccette: 1 | 2 | 3; n: number } | null>(null);
  const [impulso, setImpulso] = useState<{ id: string; n: number } | null>(null);
  const [avviso, setAvviso] = useState<DatiAvviso | null>(null);
  const ultimoInvio = useRef(0);
  const { width } = useWindowDimensions();
  const effetti = useEffetti();
  // Quanto spazio c'è davvero: sugli schermi più bassi schede e tasti si stringono.
  const [altezza, setAltezza] = useState(0);
  const densita: Densita = altezza >= 750 || altezza === 0 ? 'comoda' : altezza >= 560 ? 'compatta' : 'minima';

  const finita = partita.stato !== 'in_corso';
  const stato = statoPartita(partita);
  const inAttesa = !finita && mioId !== undefined && stato.giocatoreDiTurnoId !== mioId;
  const set = partita.set[partita.set.length - 1];
  const leg = set.legs[set.legs.length - 1];
  // A partita finita resta evidenziato chi ha vinto.
  const attivoId = stato.giocatoreDiTurnoId ?? partita.vincitoreId ?? partita.giocatori[0].id;
  const attivo = stato.punteggi.find((p) => p.giocatoreId === attivoId)!;
  const nomeAttivo = partita.giocatori.find((g) => g.id === attivoId)!.nome;
  const coloreAttivo = coloreDi(attivoId);
  const turni = turniPartita(partita);
  const sommaFreccette = freccette.reduce((n, f) => n + valoreFreccetta(f), 0);
  // Con la conferma le freccette restano sul tavolo finché non si tocca INVIA.
  const dopoFreccette = attivo.rimanente - sommaFreccette;
  const daConfermare = conferma && !finita && !inAttesa && modo === 'freccette' && freccette.length > 0 && turnoCompleto(freccette, attivo.rimanente);
  const sballo = daConfermare && (dopoFreccette < 0 || dopoFreccette === 1 || (dopoFreccette === 0 && !eDoppio(freccette[freccette.length - 1])));
  const rimanenteAttivo = modo === 'freccette' && !sballo ? dopoFreccette : attivo.rimanente;
  const chiusura = !finita && !inAttesa && !daConfermare ? suggerisciChiusura(rimanenteAttivo, (3 - (modo === 'freccette' ? freccette.length : 0)) as 1 | 2 | 3) : null;

  const schede: DatiScheda[] = partita.giocatori.map((g) => {
    const p = stato.punteggi.find((x) => x.giocatoreId === g.id)!;
    const suoi = leg.turni.filter((t) => t.giocatoreId === g.id);
    const ultimo = suoi[suoi.length - 1];
    return {
      id: g.id,
      nome: g.nome,
      colore: coloreDi(g.id),
      punteggio: p,
      media: mediaTreFreccette(turni.filter((t) => t.giocatoreId === g.id)),
      ultimo: ultimo ? (ultimo.bust ? 'BUST' : String(ultimo.punteggio)) : undefined,
      freccetteLeg: suoi.reduce((n, t) => n + t.freccetteLanciate, 0),
      rimanente: g.id === attivoId ? rimanenteAttivo : p.rimanente,
    };
  });

  // Un turno in più rispetto a prima si festeggia. La prima volta che si apre la partita, no.
  const visti = useRef(turni.length);
  const legVisti = useRef(partita.set.length);
  const allaFine = useRef(onFinita);
  useEffect(() => { allaFine.current = onFinita; });
  useEffect(() => {
    const nuovo = turni.length > visti.current ? turni[turni.length - 1] : undefined;
    const nuovoSet = partita.set.length > legVisti.current;
    visti.current = turni.length;
    legVisti.current = partita.set.length;
    if (nuovo) {
      setValore('');
      setDomanda(null);
      setErrore(undefined);
    }
    const livello = nuovo && !nuovo.bust ? livelloFesta(nuovo.punteggio, nuovo.chiusura) : null;
    if (nuovo) {
      const n = Date.now();
      const colore = coloreDi(nuovo.giocatoreId);
      const nome = partita.giocatori.find((g) => g.id === nuovo.giocatoreId)!.nome;
      setImpulso({ id: nuovo.giocatoreId, n });
      setFesta(livello && { livello, punteggio: nuovo.punteggio, colore, freccette: nuovo.freccette, numeroFreccette: nuovo.freccetteLanciate, n });
      effetti(livello);
      setAvviso(
        nuovo.bust
          ? { titolo: 'BUST!', testo: `${nome} resta a ${nuovo.rimanentePrima}`, colore: colori.rosso, n }
          : nuovo.chiusura && !livello && partita.stato === 'in_corso'
            ? { titolo: `${nuovoSet ? 'SET' : 'LEG'} A ${nome.toUpperCase()}!`, testo: `Chiusura ${nuovo.punteggio}`, colore, n }
            : null,
      );
    }
    if (partita.stato === 'in_corso') return;
    const t = setTimeout(() => allaFine.current(), livello ? DURATE[livello] + 300 : 0);
    return () => clearTimeout(t);
    // Solo i cambi di turno o di stato: lo stesso turno riletto dal server non si festeggia due volte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turni.length, partita.stato]);

  const appenaInviato = () => Date.now() - ultimoInvio.current < PAUSA_DOPO_TURNO_MS;
  const fermo = () => finita || inAttesa || appenaInviato();

  function invia(input: InputTurno) {
    if (fermo() || bloccato) return;
    try {
      const nuova = registraTurno(partita, input);
      ultimoInvio.current = Date.now();
      setValore('');
      setErrore(undefined);
      onTurno(input, nuova);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Inserimento non valido');
      onFreccette([]);
    }
  }

  function inviaTotale() {
    // Senza un numero non si invia niente: per zero punti si scrive 0.
    if (!valore || fermo()) return;
    const punteggio = Number(valore);
    if (!eTotaleValido(punteggio)) return setErrore('Punteggio non valido');
    const prima = attivo.rimanente;
    const chiude = punteggio === prima;
    if (chiude && !eChiudibile(prima)) return setErrore('Questo punteggio non si può chiudere');
    // Le freccette al doppio servono per la % di chiusura: si chiedono solo se la risposta non è scontata.
    const minimo = chiude ? minimoFreccettePerChiudere(prima) : 3;
    const { min, max } = freccetteAlDoppioPossibili(prima, punteggio);
    if ((chiude && minimo < 3) || min !== max) return setDomanda({ prima, punteggio, minimo });
    invia({ tipo: 'totale', punteggio, freccetteAlDoppio: max });
  }

  function rispondi(r: RispostaChiusura) {
    const d = domanda!;
    setDomanda(null);
    invia({ tipo: 'totale', punteggio: d.punteggio, freccetteLanciate: r.freccetteLanciate, freccetteAlDoppio: r.freccetteAlDoppio });
  }

  /** Freccette del turno: se è completo parte subito, oppure aspetta la conferma. */
  function segna(nuove: Freccetta[]) {
    if (!conferma && turnoCompleto(nuove, attivo.rimanente)) invia({ tipo: 'freccette', freccette: nuove });
    else onFreccette(nuove);
  }

  function aggiungiFreccetta(f: Freccetta) {
    if (fermo() || daConfermare) return;
    setErrore(undefined);
    segna([...freccette, f]);
  }

  /** Sui doppi: tutte le freccette rimaste del turno fuori. */
  function mancatoTre() {
    if (fermo() || daConfermare) return;
    setErrore(undefined);
    if (modo === 'freccette') {
      const fuori: Freccetta[] = Array.from({ length: 3 - freccette.length }, () => ({ settore: 0, moltiplicatore: 1 }));
      return segna([...freccette, ...fuori]);
    }
    setValore('');
    invia({ tipo: 'totale', punteggio: 0, freccetteAlDoppio: 3 });
  }

  const testoTurno = (
    finita ? (partita.vincitoreId ? `VINCE ${nomeAttivo}!` : 'PARTITA ABBANDONATA')
      : daConfermare ? (sballo ? 'BUST: CONFERMI?' : 'CONTROLLA E INVIA')
        : attivoId === mioId ? 'TOCCA A TE!' : `TOCCA A ${nomeAttivo}!`
  ).toUpperCase();
  // La scritta si stringe quanto basta per non tagliare il nome accanto al suggerimento.
  const spazioChiusura = chiusura ? chiusura.map(etichettaFreccetta).join(' ').length * 9 + 40 : 0;
  const spazioTurno = Math.min(width, 640) - spazi.m * 2 - spazioChiusura;
  const corpoTurno = Math.min(densita !== 'comoda' ? 28 : 38, Math.floor(spazioTurno / (testoTurno.length * 0.46)));

  const imp = partita.impostazioni;
  const formato = imp.setPerPartita > 1 ? `PRIMO A ${imp.setPerPartita} SET` : imp.formatoScelto === 'alMeglioDi' ? `AL MEGLIO DI ${imp.legPerSet * 2 - 1} LEG` : `PRIMO A ${imp.legPerSet} LEG`;
  const dettaglio = [String(imp.punteggioIniziale), imp.setPerPartita > 1 ? `SET ${stato.numeroSet}` : null, `LEG ${stato.numeroLeg}`].filter(Boolean).join(' · ');

  const ultimo = turni.at(-1);

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Stack.Screen options={{
          title: formato,
          headerShown: mostraIntestazione,
          headerBackVisible: false,
          headerLeft: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Esci dalla partita" hitSlop={12} onPress={onEsci} style={stili.esci}>
              <Text style={stili.esciTesto}>‹ ESCI</Text>
            </Pressable>
          ),
        }} />
      <View style={[stili.colonna, densita !== 'comoda' && { gap: spazi.s }]} onLayout={(e) => setAltezza(e.nativeEvent.layout.height)}>
        <View style={{ gap: densita === 'comoda' ? spazi.m : spazi.s }}>
          {densita !== 'minima' && <Text style={stili.dettaglio}>{dettaglio}</Text>}
          <SchedeGiocatori densita={densita} schede={schede} attivoId={attivoId} mostraSet={imp.setPerPartita > 1} impulso={impulso} />
          <View style={stili.turno}>
            <Text style={[stili.tocca, { color: coloreAttivo, fontSize: corpoTurno }]} numberOfLines={1} adjustsFontSizeToFit>
              {testoTurno}
            </Text>
            {chiusura && (
              <View style={[stili.chiusura, { borderColor: coloreAttivo }]}>
                <Text style={stili.chiusuraTesto}>{chiusura.map(etichettaFreccetta).join(' ')}</Text>
              </View>
            )}
          </View>
          {!!(bloccato ?? nota) && <Text accessibilityRole="alert" style={stili.nota}>{bloccato ?? nota}</Text>}
        </View>

        {inAttesa ? (
          <View style={stili.attesa} accessibilityLiveRegion="polite">
            {ultimo ? <>
              <Text style={stili.attesaTesto}>{ultimo.giocatoreId === mioId ? 'IL TUO ULTIMO TIRO' : `ULTIMO TIRO DI ${partita.giocatori.find((g) => g.id === ultimo.giocatoreId)!.nome.toUpperCase()}`}</Text>
              <Text style={[stili.attesaNumero, { color: ultimo.bust ? colori.rosso : colori.testo }]}>{ultimo.bust ? 'BUST' : ultimo.punteggio}</Text>
              {ultimo.freccette && <Text style={stili.attesaFreccette}>{ultimo.freccette.map((f) => (f.settore === 0 ? '0' : etichettaFreccetta(f))).join('  ')}</Text>}
            </> : null}
            <Text style={stili.attesaTesto}>Aspetta il tiro di {nomeAttivo}</Text>
          </View>
        ) : (
          <Tastiera
            modo={modo}
            onCambiaModo={(m) => {
              setModo(m);
              onFreccette([]);
              setValore('');
              setErrore(undefined);
            }}
            colore={coloreAttivo}
            freccette={freccette}
            onFreccetta={aggiungiFreccetta}
            valore={valore}
            onCambiaValore={(v) => {
              setValore(v);
              setErrore(undefined);
            }}
            onInvia={inviaTotale}
            onAnnulla={() => {
              setErrore(undefined);
              if (modo === 'freccette' && freccette.length > 0) return onFreccette(freccette.slice(0, -1));
              setAvviso(null);
              setFesta(null);
              onAnnullaTurno?.(modo);
            }}
            puoAnnullare={freccette.length > 0 || (!!onAnnullaTurno && turni.length > 0)}
            onConferma={daConfermare ? () => invia({ tipo: 'freccette', freccette }) : undefined}
            bloccata={!!bloccato}
            errore={errore}
            aiDoppi={!finita && !daConfermare && rimanenteAttivo <= 50 && eChiudibile(rimanenteAttivo)}
            onMancatoTre={mancatoTre}
            piccola={densita === 'minima'}
          />
        )}
      </View>
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={festa.colore} freccette={festa.freccette} numeroFreccette={festa.numeroFreccette} onFine={() => setFesta(null)} />}
      {avviso && <Avviso key={avviso.n} {...avviso} onFine={() => setAvviso(null)} />}
      {domanda && !inAttesa && <DomandaChiusura prima={domanda.prima} punteggio={domanda.punteggio} minimo={domanda.minimo} onRisposta={rispondi} onChiudi={() => setDomanda(null)} />}
    </SafeAreaView>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: spazi.m, paddingTop: spazi.s, gap: spazi.m, justifyContent: 'space-between' },
  esci: { paddingHorizontal: spazi.m, paddingVertical: spazi.s },
  esciTesto: { color: colori.testo, fontFamily: caratteri.medio, fontSize: 20 },
  nota: { color: colori.primario, fontFamily: caratteri.medio, fontSize: 18, textAlign: 'center' },
  attesa: { flex: 1, maxHeight: 400, alignItems: 'center', justifyContent: 'center', gap: spazi.s, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  attesaTesto: { color: colori.testoTenue, fontFamily: caratteri.medio, fontSize: 22, textAlign: 'center' },
  attesaNumero: { fontFamily: caratteri.titolo, fontSize: 96, lineHeight: 104 },
  attesaFreccette: { color: colori.testo, fontFamily: caratteri.numero, fontSize: 28, marginBottom: spazi.m },
  dettaglio: { color: colori.testoTenue, fontFamily: caratteri.medio, fontSize: 18, textAlign: 'center', letterSpacing: 1, marginBottom: -spazi.s },
  turno: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, marginTop: spazi.s },
  tocca: { fontFamily: caratteri.titolo, fontSize: 38, flexShrink: 1 },
  chiusura: { borderWidth: 2, borderRadius: raggio.bottone, paddingHorizontal: 12, paddingVertical: 2 },
  chiusuraTesto: { color: colori.testo, fontFamily: caratteri.numero, fontSize: 22 },
});
