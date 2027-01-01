import { andamentoDi, annullaAllenamento, etichettaFreccetta, suggerisciChiusura, tiraAllenamento, TENTATIVI, valoreFreccetta, type Allenamento, type Freccetta, type Obiettivo, type Settore } from '@dartcave/core';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GIOCHI, nomeVariante, parziale, ROUTINE, variantiDi } from '@/allenamento/catalogo';
import { caricaAllenamento, eliminaAllenamento, salvaAllenamento } from '@/storage';
import { annunciaTrofeiAllenamento } from '@/trofei/annunci';
import { Bottone } from '@/ui/Bottone';
import { Dialogo } from '@/ui/Dialogo';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, contorno, misure, raggio, spazi, suScuro, testoSu } from '@/ui/tema';
import { Avviso, type DatiAvviso } from '../Gioco/Avviso';
import { Bersaglio } from '../Gioco/Bersaglio';
import { useEffetti, useSuonoTasto } from '../Gioco/effetti';
import { DURATE, Festa, livelloFesta, type LivelloFesta } from '../Gioco/Festa';
import { Tastiera } from '../Gioco/Tastiera';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import { Tasti } from './Tasti';

/** In compagnia un doppio tocco a fine turno non deve segnare a chi viene dopo. */
const PAUSA_MS = 400;
const DOPPI: Freccetta[] = [...Array.from({ length: 20 }, (_, i) => i + 1), 25].map((n) => ({ settore: n as Settore, moltiplicatore: 2 }));
const TRIPLI = DOPPI.slice(0, 20).map((f): Freccetta => ({ ...f, moltiplicatore: 3 }));

/** Si gioca un minigioco. Si apre con l'`id` di un allenamento salvato e salva a ogni freccetta. */
export default function GiocoAllenamento() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const [al, imposta] = useState<Allenamento | null>();
  useEffect(() => {
    caricaAllenamento(id).then((x) => imposta(x ?? null), () => imposta(null));
  }, [id]);
  if (!al) return (
    <View style={s.vuoto}>
      {al === undefined ? <ActivityIndicator color={colori.primarioVivo} /> : <Testo colore="testoTenue">Allenamento non trovato</Testo>}
    </View>
  );
  return <Campo key={al.id} iniziale={al} />;
}

