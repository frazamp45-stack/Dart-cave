import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  annullaUltimaFreccetta,
  creaPartita,
  eChiudibile,
  eTotaleValido,
  etichettaFreccetta,
  freccetteAlDoppioPossibili,
  minimoFreccettePerChiudere,
  nuovoId,
  registraTurno,
  scegliChiInizia,
  statoPartita,
  terminaPerResa,
  suggerisciChiusura,
  valoreFreccetta,
  type Freccetta,
  type InputTurno,
  type Giocatore,
  type Partita,
} from '@dartcave/core';
import { mediaTreFreccette, turniPartita } from '@dartcave/stats';
import { caricaPartita, elencoGiocatori, elencoPartite, eliminaPartita, salvaPartita } from '@/storage';
import { caricaVisita, salvaVisita, segnaPartitaAperta } from '@/storage/ripresa';
import { caricaImpostazioniSuoni, voceDi, type ImpostazioniSuoni } from '@/suoni';
import { Avviso, type DatiAvviso } from './Avviso';
import { ChiInizia } from './ChiInizia';
import { MenuUscita } from './MenuUscita';
import { Prematch } from './Prematch';
import { assegnaColori } from './colori';
import { colori, coloriGiocatori, caratteri, raggio, spazi } from '@/ui/tema';
import { DomandaChiusura, type RispostaChiusura } from './DomandaChiusura';
import { useEffetti } from './effetti';
import { DURATE, Festa, livelloFesta, type LivelloFesta } from './Festa';
import { SchedeGiocatori, type DatiScheda, type Densita } from './SchedeGiocatori';
import { Tastiera, type Modo } from './Tastiera';

/** Dopo un turno i tocchi si ignorano per un attimo: un doppio tocco non deve segnare all'avversario. */
const PAUSA_DOPO_TURNO_MS = 400;

/**
 * Schermata di gioco (compito C3).
 *
 * Si apre con `router.push({ pathname: '/gioco', params: { id } })` dopo aver
 * salvato la partita con `salvaPartita`. Senza id crea una partita di prova.
 */
