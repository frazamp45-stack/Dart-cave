import { useEffect, useMemo, useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Giocatore, Partita } from '@dartcave/core';
import { anniGiocati, wrapped, type Wrapped } from '@dartcave/stats';
import { nomeInPartita } from '@/profilo';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { partiteEsempio } from './esempio';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Pallino } from '@/ui/SceltaGiocatore';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { assegnaColori } from '../Gioco/colori';
import { colori, coloriGiocatori, raggio, spazi, suScuro, testoSu, tipografia } from '@/ui/tema';

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** Quanto resta ogni pagina prima di passare alla successiva. */
const DURATA_PAGINA_MS = 6500;

const numero = (n: number, decimali = 0) => n.toLocaleString('it-IT', { minimumFractionDigits: decimali, maximumFractionDigits: decimali });
const percento = (x?: number) => (x === undefined ? '–' : `${numero(x * 100, 1)}%`);
const volte = (n: number) => `${n} ${n === 1 ? 'volta' : 'volte'}`;
function giorno(data: string) {
  const [, m, g] = data.split('-').map(Number);
  return `${g} ${MESI[m - 1]}`;
}

interface Scelta {
  mio: boolean;
  id: string;
  nome: string;
  colore: string;
  anni: number[];
}

/**
 * Il Wrapped dell'anno: si sceglie giocatore e anno, poi scorrono le pagine
 * come le storie (tocco a destra avanti, a sinistra indietro).
 */
export default function WrappedSchermata() {
  const [salvate, setPartite] = useState<Partita[] | null>(null);
  const [esempio, setEsempio] = useState(false);
  const partite = useMemo(() => (esempio ? partiteEsempio(new Date().getFullYear()) : salvate), [esempio, salvate]);
  const [profili, setProfili] = useState<Record<string, Giocatore>>({});
  const [scelta, setScelta] = useState<{ id: string; anno: number } | null>(null);

  useEffect(() => {
    elencoPartite().then(setPartite).catch(() => setPartite([]));
    elencoGiocatori()
      .then((l) => setProfili(Object.fromEntries(l.map((g) => [g.id, g]))))
      .catch(() => {});
  }, []);

  const giocatori: Scelta[] = useMemo(() => {
    if (!partite) return [];
    const visti = new Map<string, string>();
    for (const p of [...partite].sort((a, b) => a.creataIl.localeCompare(b.creataIl))) {
      if (p.stato !== 'finita') continue;
      for (const g of p.giocatori) visti.set(g.id, g.nome);
    }
    const scelte = [...visti.entries()]
      .map(([id, nome]) => ({ id, nome: profili[id] ? nomeInPartita(profili[id]) : nome, mio: !!profili[id]?.mio, colore: profili[id]?.colore, anni: anniGiocati(partite, id) }))
      .filter((g) => g.anni.length > 0)
      .sort((a, b) => Number(b.mio) - Number(a.mio) || a.nome.localeCompare(b.nome));
    // Chi non ha un profilo con il colore ne prende uno libero, lo stesso nell'elenco e nel suo Wrapped.
    const tinte = assegnaColori(scelte.map((g) => g.colore), coloriGiocatori, scelte.findIndex((g) => g.mio));
    return scelte.map((g, i) => ({ ...g, colore: tinte[i] }));
  }, [partite, profili]);

  const dati = useMemo(() => (scelta && partite ? wrapped(partite, scelta.id, scelta.anno) : undefined), [scelta, partite]);

  if (!partite) {
    return (
      <View style={stili.centro}>
        <ActivityIndicator color={colori.primarioVivo} />
      </View>
    );
  }

  if (dati) {
    const colore = giocatori.find((g) => g.id === dati.giocatoreId)?.colore ?? coloriGiocatori[0];
    return (
      <>
        <Intestazione titolo="Wrapped" mostra={false} />
        <Storie dati={dati} colore={colore} onChiudi={() => setScelta(null)} />
      </>
    );
  }

  return (
    <Schermata azioni={
      <Bottone testo={esempio ? 'Torna alle tue partite' : 'Guarda un esempio'} variante="neutro" accessibilityLabel="ESEMPIO"
        onPress={() => { setEsempio(!esempio); setScelta(null); }} />
    }>
      <Testo colore="testoTenue">
        {esempio ? 'Esempio con partite inventate: Francesco, Alessio e Michele.'
          : giocatori.length ? 'Il tuo anno nella Dart Cave. Scegli l’anno da rivedere.'
            : 'Ancora nessuna partita finita: gioca qualche partita e torna qui.'}
      </Testo>
      {giocatori.map((g) => {
        return (
          <Card key={g.id}>
            <View style={stili.riga}>
              <Pallino colore={g.colore} />
              <Testo variante="sottotitolo" numberOfLines={1}>{g.nome}</Testo>
            </View>
            <View style={stili.anni}>
              {g.anni.map((anno) => (
                <Bottone key={anno} testo={String(anno)} icona="play" variante="neutro" accessibilityLabel={`WRAPPED-${g.nome}-${anno}`} onPress={() => setScelta({ id: g.id, anno })} />
              ))}
            </View>
          </Card>
        );
      })}
    </Schermata>
  );
}

