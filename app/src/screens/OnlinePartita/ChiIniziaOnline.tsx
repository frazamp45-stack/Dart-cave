import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RAGGIO_MASSIMO, type Avvio, type PuntoBull } from '../../../../online/gioco';
import { Bottone } from '@/ui/Bottone';
import { CardAzione } from '@/ui/Card';
import { Maglia } from '@/ui/Maglia';
import { Testata } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, misure, raggio, spazi, suScuro } from '@/ui/tema';
import { Bersaglio } from '../Gioco/Bersaglio';
import { Bull, Moneta, MonetaIcona, Risultato, type GiocatoreChiInizia } from '../Gioco/ChiInizia';

/** Mezzo lato del disegno del bersaglio, nelle sue unità. */
const MEZZO = 112;
const SEGNO = 22;
/** Quanto si guardano le due freccette, e poi il nome, prima di andare avanti da soli. */
const PAUSA_MS = 3000;

interface Props {
  avvio: Avvio;
  giocatori: [GiocatoreChiInizia, GiocatoreChiInizia];
  utente: string;
  /** Manda la scelta o il tiro. false se non è arrivato. */
  manda: (dati: { modo: 'bull' | 'sorte' } | { tiro: PuntoBull; giro: number }) => Promise<boolean>;
  onFine: () => void;
  onEsci: () => void;
}

/**
 * Chi inizia una sfida online: il primo che sceglie decide come. Al bull ognuno
 * tira a casa sua e segna dove è caduta; la moneta la lancia il server, così i
 * due telefoni vedono lo stesso risultato.
 */
export function ChiIniziaOnline({ avvio, giocatori, utente, manda, onFine, onEsci }: Props) {
  const [visto, mostrato] = useState(false);
  const [attesa, attendi] = useState(false);
  const [errore, segnala] = useState(false);
  const altro = giocatori.find((g) => g.id !== utente)!;
  const primo = giocatori.find((g) => g.id === avvio.inizia);

  async function invia(dati: Parameters<Props['manda']>[0]) {
    attendi(true);
    segnala(false);
    segnala(!(await manda(dati)));
    attendi(false);
  }

  const fine = useRef(onFine);
  useEffect(() => { fine.current = onFine; });
  useEffect(() => {
    if (!primo || (!visto && avvio.modo === 'sorte')) return;
    const t = setTimeout(() => (visto ? fine.current() : mostrato(true)), PAUSA_MS);
    return () => clearTimeout(t);
  }, [primo, visto, avvio.modo]);

  if (primo && visto) return (
    <Risultato giocatore={primo} spiegazione={avvio.modo === 'bull' ? 'Il più vicino al bull' : 'Ha deciso la fortuna'} onAvanti={onFine} />
  );

  const mio = avvio.tiri[utente];
  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Testata titolo="Chi tira per primo?" onIndietro={onEsci} etichettaIndietro="Esci" />
      <View style={stili.colonna}>
        {avvio.modo === 'sorte' ? (
          <Moneta giocatori={giocatori} deciso={avvio.inizia} onFine={() => mostrato(true)} />
        ) : avvio.modo === 'bull' ? (
          <TiroAlBull key={avvio.giro} avvio={avvio} giocatori={giocatori} utente={utente} altro={altro} attesa={attesa}
            onTiro={(tiro) => void invia({ tiro, giro: avvio.giro })} />
        ) : (
          <View style={stili.voci}>
            <Testo colore="testoTenue" style={stili.centro}>Sceglie chi tocca per primo, tu o {altro.nome}.</Testo>
            <CardAzione titolo="Tiro al bull" descrizione="Una freccetta a testa: chi va più vicino inizia." figura={<Bull dimensione={44} />}
              disabled={attesa} onPress={() => void invia({ modo: 'bull' })} />
            <CardAzione titolo="Sorteggio" descrizione="Lancio della moneta, uguale sui due telefoni."
              figura={<MonetaIcona giocatori={giocatori} />} disabled={attesa} onPress={() => void invia({ modo: 'sorte' })} />
          </View>
        )}
        {errore && !mio && !primo && <Testo accessibilityRole="alert" colore="pericolo" style={stili.centro}>Non inviato. Controlla la rete e riprova.</Testo>}
        {avvio.modo === 'bull' && !primo && (
          <Bottone testo="Passa al sorteggio" variante="neutro" disabled={attesa} onPress={() => void invia({ modo: 'sorte' })} />
        )}
      </View>
    </SafeAreaView>
  );
}