function Campo({ iniziale }: { iniziale: Allenamento }) {
  useKeepAwake();
  const [al, imposta] = useState(iniziale);
  const [uscita, chiediUscita] = useState(false);
  const [errore, segnala] = useState(false);
  const [avviso, avvisa] = useState<DatiAvviso | null>(null);
  const [festa, festeggia] = useState<{ livello: LivelloFesta; punti: number; freccette: Freccetta[]; colore: string; n: number } | null>(null);
  const [alto, misura] = useState(0);
  const { width } = useWindowDimensions();
  const coloreDi = useColoriPartita(al);
  const effetti = useEffetti();
  const colpo = useSuonoTasto();
  const pausa = useRef(0);
  const giro = useRef(0);
  const attesaFine = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { giro.current++; clearTimeout(attesaFine.current); }, []);

  const ora = andamentoDi(al);
  const insieme = al.giocatori.length > 1;
  // A gioco finito resta in vista chi ha tirato per ultimo.
  const chi = ora.attivoId ?? al.turni[al.turni.length - 1].giocatoreId;
  const a = ora.giocatori.find((g) => g.giocatoreId === chi)!;
  const nomeDi = (gid: string) => al.giocatori.find((g) => g.id === gid)!.nome;
  const colore = coloreDi(chi);
  const o = a.obiettivo;

  async function salva(nuovo: Allenamento, poi = 0) {
    const questo = ++giro.current;
    imposta(nuovo);
    clearTimeout(attesaFine.current);
    try {
      await salvaAllenamento(nuovo);
      segnala(false);
    } catch {
      return segnala(true);
    }
    // Se nel frattempo si è annullato, la fine non vale più.
    if (nuovo.stato !== 'finita' || questo !== giro.current) return;
    attesaFine.current = setTimeout(() => {
      void annunciaTrofeiAllenamento(nuovo);
      router.replace({ pathname: '/allenamento-fine', params: { id: nuovo.id } });
    }, poi);
  }

  function tira(freccette: Freccetta[]) {
    if (ora.finita || Date.now() < pausa.current) return;
    colpo();
    const nuovo = freccette.reduce((x, f) => tiraAllenamento(x, f), al);
    const dopo = andamentoDi(nuovo);
    if (dopo.inMano.length) return void salva(nuovo);

    // Turno finito: si racconta com'è andato.
    if (insieme) pausa.current = Date.now() + PAUSA_MS;
    const turno = nuovo.turni[nuovo.turni.length - 1].freccette;
    const punti = turno.reduce((n, f) => n + valoreFreccetta(f), 0);
    const chiuso = dopo.esito === 'chiuso';
    const livello = chiuso || al.gioco === 'punti' ? livelloFesta(punti, chiuso) : null;
    const n = Date.now();
    festeggia(livello && { livello, punti, freccette: turno, colore, n });
    const scritta = livello ? null : racconta(dopo.esito, dopo.giocatori.find((g) => g.giocatoreId === chi)!);
    avvisa(scritta && { ...scritta, colore: scritta.male ? colori.rosso : colore, n });
    effetti(livello ?? (dopo.esito === 'shanghai' ? 'co70' : null));
    void salva(nuovo, livello ? DURATE[livello] : scritta ? 1500 : 500);
  }

  function annulla() {
    avvisa(null);
    festeggia(null);
    pausa.current = 0;
    void salva(annullaAllenamento(al));
  }

  async function cancella() {
    try {
      await eliminaAllenamento(al.id);
      router.back();
    } catch {
      chiediUscita(false);
      segnala(true);
    }
  }

  const routine = al.routine && ROUTINE.find((r) => r.id === al.routine!.id);
  const sotto = [routine && `${al.routine!.passo + 1} di ${routine.passi.length}`, variantiDi(al.gioco).length > 1 && nomeVariante(al)].filter(Boolean).join(' · ');
  const semplici = o?.tipo === 'numero' || o?.tipo === 'doppio';
  // Sugli schermi bassi la tastiera intera si stringe, mai sotto quello che serve per toccarla bene.
  const altezzaTasti = Math.max(316, Math.min(misure.tastiera, alto * 0.62));
  const tasti = {
    inMano: ora.inMano.length, onTira: tira, onAnnulla: annulla, puoAnnullare: al.turni.length > 0,
  };
  const chiusura = o?.tipo === 'chiusura' ? suggerisciChiusura(o.rimanente, (3 - ora.inMano.length) as 1 | 2 | 3) : null;

  return (
    <SafeAreaView edges={['bottom']} style={s.schermo}>
      <Intestazione titolo={GIOCHI[al.gioco].nome} sotto={sotto || undefined} onIndietro={() => chiediUscita(true)} etichettaIndietro="Esci dall’allenamento" />
      <View style={s.colonna} onLayout={(e) => misura(e.nativeEvent.layout.height)}>
        {insieme && <View style={s.giocatori}>
          {ora.giocatori.map((g) => {
            const suo = coloreDi(g.giocatoreId);
            const attivo = g.giocatoreId === chi;
            const inchiostro = attivo ? testoSu(suo) : suScuro(suo);
            return (
              <View key={g.giocatoreId} style={[s.giocatore, { backgroundColor: attivo ? suo : colori.superficie }, attivo && contorno(suo)]}>
                <Testo variante="etichetta" numberOfLines={1} maxFontSizeMultiplier={1.15} style={[s.stringi, { color: inchiostro }]}>{nomeDi(g.giocatoreId)}</Testo>
                <Testo variante="sottotitolo" maxFontSizeMultiplier={1.15} style={{ color: inchiostro }}>{parziale(al.gioco, g)}</Testo>
              </View>
            );
          })}
        </View>}
        <Scheda al={al} a={a} o={o} colore={suScuro(colore)} prossima={chiusura} larga={Math.min(width, misure.colonna) - spazi.m * 2} />
        {/* La tastiera intera ha già la sua riga con le freccette. */}
        {semplici && <View style={s.tiri}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={s.tiro}>
              <Testo variante="sottotitolo" colore={ora.inMano[i] ? 'testo' : 'testoTenue'} maxFontSizeMultiplier={1.15}>{ora.inMano[i] ? scritta(ora.inMano[i], al.gioco === 'giro') : '–'}</Testo>
            </View>
          ))}
        </View>}
        {errore && <Testo variante="etichetta" accessibilityRole="alert" colore="pericolo" style={s.centro}>Salvataggio non riuscito: l’ultimo tiro può andare perso.</Testo>}
        {semplici ? <Tasti obiettivo={o} conAnelli={al.gioco === 'shanghai' || al.gioco === 'dimezza'} {...tasti} /> : (
          <View style={{ height: altezzaTasti }}>
            <Tastiera modo="freccette" colore={colore} freccette={ora.inMano} onColpo={() => {}} onFreccetta={(f) => tira([f])} valore="" onCambiaValore={() => {}} onInvia={() => {}}
              onAnnulla={annulla} puoAnnullare={tasti.puoAnnullare} aiDoppi={(o?.tipo === 'chiusura' && o.rimanente <= 50) || o?.tipo === 'qualunque'}
              onMancatoTre={() => tira(Array(3 - ora.inMano.length).fill({ settore: 0, moltiplicatore: 1 }))} piccola={altezzaTasti < 360} massima={altezzaTasti} />
          </View>
        )}
      </View>
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punti} colore={suScuro(festa.colore)} freccette={festa.freccette} numeroFreccette={festa.freccette.length as 1 | 2 | 3} onFine={() => festeggia(null)} />}
      {avviso && <Avviso key={avviso.n} {...avviso} onFine={() => avvisa(null)} />}
      {uscita && (
        <Dialogo titolo="Uscire dall’allenamento?" testo="Se esci resta salvato e lo riprendi da Allenamento." onChiudi={() => chiediUscita(false)}>
          <Bottone testo="Continua" onPress={() => chiediUscita(false)} />
          <Bottone testo="Esci e riprendi dopo" variante="neutro" onPress={() => router.back()} />
          <Bottone testo="Cancella allenamento" variante="pericolo" onPress={cancella} />
        </Dialogo>
      )}
    </SafeAreaView>
  );
}