// ---------------------------------------------------------------------------
// Pagine
// ---------------------------------------------------------------------------

interface Pagina {
  sfondo: string;
  sopra: string;
  grande: string;
  /** Se c'è, il numero grande sale contando fino a questo valore. */
  conta?: { valore: number; decimali?: number; dopo?: string };
  sotto: string[];
}

/** Una tinta per pagina, dalla tavolozza dei giocatori. */
const TINTE = { turchese: '#0B8A94', viola: '#7A35E8', arancio: '#E0480B', oro: '#F2B705', verde: '#0E8A45', fucsia: '#D6248A' };

function pagine(w: Wrapped, colore: string): Pagina[] {
  const s = w.statistiche;
  const p: Pagina[] = [];
  p.push({ sfondo: colore, sopra: `Il ${w.anno} di`, grande: w.nome, sotto: ['nella Dart Cave', 'Pronto a rivederlo?'] });

  p.push({
    sfondo: TINTE.turchese,
    sopra: 'Hai giocato',
    grande: '',
    conta: { valore: s.partiteGiocate, dopo: s.partiteGiocate === 1 ? ' partita' : ' partite' },
    sotto: [
      `Ne hai vinte ${s.partiteVinte} (${percento(s.percentualeVittorie)})`,
      w.serieVittorie > 1 ? `Il filotto migliore: ${w.serieVittorie} vittorie di fila` : `${s.legVinti} leg vinti su ${s.legGiocati}`,
    ],
  });

  p.push({
    sfondo: TINTE.viola,
    sopra: 'Hai lanciato',
    grande: '',
    conta: { valore: s.freccetteTotali, dopo: ' freccette' },
    sotto: [`Messe in fila farebbero ${numero(w.metriInFila)} metri`, `In volo hanno percorso ${numero(w.metriInVolo / 1000, 1)} km`, `E tu ne hai camminati ${numero(w.metriAPiedi / 1000, 1)} per riprenderle`],
  });

  const diff = w.annoPrima ? s.media - w.annoPrima.media : undefined;
  p.push({
    sfondo: TINTE.arancio,
    sopra: 'La tua media',
    grande: '',
    conta: { valore: s.media, decimali: 1 },
    sotto: [
      diff === undefined ? `Prime 9 freccette: ${numero(s.mediaPrime9, 1)}` : `${diff >= 0 ? '+' : ''}${numero(diff, 1)} rispetto al ${w.anno - 1}`,
      w.meseMigliore ? `Il tuo mese d'oro: ${MESI[w.meseMigliore.mese]} (${numero(w.meseMigliore.media, 1)})` : '',
    ].filter(Boolean),
  });

  p.push(
    s.centottanta > 0
      ? {
          sfondo: TINTE.oro,
          sopra: 'One hundred and eighty!',
          grande: '',
          conta: { valore: s.centottanta, dopo: s.centottanta === 1 ? ' volta 180' : ' volte 180' },
          sotto: [
            w.primo180 ? `Il primo il ${giorno(w.primo180.data)}${w.primo180.avversario ? ` contro ${w.primo180.avversario}` : ''}` : '',
            `E ${volte(s.piu140)} 140 o più`,
          ].filter(Boolean),
        }
      : {
          sfondo: TINTE.oro,
          sopra: 'I 180 dell’anno',
          grande: 'Zero',
          sotto: [s.piu140 > 0 ? `Però ${volte(s.piu140)} 140 o più` : 'E nemmeno un 140: c\'è da allenarsi', `Il ${w.anno + 1} è il tuo anno`],
        },
  );

  p.push({
    sfondo: TINTE.verde,
    sopra: 'La tua chiusura migliore',
    grande: '–',
    conta: s.chiusuraMigliore ? { valore: s.chiusuraMigliore } : undefined,
    sotto: [
      `Chiusura: ${percento(s.percentualeChiusura)} delle freccette al doppio`,
      w.doppioPreferito ? `Il tuo doppio: ${w.doppioPreferito.doppio} (${w.doppioPreferito.volte} ${w.doppioPreferito.volte === 1 ? 'volta' : 'volte'})` : '',
      w.bigFish > 0 ? `🐟 Big Fish pescati: ${w.bigFish}` : '',
    ].filter(Boolean),
  });

  if (w.rivale) {
    const r = w.rivale;
    p.push({
      sfondo: TINTE.fucsia,
      sopra: 'Il tuo rivale',
      grande: r.nome,
      sotto: [
        `${r.partite} ${r.partite === 1 ? 'sfida' : 'sfide'}: ${r.vinte} ${r.vinte === 1 ? 'vinta' : 'vinte'}, ${r.perse} ${r.perse === 1 ? 'persa' : 'perse'}`,
        w.bestiaNera && w.bestiaNera.id !== r.id ? `La tua bestia nera: ${w.bestiaNera.nome}` : w.bestiaNera ? 'Ed è anche la tua bestia nera' : r.perse === 0 ? 'E non ti ha mai messo sotto' : r.perse > r.vinte ? 'Per ora è in vantaggio' : r.perse === r.vinte ? 'Per ora siete pari' : 'Per ora sei in vantaggio',
      ],
    });
  }

  if (w.giornoPiuLungo && w.giornoPiuLungo.partite > 1) {
    p.push({
      sfondo: TINTE.turchese,
      sopra: 'La serata più lunga',
      grande: giorno(w.giornoPiuLungo.data),
      sotto: [
        `${w.giornoPiuLungo.partite} partite in un giorno`,
        w.meseConPiuPartite ? `Il mese più giocato: ${MESI[w.meseConPiuPartite.mese]} (${w.meseConPiuPartite.partite} partite)` : '',
      ].filter(Boolean),
    });
  }
  return p;
}