export default function GiocoSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [partita, setPartita] = useState<Partita | null>(null);
  const [modo, setModo] = useState<Modo>('freccette');
  const [valore, setValore] = useState('');
  const [freccette, setFreccette] = useState<Freccetta[]>([]);
  const [domanda, setDomanda] = useState<{ prima: number; punteggio: number; minimo: 1 | 2 | 3 } | null>(null);
  const [errore, setErrore] = useState<string>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; colore: string; freccette?: Freccetta[]; numeroFreccette: 1 | 2 | 3; n: number } | null>(null);
  const [profili, setProfili] = useState<Record<string, Giocatore>>({});
  const [suoni, setSuoni] = useState<ImpostazioniSuoni | null>(null);
  const [prematchFatto, setPrematchFatto] = useState(false);
  const [sceltaFatta, setSceltaFatta] = useState(false);
  const [storico, setStorico] = useState<Partita[]>([]);
  const [impulso, setImpulso] = useState<{ id: string; n: number } | null>(null);
  const [avviso, setAvviso] = useState<DatiAvviso | null>(null);
  const [uscita, setUscita] = useState(false);
  const ultimoInvio = useRef(0);
  const { width } = useWindowDimensions();
  const effetti = useEffetti();
  // Quanto spazio c'è davvero: sugli schermi più bassi schede e tasti si stringono.
  const [altezza, setAltezza] = useState(0);
  const densita: Densita = altezza >= 750 || altezza === 0 ? 'comoda' : altezza >= 560 ? 'compatta' : 'minima';

  // Profili (colore e canzone di ingresso) e suoni scelti dal telefono.
  useEffect(() => {
    elencoGiocatori()
      .then((lista) => setProfili(Object.fromEntries(lista.map((g) => [g.id, g]))))
      .catch(() => {})
      .finally(() => caricaImpostazioniSuoni().then(setSuoni));
    elencoPartite().then(setStorico).catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      const trovata = id ? await caricaPartita(id) : undefined;
      if (trovata) {
        // Se si era usciti a metà turno, le freccette già segnate tornano al loro posto.
        const visita = await caricaVisita(trovata);
        setFreccette(visita);
        // Partita già cominciata: niente "Chi tira per primo?" né presentazione, nemmeno annullando tutto.
        if (visita.length > 0 || trovata.set.some((x) => x.legs.some((l) => l.turni.length > 0))) {
          setSceltaFatta(true);
          setPrematchFatto(true);
        }
        return setPartita(trovata);
      }
      const prova = partitaDiProva();
      await salvaPartita(prova);
      setPartita(prova);
    })();
  }, [id]);

  // Ricorda la partita aperta e le freccette del turno a metà, per quando si riprende.
  useEffect(() => {
    if (partita) void segnaPartitaAperta(partita.id);
  }, [partita?.id]);
  useEffect(() => {
    if (partita) void salvaVisita(partita, freccette);
  }, [partita, freccette]);

  // A partita finita si passa al riepilogo, dopo l'eventuale festa.
  const finita = partita !== null && partita.stato !== 'in_corso';
  useEffect(() => {
    if (!finita) return;
    const t = setTimeout(() => router.replace({ pathname: '/fine-partita', params: { id: partita!.id } }), festa ? DURATE[festa.livello] + 300 : 0);
    return () => clearTimeout(t);
  }, [finita, partita, festa]);

  if (!partita) {
    return (
      <View style={stili.caricamento}>
        <ActivityIndicator color={colori.primario} />
      </View>
    );
  }

  const coloriPartita = assegnaColori(partita.giocatori.map((g) => profili[g.id]?.colore), coloriGiocatori);
  const coloreDi = (gid: string) => coloriPartita[Math.max(0, partita.giocatori.findIndex((g) => g.id === gid))];
  const stato = statoPartita(partita);
  const set = partita.set[partita.set.length - 1];
  const leg = set.legs[set.legs.length - 1];
  // A partita finita resta evidenziato chi ha vinto.
  const attivoId = stato.giocatoreDiTurnoId ?? partita.vincitoreId ?? partita.giocatori[0].id;
  const attivo = stato.punteggi.find((p) => p.giocatoreId === attivoId)!;
  const nomeAttivo = partita.giocatori.find((g) => g.id === attivoId)!.nome;
  const coloreAttivo = coloreDi(attivoId);
  const turni = turniPartita(partita);
  const sommaFreccette = freccette.reduce((n, f) => n + valoreFreccetta(f), 0);
  const rimanenteAttivo = attivo.rimanente - (modo === 'freccette' ? sommaFreccette : 0);
  const chiusura = !finita ? suggerisciChiusura(rimanenteAttivo, (3 - (modo === 'freccette' ? freccette.length : 0)) as 1 | 2 | 3) : null;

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

  async function aggiorna(nuova: Partita) {
    setPartita(nuova);
    setValore('');
    setFreccette([]);
    setErrore(undefined);
    await salvaPartita(nuova);
  }

  const appenaInviato = () => Date.now() - ultimoInvio.current < PAUSA_DOPO_TURNO_MS;

  function prova(input: InputTurno) {
    if (appenaInviato()) return;
    try {
      const nuova = registraTurno(partita!, input);
      // Il turno appena inserito è l'ultimo del leg corrente, o di quello appena chiuso.
      const turno = [...nuova.set.flatMap((s) => s.legs)].reverse().find((l) => l.turni.length > 0)!.turni.slice(-1)[0];
      const livello = turno.bust ? null : livelloFesta(turno.punteggio, turno.chiusura);
      if (livello) {
        setFesta({ livello, punteggio: turno.punteggio, colore: coloreDi(turno.giocatoreId), freccette: turno.freccette, numeroFreccette: turno.freccetteLanciate, n: Date.now() });
        effetti(livello);
      }
      ultimoInvio.current = Date.now();
      const nome = nuova.giocatori.find((g) => g.id === turno.giocatoreId)!.nome;
      const nuovoSet = nuova.set.length > partita!.set.length;
      setAvviso(
        turno.bust
          ? { titolo: 'BUST!', testo: `${nome} resta a ${turno.rimanentePrima}`, colore: colori.rosso, n: Date.now() }
          : turno.chiusura && !livello && nuova.stato === 'in_corso'
            ? { titolo: `${nuovoSet ? 'SET' : 'LEG'} A ${nome.toUpperCase()}!`, testo: `Chiusura ${turno.punteggio}`, colore: coloreDi(turno.giocatoreId), n: Date.now() }
            : null,
      );
      setImpulso({ id: turno.giocatoreId, n: Date.now() });
      void aggiorna(nuova);
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Inserimento non valido');
      setFreccette([]);
    }
  }

  function inviaTotale() {
    // Senza un numero non si invia niente: per zero punti si scrive 0.
    if (!valore || finita || appenaInviato()) return;
    const punteggio = Number(valore);
    if (!eTotaleValido(punteggio)) return setErrore('Punteggio non valido');
    const prima = attivo.rimanente;
    const chiude = punteggio === prima;
    if (chiude && !eChiudibile(prima)) return setErrore('Questo punteggio non si può chiudere');
    // Le freccette al doppio servono per la % di chiusura: si chiedono solo se la risposta non è scontata.
    const minimo = chiude ? minimoFreccettePerChiudere(prima) : 3;
    const { min, max } = freccetteAlDoppioPossibili(prima, punteggio);
    if ((chiude && minimo < 3) || min !== max) return setDomanda({ prima, punteggio, minimo });
    prova({ tipo: 'totale', punteggio, freccetteAlDoppio: max });
  }

  function rispondi(r: RispostaChiusura) {
    const d = domanda!;
    setDomanda(null);
    prova({ tipo: 'totale', punteggio: d.punteggio, freccetteLanciate: r.freccetteLanciate, freccetteAlDoppio: r.freccetteAlDoppio });
  }

  function aggiungiFreccetta(f: Freccetta) {
    if (finita || appenaInviato()) return;
    setErrore(undefined);
    const nuove = [...freccette, f];
    const dopo = attivo.rimanente - nuove.reduce((n, x) => n + valoreFreccetta(x), 0);
    // Il turno finisce dopo 3 freccette, con un bust (sotto 2) o con la chiusura.
    if (nuove.length === 3 || dopo < 2) prova({ tipo: 'freccette', freccette: nuove });
    else setFreccette(nuove);
  }

  /** Sui doppi: tutte le freccette rimaste del turno fuori. */
  function mancatoTre() {
    if (finita || appenaInviato()) return;
    setErrore(undefined);
    if (modo === 'freccette') {
      const fuori: Freccetta[] = Array.from({ length: 3 - freccette.length }, () => ({ settore: 0, moltiplicatore: 1 }));
      return prova({ tipo: 'freccette', freccette: [...freccette, ...fuori] });
    }
    setValore('');
    prova({ tipo: 'totale', punteggio: 0, freccetteAlDoppio: 3 });
  }

  function annulla() {
    setErrore(undefined);
    if (modo === 'freccette' && freccette.length > 0) return setFreccette(freccette.slice(0, -1));
    const { partita: prima, freccette: rimaste } = annullaUltimaFreccetta(partita!);
    setAvviso(null);
    setFesta(null);
    void aggiorna(prima);
    // Freccetta per freccetta si toglie solo l'ultima: le altre del turno restano.
    if (modo === 'freccette') setFreccette(rimaste);
  }

  async function cancella() {
    await eliminaPartita(partita!.id);
    router.dismissTo('/');
  }

  // Il prematch parte solo a partita nuova e solo se c'è almeno un audio scelto.
  const nessunTurno = partita.set.every((st) => st.legs.every((l) => l.turni.length === 0));
  const haAudio =
    Object.entries(suoni ?? {}).some(([chiave, a]) => chiave !== 'voci' && !!a) ||
    partita.giocatori.some((g) => {
      const voce = voceDi(suoni, g.nome, profili[g.id]?.voce);
      return profili[g.id]?.canzoneIngresso || voce.nome || voce.inizia;
    });
  // Prima di tutto si decide chi tira per primo (bull, moneta o scelta).
  const mostraChiInizia = !sceltaFatta && nessunTurno && partita.giocatori.length > 1 && !finita;
  const mostraPrematch = !mostraChiInizia && !prematchFatto && suoni !== null && nessunTurno && haAudio;

  const testoTurno = (finita ? `VINCE ${nomeAttivo}!` : `TOCCA A ${nomeAttivo}!`).toUpperCase();
  // La scritta si stringe quanto basta per non tagliare il nome accanto al suggerimento.
  const spazioChiusura = chiusura ? chiusura.map(etichettaFreccetta).join(' ').length * 9 + 40 : 0;
  const spazioTurno = Math.min(width, 640) - spazi.m * 2 - spazioChiusura;
  const corpoTurno = Math.min(densita !== 'comoda' ? 28 : 38, Math.floor(spazioTurno / (testoTurno.length * 0.46)));

  const imp = partita.impostazioni;
  const formato = imp.setPerPartita > 1 ? `PRIMO A ${imp.setPerPartita} SET` : imp.formatoScelto === 'alMeglioDi' ? `AL MEGLIO DI ${imp.legPerSet * 2 - 1} LEG` : `PRIMO A ${imp.legPerSet} LEG`;
  const dettaglio = [String(imp.punteggioIniziale), imp.setPerPartita > 1 ? `SET ${stato.numeroSet}` : null, `LEG ${stato.numeroLeg}`].filter(Boolean).join(' · ');

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Stack.Screen options={{ 
          title: formato,
          headerShown: !mostraPrematch && !mostraChiInizia,
          headerLeft: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Esci dalla partita" hitSlop={12} onPress={() => setUscita(true)} style={stili.esci}>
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
        </View>

        <Tastiera
          modo={modo}
          onCambiaModo={(m) => {
            setModo(m);
            setFreccette([]);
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
          onAnnulla={annulla}
          puoAnnullare={freccette.length > 0 || !nessunTurno}
          errore={errore}
          aiDoppi={!finita && rimanenteAttivo <= 50 && eChiudibile(rimanenteAttivo)}
          onMancatoTre={mancatoTre}
          piccola={densita === 'minima'}
        />
      </View>

      {mostraChiInizia && (
        <ChiInizia
          giocatori={partita.giocatori.map((g) => ({ id: g.id, nome: g.nome, colore: coloreDi(g.id) }))}
          iniziaId={partita.set[0].legs[0].iniziaGiocatoreId}
          onScelta={(gid) => {
            if (gid !== partita.set[0].legs[0].iniziaGiocatoreId) void aggiorna(scegliChiInizia(partita, gid));
            setSceltaFatta(true);
          }}
          onEsci={() => setUscita(true)}
        />
      )}
      {mostraPrematch && (
        <Prematch
          giocatori={partita.giocatori.map((g) => ({
            id: g.id,
            nome: g.nome,
            soprannome: profili[g.id]?.soprannome,
            colore: coloreDi(g.id),
            canzone: profili[g.id]?.canzoneIngresso,
            voceNome: voceDi(suoni, g.nome, profili[g.id]?.voce).nome,
            voceInizia: voceDi(suoni, g.nome, profili[g.id]?.voce).inizia,
          }))}
          iniziaId={partita.set[0].legs[0].iniziaGiocatoreId}
          storico={storico}
          suoni={suoni ?? {}}
          onFine={() => setPrematchFatto(true)}
        />
      )}
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={festa.colore} freccette={festa.freccette} numeroFreccette={festa.numeroFreccette} onFine={() => setFesta(null)} />}
      {avviso && <Avviso key={avviso.n} {...avviso} onFine={() => setAvviso(null)} />}
      {uscita && <MenuUscita onContinua={() => setUscita(false)} onEsci={() => { setUscita(false); router.dismissTo('/'); }} onCancella={cancella} giocatori={nessunTurno || finita ? [] : partita.giocatori} onResa={(gid) => { setUscita(false); setAvviso(null); setFesta(null); void aggiorna(terminaPerResa(partita, gid)); }} />}
      {domanda && <DomandaChiusura prima={domanda.prima} punteggio={domanda.punteggio} minimo={domanda.minimo} onRisposta={rispondi} onChiudi={() => setDomanda(null)} />}
    </SafeAreaView>
  );
}

function partitaDiProva(): Partita {
  return creaPartita({
    id: nuovoId(),
    impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'alMeglioDi' },
    giocatori: [
      { id: nuovoId(), nome: 'Francesco' },
      { id: nuovoId(), nome: 'Alessio' },
    ],
  });
}

const stili = StyleSheet.create({
  caricamento: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center' },
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: spazi.m, paddingTop: spazi.s, gap: spazi.m, justifyContent: 'space-between' },
  esci: { paddingHorizontal: spazi.m, paddingVertical: spazi.s },
  esciTesto: { color: colori.testo, fontFamily: caratteri.medio, fontSize: 20 },
  dettaglio: { color: colori.testoTenue, fontFamily: caratteri.medio, fontSize: 18, textAlign: 'center', letterSpacing: 1, marginBottom: -spazi.s },
  turno: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, marginTop: spazi.s },
  tocca: { fontFamily: caratteri.titolo, fontSize: 38, flexShrink: 1 },
  chiusura: { borderWidth: 2, borderRadius: raggio.bottone, paddingHorizontal: 12, paddingVertical: 2 },
  chiusuraTesto: { color: colori.testo, fontFamily: caratteri.numero, fontSize: 22 },
});