/** Nel giro del bersaglio non si sa quale anello: si scrive solo il numero. */
const scritta = (f: Freccetta, soloNumero: boolean) => (f.settore === 0 ? 'Fuori' : soloNumero ? (f.settore === 25 ? 'Bull' : String(f.settore)) : etichettaFreccetta(f));

type Andamento = ReturnType<typeof andamentoDi>['giocatori'][number];

function racconta(esito: ReturnType<typeof andamentoDi>['esito'], a: Andamento): { titolo: string; testo: string; male?: boolean } | null {
  const ultimo = a.tentativi[a.tentativi.length - 1];
  switch (esito) {
    case 'chiuso': return { titolo: 'Chiuso!', testo: `${ultimo.punti} chiuso` };
    case 'mancata': return { titolo: 'Niente', testo: `Era ${ultimo.punti}`, male: true };
    case 'bust': return { titolo: 'Bust!', testo: a.obiettivo?.tipo === 'chiusura' ? `Riparti da ${a.obiettivo.rimanente}` : '', male: true };
    case 'dimezzato': return { titolo: 'Dimezzato!', testo: `Resti a ${a.punti}`, male: true };
    case 'shanghai': return { titolo: 'Shanghai!', testo: 'Singolo, doppio e triplo' };
    case 'eliminato': return { titolo: 'Sotto zero!', testo: 'Il 27 finisce qui', male: true };
    default: return null;
  }
}

/** Cosa c'è da colpire: la scritta, la zona accesa sul bersaglio e a che punto si è. */
function cosa(al: Allenamento, a: Andamento, o?: Obiettivo): { sopra: string; grande: string; zone: Freccetta[]; dati: [string, string | number][] } {
  const dati = ((): [string, string | number][] => {
    switch (al.gioco) {
      case 'giro': case 'doppi': return [['Freccette', a.freccette]];
      case 'caso': return [['Chiuse', a.prese], ['Turni', a.turniRimasti]];
      case 'scala': return [['Chiuse', a.prese], ['Turni', a.turniRimasti]];
      case 'punti': return [['A turno', a.freccette ? Math.round((a.punti / a.freccette) * 3) : '–']];
      default: return [['Punti', a.punti]];
    }
  })();
  if (!o) return { sopra: 'Finito', grande: parziale(al.gioco, a), zone: [], dati: [] };
  switch (o.tipo) {
    case 'numero': return {
      sopra: 'Tira al', grande: o.settore === 25 ? 'Bull' : String(o.settore), dati,
      zone: ([1, 2, 3] as const).map((moltiplicatore) => ({ settore: o.settore, moltiplicatore })),
    };
    case 'doppio': return { sopra: 'Tira al', grande: o.settore === 25 ? 'Bull' : `D${o.settore}`, zone: [{ settore: o.settore, moltiplicatore: 2 }], dati };
    case 'qualunque': return { sopra: 'Tira a un', grande: o.moltiplicatore === 2 ? 'Doppio' : 'Triplo', zone: o.moltiplicatore === 2 ? DOPPI : TRIPLI, dati };
    case 'chiusura': return { sopra: 'Chiudi', grande: String(o.rimanente), zone: [], dati };
    case 'punti': return { sopra: 'Punti', grande: String(a.punti), zone: [], dati };
  }
}

/** Quanto prendono le scritte sopra al bersaglio, margini compresi. */
const SCRITTE = 160;