function Storie({ dati, colore, onChiudi }: { dati: Wrapped; colore: string; onChiudi: () => void }) {
  const lista = useMemo(() => pagine(dati, colore), [dati, colore]);
  const totale = lista.length + 1; // + riepilogo
  const [i, setI] = useState(0);
  const avanzamento = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    avanzamento.setValue(0);
    if (i >= totale - 1) return; // il riepilogo resta finché non chiudi
    const a = Animated.timing(avanzamento, { toValue: 1, duration: DURATA_PAGINA_MS, easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => finished && setI((x) => Math.min(x + 1, totale - 1)));
    return () => a.stop();
  }, [i]);

  const pagina = lista[i];
  const sfondo = pagina?.sfondo ?? colori.sfondo;
  const testo = pagina ? testoSu(sfondo) : colori.testo;

  return (
    <View style={[stili.pieno, { backgroundColor: sfondo }]}>
      {pagina ? <PaginaVista key={i} pagina={pagina} testo={testo} /> : <Riepilogo dati={dati} colore={suScuro(colore)} />}

      {/* Metà sinistra indietro, il resto avanti. */}
      <View style={stili.tocchi}>
        <Pressable style={{ flex: 1 }} onPress={() => setI((x) => Math.max(0, x - 1))} aria-label="INDIETRO" />
        <Pressable style={{ flex: 2 }} onPress={() => setI((x) => Math.min(totale - 1, x + 1))} aria-label="AVANTI" />
      </View>

      <SafeAreaView edges={['top']} style={stili.barra} pointerEvents="box-none">
        <View style={stili.progressi} pointerEvents="none">
          {Array.from({ length: totale }, (_, k) => (
            <View key={k} style={[stili.traccia, { backgroundColor: testo === '#FFFFFF' ? '#FFFFFF55' : '#00000033' }]}>
              <Animated.View
                style={[
                  stili.riempito,
                  { backgroundColor: testo },
                  k < i ? { width: '100%' } : k === i ? { width: avanzamento.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) } : { width: 0 },
                ]}
              />
            </View>
          ))}
        </View>
        <Pressable onPress={onChiudi} style={stili.chiudi} accessibilityRole="button" aria-label="CHIUDI">
          <Feather name="x" size={28} color={testo} />
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