type TiroProps = Pick<Props, 'avvio' | 'giocatori' | 'utente'> & { altro: GiocatoreChiInizia; attesa: boolean; onTiro: (p: PuntoBull) => void };

/** Il centro del bersaglio ingrandito: si tocca dove è caduta la freccetta e si conferma. */
function TiroAlBull({ avvio, giocatori, utente, altro, attesa, onTiro }: TiroProps) {
  const [spazio, misura] = useState({ width: 0, height: 0 });
  const [scelto, scegli] = useState<PuntoBull>();
  const lato = Math.floor(Math.min(spazio.width, spazio.height));
  const scala = lato / 2 / RAGGIO_MASSIMO;
  const mio = avvio.tiri[utente] ?? scelto;
  const inviato = !!avvio.tiri[utente];
  const tocca = ({ nativeEvent: { locationX, locationY } }: GestureResponderEvent) => {
    if (!inviato && !attesa) scegli({ x: locationX / scala - RAGGIO_MASSIMO, y: locationY / scala - RAGGIO_MASSIMO });
  };
  const testo = avvio.inizia ? 'Ecco i due tiri'
    : inviato ? `Aspettiamo il tiro di ${altro.nome}`
      : avvio.giro > 0 && !scelto ? 'Pari! Si tira di nuovo' : 'Tira al bull, poi tocca dove è caduta';
  // Il tiro dell'altro si vede solo quando ci sono tutti e due.
  const segni = giocatori.flatMap((g) => {
    const p = g.id === utente ? mio : avvio.inizia ? avvio.tiri[g.id] : undefined;
    return p ? [{ g, p }] : [];
  });
  const largo = lato * (MEZZO / RAGGIO_MASSIMO);
  return (
    <>
      <View>
        <Testo variante="sottotitolo" style={stili.centro}>{testo}</Testo>
        <Testo colore="testoTenue" style={stili.centro}>
          {avvio.inizia ? ' ' : avvio.tiri[altro.id] ? `${altro.nome} ha già tirato` : inviato ? ' ' : 'Se è caduta fuori dal disegno, tocca il bordo'}
        </Testo>
      </View>
      <View style={stili.spazio} onLayout={(e) => misura(e.nativeEvent.layout)}>
        {lato > 0 && (
          <View accessible accessibilityLabel="Centro del bersaglio" style={[stili.finestra, { width: lato, height: lato }]}
            onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
            onResponderGrant={tocca} onResponderMove={tocca}>
            <View pointerEvents="none" style={{ position: 'absolute', left: (lato - largo) / 2, top: (lato - largo) / 2 }}>
              <Bersaglio dimensione={largo} coloreEvidenza={colori.testo} />
            </View>
            {segni.map(({ g, p }) => (
              <View key={g.id} pointerEvents="none" style={[stili.segno, {
                backgroundColor: suScuro(g.colore),
                left: limita((p.x + RAGGIO_MASSIMO) * scala, lato), top: limita((p.y + RAGGIO_MASSIMO) * scala, lato),
              }]} />
            ))}
          </View>
        )}
      </View>
      {avvio.inizia ? (
        <View style={stili.legenda}>
          {giocatori.map((g) => (
            <View key={g.id} style={stili.voce}>
              <Maglia colore={g.colore} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} lato={36} />
              <Testo variante="bottone" style={{ color: suScuro(g.colore) }}>● {g.nome}</Testo>
            </View>
          ))}
        </View>
      ) : !inviato && <Bottone testo="È caduta qui" disabled={!scelto || attesa} onPress={() => scelto && onTiro(scelto)} />}
    </>
  );
}

/** Il segno resta sempre dentro il disegno. */
const limita = (v: number, lato: number) => Math.max(0, Math.min(lato - SEGNO, v - SEGNO / 2));

const stili = StyleSheet.create({
  schermo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: misure.colonna, alignSelf: 'center', paddingHorizontal: spazi.m, paddingTop: spazi.s, paddingBottom: spazi.m, gap: spazi.m },
  voci: { flex: 1, gap: spazi.s },
  centro: { textAlign: 'center' },
  spazio: { flex: 1, alignItems: 'center' },
  finestra: { borderRadius: raggio.card, overflow: 'hidden', backgroundColor: colori.superficie },
  segno: { position: 'absolute', width: SEGNO, height: SEGNO, borderRadius: SEGNO / 2, borderWidth: 3, borderColor: '#FFFFFF' },
  voce: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  legenda: { flexDirection: 'row', justifyContent: 'center', gap: spazi.l },
});
