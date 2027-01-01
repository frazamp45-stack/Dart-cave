import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { mediaTreFreccette, riepilogoPartita, turniPartita } from '@dartcave/stats';
import { inFrase } from '@/bot/livelli';
import { nomeAlTavolo } from '@/bot/partita';
import { Bottone } from '@/ui/Bottone';
import { Intestazione } from '@/ui/Testata';
import type { DatiMaglia } from '@/ui/maglie';
import { Testo } from '@/ui/Testo';
import { colori, misure, raggio, spazi, suScuro, tipografia } from '@/ui/tema';
import { Avviso, type DatiAvviso } from './Avviso';
import { DettaglioPartita } from './DettaglioPartita';
import { DomandaChiusura, type RispostaChiusura } from './DomandaChiusura';
import { useEffetti, useSuonoTasto } from './effetti';
import { DURATE, Festa, livelloFesta, type LivelloFesta } from './Festa';
import { SchedeGiocatori, type DatiScheda, type Densita } from './SchedeGiocatori';
import { StoricoTurni } from './StoricoTurni';
import { Tastiera, type Modo } from './Tastiera';
import { TurniDelLeg } from './TurniDelLeg';
import { turnoCompleto } from './turnoCompleto';
import type { Sponsor } from '@/sponsor';
import { soprannomeAccanto } from '@/profilo';
import { Vittoria, type DatiVittoria } from './Vittoria';

/** Dopo un turno i tocchi si ignorano per un attimo: un doppio tocco non deve segnare all'avversario. */
const PAUSA_DOPO_TURNO_MS = 400;