function PaginaVista({ pagina, testo }: { pagina: Pagina; testo: string }) {
  const entra = useRef(new Animated.Value(0)).current;
  const conta = useRef(new Animated.Value(0)).current;
  const [valore, setValore] = useState(0);

  useEffect(() => {
    Animated.timing(entra, { toValue: 1, duration: 600, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    if (pagina.conta) {
      const id = conta.addListener(({ value }) => setValore(value));
      Animated.timing(conta, { toValue: pagina.conta.valore, duration: 1400, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      return () => conta.removeListener(id);
    }
  }, []);

  const grande = pagina.conta ? numero(valore, pagina.conta.decimali ?? 0) + (pagina.conta.dopo ?? '') : pagina.grande;
  // Il carattere si adatta alla parola più lunga, così non va a capo a metà.
  const parolaPiuLunga = Math.max(...grande.split(' ').map((x) => x.length));
  const dimensione = Math.min(78, Math.floor(340 / (parolaPiuLunga * 0.5)));
  return (
    <View style={stili.pagina} pointerEvents="none">
      <Animated.Text style={[stili.sopra, { color: testo, opacity: entra }]}>{pagina.sopra}</Animated.Text>
      <Animated.Text
        style={[
          stili.grande,
          { color: testo, fontSize: dimensione, lineHeight: Math.round(dimensione * 1.2) },
          { opacity: entra, transform: [{ scale: entra.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] },
        ]}
      >
        {grande}
      </Animated.Text>
      {pagina.sotto.map((r, k) => (
        <Animated.Text
          key={k}
          style={[stili.sotto, { color: testo, opacity: entra, transform: [{ translateY: entra.interpolate({ inputRange: [0, 1], outputRange: [30 + k * 15, 0] }) }] }]}
        >
          {r}
        </Animated.Text>
      ))}
    </View>
  );
}

function Riepilogo({ dati, colore }: { dati: Wrapped; colore: string }) {
  const s = dati.statistiche;
  const voci: [string, string][] = [
    ['Partite', String(s.partiteGiocate)],
    ['Vinte', percento(s.percentualeVittorie)],
    ['Media', numero(s.media, 1)],
    ['180', String(s.centottanta)],
    ['Chiusura migliore', s.chiusuraMigliore ? String(s.chiusuraMigliore) : '–'],
    ['% chiusura', percento(s.percentualeChiusura)],
    ['Freccette', numero(s.freccetteTotali)],
    ['Leg migliore', s.legMigliore ? `${s.legMigliore} fr.` : '–'],
  ];
  return (
    <View style={[stili.pagina, { backgroundColor: colori.sfondo }]} pointerEvents="none">
      <Text style={[stili.sopra, { color: colori.testoTenue }]}>Dart Cave Wrapped {dati.anno}</Text>
      <Text style={[stili.grande, { color: colore, fontSize: 54, lineHeight: 64 }]} numberOfLines={1} adjustsFontSizeToFit>
        {dati.nome}
      </Text>
      <View style={stili.griglia}>
        {voci.map(([etichetta, v]) => (
          <View key={etichetta} style={stili.cella}>
            <Text style={[stili.cellaValore, { color: colore }]}>{v}</Text>
            <Text style={stili.cellaEtichetta}>{etichetta}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  anni: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  pieno: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  pagina: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', padding: spazi.m, gap: spazi.m, maxWidth: 640, alignSelf: 'center', width: '100%' },
  sopra: { ...tipografia.titolo },
  grande: { ...tipografia.punteggio },
  sotto: { ...tipografia.sottotitolo },
  tocchi: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  barra: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spazi.m, paddingTop: spazi.s },
  progressi: { flexDirection: 'row', gap: 4, marginTop: spazi.s },
  traccia: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  riempito: { height: 4, borderRadius: 2 },
  chiudi: { alignSelf: 'flex-end', padding: spazi.sm },
  griglia: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s, marginTop: spazi.m },
  cella: { width: '48%', flexGrow: 1, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  cellaValore: { ...tipografia.titolo },
  cellaEtichetta: { ...tipografia.nota, color: colori.testoTenue },
});