function Scheda({ al, a, o, colore, prossima, larga }: { al: Allenamento; a: Andamento; o?: Obiettivo; colore: string; prossima: Freccetta[] | null; larga: number }) {
  const [alta, misura] = useState(0);
  const { sopra, grande, zone, dati } = cosa(al, a, o);
  const chiusure = al.gioco === 'caso' || al.gioco === 'scala';
  // Basso: la scritta si stringe e i dati stanno su una riga. Le chiusure hanno anche il suggerimento e i pallini.
  const stretta = alta < (chiusure ? 230 : 190);
  // Con tanto spazio il bersaglio va sotto, grande.
  const inColonna = alta >= 380 && zone.length > 0;
  const lato = inColonna ? Math.min(alta - SCRITTE, larga - spazi.m * 2) : Math.min(alta - spazi.m * 2, larga * 0.46);
  const conPallini = chiusure && a.tentativi.length > 0 && !stretta;
  const conteggio = `${Math.min(a.passo + 1, a.passi)} di ${a.passi}`;
  return (
    <View style={[s.scheda, inColonna && s.inColonna, conPallini && { paddingBottom: spazi.m }]} onLayout={(e) => misura(e.nativeEvent.layout.height)}>
      <View style={inColonna ? s.sopra : s.obiettivo}>
        <View style={inColonna && s.stringi}>
        <Testo variante="etichetta" colore="testoTenue" maxFontSizeMultiplier={1.15}>{sopra}</Testo>
        <Testo variante={stretta || grande.length > 4 ? 'enorme' : 'punteggio'} accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={{ color: colore }}>{grande}</Testo>
        </View>
        {chiusure && <Testo variante="sottotitolo" numberOfLines={1} maxFontSizeMultiplier={1.15}>{prossima ? prossima.map(etichettaFreccetta).join(' ') : 'Prepara un doppio'}</Testo>}
        {!stretta && <View style={s.dati}>
          {dati.map(([nome, valore]) => (
            <View key={nome}>
              <Testo variante="nota" colore="testoTenue" maxFontSizeMultiplier={1.15}>{nome}</Testo>
              <Testo variante="sottotitolo" maxFontSizeMultiplier={1.15}>{valore}</Testo>
            </View>
          ))}
          <View>
            <Testo variante="nota" colore="testoTenue" maxFontSizeMultiplier={1.15}>{chiusure ? 'Chiusura' : al.gioco === 'punti' ? 'Turno' : 'Obiettivo'}</Testo>
            <Testo variante="sottotitolo" maxFontSizeMultiplier={1.15}>{conteggio}</Testo>
          </View>
        </View>}
        {stretta && <Testo variante="nota" colore="testoTenue" numberOfLines={1} maxFontSizeMultiplier={1.15}>{conteggio}{dati.map(([n, v]) => ` · ${n} ${v}`).join('')}</Testo>}
      </View>
      {lato > 60 && <Bersaglio dimensione={lato} evidenzia={chiusure ? prossima?.slice(0, 1) ?? [] : zone} coloreEvidenza={colori.secondarioVivo} />}
      {conPallini && <View style={s.pallini} accessibilityLabel={`Chiuse ${a.prese} su ${a.tentativi.length}`}>
        {Array.from({ length: TENTATIVI }, (_, i) => <View key={i} style={[s.pallino, a.tentativi[i] && { backgroundColor: a.tentativi[i].chiuso ? colori.verde : colori.rosso }]} />)}
      </View>}
    </View>
  );
}

const s = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  vuoto: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center' },
  colonna: { flex: 1, width: '100%', maxWidth: misure.colonna, alignSelf: 'center', paddingHorizontal: spazi.m, paddingBottom: spazi.s, gap: spazi.s },
  giocatori: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  giocatore: { flexGrow: 1, flexBasis: '30%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, borderRadius: raggio.icona, paddingHorizontal: spazi.sm, paddingVertical: spazi.xs },
  stringi: { flexShrink: 1 },
  scheda: { flex: 1, minHeight: 96, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s, borderRadius: raggio.card, backgroundColor: colori.superficie, paddingHorizontal: spazi.m, overflow: 'hidden' },
  inColonna: { flexDirection: 'column', justifyContent: 'center' },
  obiettivo: { flex: 1 },
  sopra: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spazi.m },
  dati: { flexDirection: 'row', gap: spazi.m, marginTop: spazi.s },
  pallini: { position: 'absolute', left: spazi.m, right: spazi.m, bottom: spazi.s, flexDirection: 'row', gap: spazi.xs },
  pallino: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colori.superficieAlta },
  tiri: { flexDirection: 'row', gap: spazi.s },
  tiro: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.icona, backgroundColor: colori.superficie },
  centro: { textAlign: 'center' },
});