interface Props {
  partita: Partita;
  coloreDi: (giocatoreId: string) => string;
  magliaDi?: (giocatoreId: string) => DatiMaglia | undefined;
  /** Soprannome e sponsor, per la festa di chi vince. */
  soprannomeDi?: (giocatoreId: string) => string | undefined;
  sponsorDi?: (giocatoreId: string) => Sponsor | undefined;
  /** Le freccette del turno a metà, di chi sta tirando. Le tiene chi usa il tavolo, che può salvarle. */
  freccette: Freccetta[];
  onFreccette: (f: Freccetta[]) => void;
  /** Turno valido inserito: `nuova` è la partita con il turno dentro. */
  onTurno: (input: InputTurno, nuova: Partita) => void;
  /** Toglie l'ultimo turno. Se manca si possono togliere solo le freccette del turno a metà. */
  onAnnullaTurno?: (modo: Modo) => void;
  /** Un turno vecchio del leg è stato corretto. Se manca, i turni vecchi non si correggono (online li tiene il server). */
  onCorretta?: (nuova: Partita) => void;
  /** Partita finita, dopo l'eventuale animazione. */
  onFinita: () => void;
  onEsci: () => void;
  mostraIntestazione?: boolean;
  /** Online: chi usa questo telefono. Quando tocca all'altro la tastiera lascia il posto ai turni del leg. */
  mioId?: string;
  /** Il bersaglio al posto della tastiera mentre tira il bot, o l'avversario online che segna le freccette. Alto al massimo così. */
  attesa?: (massima: number) => ReactNode;
  /** Online, con un server che non sa correggere: l'ultima freccetta si conferma con Invia. Altrimenti il turno parte da solo. */
  conferma?: boolean;
  /** Online: cambia il mio ultimo tiro mentre aspetto l'altro. */
  onCorreggi?: () => void;
  /** Sto cambiando un tiro già inviato: finché non è completo vale quello di prima. */
  correzione?: { onLascia: () => void };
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
  const { partita, coloreDi, magliaDi, soprannomeDi, sponsorDi, freccette, onFreccette, onTurno, onAnnullaTurno, onCorretta, onFinita, onEsci, mostraIntestazione = true, mioId, attesa, conferma = false, onCorreggi, correzione, bloccato, nota } = props;
  const [modo, setModo] = useState<Modo>('freccette');
  const [valore, setValore] = useState('');
  const [domanda, setDomanda] = useState<{ prima: number; punteggio: number; minimo: 1 | 2 | 3 } | null>(null);
  const [errore, setErrore] = useState<string>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; colore: string; freccette?: Freccetta[]; numeroFreccette: 1 | 2 | 3; n: number } | null>(null);
  const [impulso, setImpulso] = useState<{ id: string; n: number } | null>(null);
  const [avviso, setAvviso] = useState<DatiAvviso | null>(null);
  const [vittoria, setVittoria] = useState<DatiVittoria | null>(null);
  const [aperte, apriStatistiche] = useState(false);
  const [elencoTurni, apriTurni] = useState(false);
  const ultimoInvio = useRef(0);
  const { width } = useWindowDimensions();
  const effetti = useEffetti();
  const colpo = useSuonoTasto();
  // Quanto spazio c'è davvero: sugli schermi più bassi schede e tasti si stringono.
  const [altezza, setAltezza] = useState(0);
  const righeSchede = Math.ceil(partita.giocatori.length / 2);
  const densita: Densita = altezza >= (righeSchede > 1 ? 580 + righeSchede * 100 : 660) || altezza === 0 ? 'comoda'
    : altezza >= 460 + righeSchede * 100 ? 'compatta' : 'minima';

  // I tasti si fermano a un'altezza comoda; quella che avanza (tolta la riga del turno) va alle schede.
  const altezzaTasti = width >= 600 ? 640 : misure.tastiera;
  const altezzaSchede = altezza - altezzaTasti - ALTEZZA_TURNO - spazi.s * 3;

  const finita = partita.stato !== 'in_corso';
  const stato = statoPartita(partita);
  const inAttesa = !finita && mioId !== undefined && stato.giocatoreDiTurnoId !== mioId;
  const set = partita.set[partita.set.length - 1];
  const leg = set.legs[set.legs.length - 1];
  // A partita finita resta evidenziato chi ha vinto.
  const attivoId = stato.giocatoreDiTurnoId ?? partita.vincitoreId ?? partita.giocatori[0].id;
  const attivo = stato.punteggi.find((p) => p.giocatoreId === attivoId)!;
  const alTiro = partita.giocatori.find((g) => g.id === attivoId)!;
  const nomeAttivo = nomeAlTavolo(alTiro);
  const coloreAttivo = coloreDi(attivoId);
  const turni = turniPartita(partita);
  const sommaFreccette = freccette.reduce((n, f) => n + valoreFreccetta(f), 0);
  // Con la conferma, o se l'invio non è riuscito, le freccette restano sul tavolo finché non si tocca il tasto.
  const dopoFreccette = attivo.rimanente - sommaFreccette;
  const daConfermare = mioId !== undefined && !finita && !inAttesa && modo === 'freccette' && freccette.length > 0 && turnoCompleto(freccette, attivo.rimanente);
  // Le freccette dell'altro arrivano una alla volta, comunque sia messa la tastiera.
  const unaPerUna = modo === 'freccette' || (inAttesa && !!attesa);
  const sballo = (daConfermare || (inAttesa && freccette.length > 0)) && (dopoFreccette < 0 || dopoFreccette === 1 || (dopoFreccette === 0 && !eDoppio(freccette[freccette.length - 1])));
  const rimanenteAttivo = unaPerUna && !sballo ? dopoFreccette : attivo.rimanente;
  const chiusura = !finita && (!inAttesa || attesa) && !daConfermare && !(inAttesa && turnoCompleto(freccette, attivo.rimanente))
    ? suggerisciChiusura(rimanenteAttivo, (3 - (unaPerUna ? freccette.length : 0)) as 1 | 2 | 3) : null;

  // Mentre tira l'avversario si vede cosa gli serve per chiudere.
  const suaChiusura = inAttesa ? suggerisciChiusura(attivo.rimanente, 3) : null;
  const riepilogo = riepilogoPartita(partita);
  // Mentre tira il bot l'elenco non si apre: il leg cambierebbe sotto gli occhi.
  const conTurni = !!onCorretta && !finita && !inAttesa && leg.turni.length > 0;

  const schede: DatiScheda[] = partita.giocatori.map((g) => {
    const p = stato.punteggi.find((x) => x.giocatoreId === g.id)!;
    const suoi = leg.turni.filter((t) => t.giocatoreId === g.id);
    const ultimo = suoi[suoi.length - 1];
    return {
      id: g.id,
      nome: nomeAlTavolo(g),
      colore: coloreDi(g.id),
      maglia: magliaDi?.(g.id),
      punteggio: p,
      media: mediaTreFreccette(turni.filter((t) => t.giocatoreId === g.id)),
      ultimo: ultimo ? (ultimo.bust ? 'Bust' : String(ultimo.punteggio)) : undefined,
      chiusure: riepilogo.find((r) => r.giocatoreId === g.id)?.percentualeDoppi,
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
    setVittoria(null);
    if (!nuovo) {
      // Turno tolto: la sua festa non vale più.
      setFesta(null);
      setAvviso(null);
    } else {
      setValore('');
      setDomanda(null);
      setErrore(undefined);
    }
    const livello = nuovo && !nuovo.bust ? livelloFesta(nuovo.punteggio, nuovo.chiusura) : null;
    if (nuovo) {
      const n = Date.now();
      const colore = coloreDi(nuovo.giocatoreId);
      const chi = partita.giocatori.find((g) => g.id === nuovo.giocatoreId)!;
      const nome = nomeAlTavolo(chi);
      setImpulso({ id: nuovo.giocatoreId, n });
      setFesta(livello && { livello, punteggio: nuovo.punteggio, colore, freccette: nuovo.freccette, numeroFreccette: nuovo.freccetteLanciate, n });
      effetti(livello);
      setAvviso(
        nuovo.bust
          ? { titolo: 'Bust!', testo: `${nome} resta a ${nuovo.rimanentePrima}`, colore: colori.rosso, n }
          : nuovo.chiusura && !livello && partita.stato === 'in_corso'
            ? { titolo: `${nuovoSet ? 'Set' : 'Leg'} ${chi.bot ? `per ${inFrase(nome)}` : `a ${nome}`}!`, testo: `Chiusura ${nuovo.punteggio}`, colore, n }
            : null,
      );
    }
    if (partita.stato === 'in_corso') return;
    const vince = nuovo?.chiusura ? partita.giocatori.find((g) => g.id === partita.vincitoreId) : undefined;
    // Con una resa, o riaprendo una partita già finita, si va dritti al riepilogo.
    const t = setTimeout(() => {
      if (!nuovo || !vince) return allaFine.current();
      effetti('vittoria');
      setVittoria({
        nome: nomeAlTavolo(vince),
        colore: coloreDi(vince.id),
        maglia: magliaDi?.(vince.id),
        soprannome: soprannomeAccanto(vince.nome, soprannomeDi?.(vince.id)),
        sponsor: sponsorDi?.(vince.id),
        aSchermoPieno: !vince.bot,
        dettaglio: `${risultatoFinale(partita, vince.id)} · Chiusura ${nuovo.punteggio}`,
        chiusura: livello ? undefined : { punteggio: nuovo.punteggio, freccette: nuovo.freccette, numeroFreccette: nuovo.freccetteLanciate },
      });
    }, livello ? DURATE[livello] - 300 : 0);
    return () => clearTimeout(t);
    // Solo i cambi di turno o di stato: lo stesso turno riletto dal server non si festeggia due volte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turni.length, partita.stato]);

  // Online: due vibrazioni quando torna il mio turno, per chi ha posato il telefono.
  const aspettavo = useRef(inAttesa);
  useEffect(() => {
    if (aspettavo.current && !inAttesa && !finita && !attesa && !correzione) Vibration.vibrate([0, 400, 200, 400]);
    aspettavo.current = inAttesa;
  }, [inAttesa, finita, attesa, correzione]);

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
    if (!conferma && !bloccato && turnoCompleto(nuove, attivo.rimanente)) invia({ tipo: 'freccette', freccette: nuove });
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

  const testoTurno = finita ? (partita.vincitoreId ? `Vince ${nomeAttivo}!` : 'Partita abbandonata')
    : daConfermare ? (sballo ? 'Bust: confermi?' : conferma ? 'Controlla e invia' : 'Tiro non inviato')
      : correzione ? 'Cambia il tuo tiro'
      : attivoId === mioId ? 'Tocca a te!' : alTiro.bot ? `Tira ${inFrase(nomeAttivo)}` : `Tocca a ${nomeAttivo}!`;
  // La scritta si stringe quanto basta per non tagliare il nome accanto al suggerimento.
  const spazioChiusura = chiusura ? chiusura.map(etichettaFreccetta).join(' ').length * 9 + 40 : 0;
  const spazioTurno = Math.min(width, 640) - spazi.m * 2 - spazioChiusura;
  const corpoTurno = Math.min(tipografia.titolo.fontSize, Math.floor(spazioTurno / (testoTurno.length * 0.46)));

  const imp = partita.impostazioni;
  const formato = imp.setPerPartita > 1 ? `Primo a ${imp.setPerPartita} set` : imp.formatoScelto === 'alMeglioDi' ? `Al meglio di ${imp.legPerSet * 2 - 1} leg` : `Primo a ${imp.legPerSet} leg`;
  const dettaglio = [String(imp.punteggioIniziale), imp.setPerPartita > 1 ? `Set ${stato.numeroSet}` : null, `Leg ${stato.numeroLeg}`].filter(Boolean).join(' · ');

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Intestazione titolo={formato} sotto={dettaglio} mostra={mostraIntestazione && !elencoTurni} onIndietro={onEsci} etichettaIndietro="Esci dalla partita"
        azione={conTurni ? { icona: 'list', etichetta: 'Turni del leg', onPress: () => apriTurni(true) } : undefined} />
      <View style={stili.colonna} onLayout={(e) => setAltezza(e.nativeEvent.layout.height)}>
        <View style={{ gap: spazi.s }}>
          <SchedeGiocatori densita={densita} altezza={altezzaSchede} larghezza={Math.min(width, 640) - spazi.m * 2} schede={schede} attivoId={attivoId} mostraSet={imp.setPerPartita > 1} impulso={impulso} onDettaglio={() => apriStatistiche(true)} />
          <View style={stili.turno}>
            <Testo variante="titolo" accessibilityRole="none" style={[stili.tocca, { color: suScuro(coloreAttivo), fontSize: corpoTurno }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
              {testoTurno}
            </Testo>
            {chiusura && (
              <View style={[stili.chiusura, { borderColor: suScuro(coloreAttivo) }]}>
                <Testo variante="sottotitolo" maxFontSizeMultiplier={1.15}>{chiusura.map(etichettaFreccetta).join(' ')}</Testo>
              </View>
            )}
          </View>
          {!!(bloccato ?? nota) && <Testo variante="etichetta" accessibilityRole="alert" colore="pericolo" style={stili.centro}>{bloccato ?? nota}</Testo>}
        </View>

        {inAttesa ? (
          <View style={[stili.attesa, { maxHeight: altezzaTasti }]}>
            {attesa ? attesa(altezzaTasti) : <StoricoTurni massima={altezzaTasti} leg={leg} attivoId={attivoId} chiusura={suaChiusura?.map(etichettaFreccetta).join(' ')} onTurno={onCorreggi && !bloccato ? () => onCorreggi() : undefined} solo={leg.turni.length - 1} giocatori={partita.giocatori.map((g) => ({ id: g.id, nome: g.id === mioId ? 'Tu' : g.nome, colore: suScuro(coloreDi(g.id)) }))} />}
            {onCorreggi && <Bottone testo="Cambia il mio tiro" icona="edit-2" variante="neutro" disabled={!!bloccato} onPress={onCorreggi} />}
          </View>
        ) : (<>
          {correzione && <Bottone testo="Lascia com'era" icona="x" variante="neutro" onPress={correzione.onLascia} />}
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
            onColpo={colpo}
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
            testoConferma={conferma ? 'Invia' : 'Riprova'}
            onConferma={daConfermare ? () => invia({ tipo: 'freccette', freccette }) : undefined}
            bloccata={!!bloccato}
            errore={errore}
            aiDoppi={!finita && !daConfermare && rimanenteAttivo <= 50 && eChiudibile(rimanenteAttivo)}
            onMancatoTre={mancatoTre}
            piccola={densita === 'minima'}
            massima={altezzaTasti}
          />
        </>)}
      </View>
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={suScuro(festa.colore)} freccette={festa.freccette} numeroFreccette={festa.numeroFreccette} onFine={() => setFesta(null)} />}
      {avviso && <Avviso key={avviso.n} {...avviso} onFine={() => setAvviso(null)} />}
      {vittoria && <Vittoria {...vittoria} onFine={() => allaFine.current()} />}
      {aperte && !finita && <DettaglioPartita partita={partita} coloreDi={coloreDi} onChiudi={() => apriStatistiche(false)} />}
      {elencoTurni && conTurni && (
        <TurniDelLeg partita={partita} coloreDi={coloreDi} modo={modo} onChiudi={() => apriTurni(false)}
          onCorretta={(nuova) => {
            // Se le freccette già segnate non stanno più nei punti rimasti, il turno a metà si rifà.
            const resta = statoPartita(nuova).punteggi.find((x) => x.giocatoreId === attivoId)!.rimanente;
            if (turnoCompleto(freccette, resta)) onFreccette([]);
            setErrore(undefined);
            onCorretta!(nuova);
          }} />
      )}
      {domanda && !inAttesa && <DomandaChiusura prima={domanda.prima} punteggio={domanda.punteggio} minimo={domanda.minimo} onRisposta={rispondi} onChiudi={() => setDomanda(null)} />}
    </SafeAreaView>
  );
}

const ALTEZZA_TURNO = 40;

/** Set o leg dei due giocatori, prima quelli di chi ha vinto. Con un leg solo, o in più di due, basta dire che ha vinto. */
function risultatoFinale(p: Partita, vincitoreId: string): string {
  const { setPerPartita, legPerSet } = p.impostazioni;
  if (p.giocatori.length !== 2 || (setPerPartita === 1 && legPerSet === 1)) return 'Vince la partita';
  const punti = statoPartita(p).punteggi.map((x) => ({ id: x.giocatoreId, n: setPerPartita > 1 ? x.setVinti : x.legVintiNelSet }));
  return `Vince ${punti.find((x) => x.id === vincitoreId)!.n} - ${punti.find((x) => x.id !== vincitoreId)!.n}`;
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: spazi.m, paddingBottom: spazi.s, gap: spazi.s, justifyContent: 'space-between' },
  turno: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, minHeight: ALTEZZA_TURNO },
  tocca: { flexShrink: 1 },
  chiusura: { borderWidth: 2, borderRadius: raggio.bottone, paddingHorizontal: spazi.sm, paddingVertical: 2 },
  attesa: { flex: 1, gap: spazi.s },
  centro: { textAlign: 'center' },
});
