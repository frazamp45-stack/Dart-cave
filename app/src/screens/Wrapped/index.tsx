import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import type { Giocatore, Partita } from '@dartcave/core';
import { anniGiocati, wrapped, type Wrapped } from '@dartcave/stats';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { partiteEsempio } from './esempio';
import { colori, coloriGiocatori, caratteri, raggio, spazi, testoSu } from '@/ui/tema';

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
  id: string;
  nome: string;
  colore?: string;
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
    return [...visti.entries()]
      .map(([id, nome]) => ({ id, nome: profili[id]?.nome ?? nome, colore: profili[id]?.colore, anni: anniGiocati(partite, id) }))
      .filter((g) => g.anni.length > 0)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [partite, profili]);

  const dati = useMemo(() => (scelta && partite ? wrapped(partite, scelta.id, scelta.anno) : undefined), [scelta, partite]);

  if (!partite) {
    return (
      <View style={stili.centro}>
        <ActivityIndicator color={colori.primario} />
      </View>
    );
  }

  if (dati) {
    const colore = giocatori.find((g) => g.id === dati.giocatoreId)?.colore ?? colori.primario;
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <Storie dati={dati} colore={colore} onChiudi={() => setScelta(null)} />
      </>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={stili.schermo}>
      <Stack.Screen options={{ title: 'WRAPPED' }} />
      <ScrollView contentContainerStyle={stili.elenco}>
        <Text style={stili.titolo}>IL TUO ANNO NELLA DART CAVE</Text>
        {esempio && <Text style={stili.vuoto}>Esempio con partite inventate: Francesco, Alessio e Michele.</Text>}
        {giocatori.length === 0 && <Text style={stili.vuoto}>Ancora nessuna partita finita: gioca qualche partita e torna qui.</Text>}
        {giocatori.map((g, i) => {
          const c = g.colore ?? coloriGiocatori[i % coloriGiocatori.length];
          return (
            <View key={g.id} style={stili.riga}>
              <Text style={[stili.rigaNome, { color: c }]} numberOfLines={1}>
                {g.nome.toUpperCase()}
              </Text>
              <View style={stili.anni}>
                {g.anni.map((anno) => (
                  <Pressable
                    key={anno}
                    accessibilityRole="button"
                    aria-label={`WRAPPED-${g.nome}-${anno}`}
                    onPress={() => setScelta({ id: g.id, anno })}
                    style={({ pressed }) => [stili.anno, { backgroundColor: c, opacity: pressed ? 0.8 : 1 }]}
                  >
                    <Text style={[stili.annoTesto, { color: testoSu(c) }]}>{anno}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}
        <Pressable onPress={() => { setEsempio(!esempio); setScelta(null); }} style={stili.esempio} accessibilityRole="button" aria-label="ESEMPIO">
          <Text style={stili.esempioTesto}>{esempio ? 'TORNA ALLE TUE PARTITE' : 'GUARDA UN ESEMPIO'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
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

function pagine(w: Wrapped, colore: string): Pagina[] {
  const s = w.statistiche;
  const p: Pagina[] = [];
  p.push({ sfondo: colore, sopra: `IL ${w.anno} DI`, grande: w.nome.toUpperCase(), sotto: ['nella Dart Cave', 'Pronto a rivederlo?'] });

  p.push({
    sfondo: '#2EC4B6',
    sopra: 'HAI GIOCATO',
    grande: '',
    conta: { valore: s.partiteGiocate, dopo: s.partiteGiocate === 1 ? ' PARTITA' : ' PARTITE' },
    sotto: [
      `Ne hai vinte ${s.partiteVinte} (${percento(s.percentualeVittorie)})`,
      w.serieVittorie > 1 ? `Il filotto migliore: ${w.serieVittorie} vittorie di fila` : `${s.legVinti} leg vinti su ${s.legGiocati}`,
    ],
  });

  p.push({
    sfondo: '#9B7BFF',
    sopra: 'HAI LANCIATO',
    grande: '',
    conta: { valore: s.freccetteTotali, dopo: ' FRECCETTE' },
    sotto: [`Messe in fila farebbero ${numero(w.metriInFila)} metri`, `In volo hanno percorso ${numero(w.metriInVolo / 1000, 1)} km`],
  });

  const diff = w.annoPrima ? s.media - w.annoPrima.media : undefined;
  p.push({
    sfondo: '#FF6B3D',
    sopra: 'LA TUA MEDIA',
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
          sfondo: '#FFB020',
          sopra: 'ONE HUNDRED AND EIGHTY!',
          grande: '',
          conta: { valore: s.centottanta, dopo: s.centottanta === 1 ? ' VOLTA 180' : ' VOLTE 180' },
          sotto: [
            w.primo180 ? `Il primo il ${giorno(w.primo180.data)}${w.primo180.avversario ? ` contro ${w.primo180.avversario}` : ''}` : '',
            `E ${volte(s.piu140)} 140 o più`,
          ].filter(Boolean),
        }
      : {
          sfondo: '#FFB020',
          sopra: 'I 180 DELL\'ANNO',
          grande: 'ZERO',
          sotto: [s.piu140 > 0 ? `Però ${volte(s.piu140)} 140 o più` : 'E nemmeno un 140: c\'è da allenarsi', `Il ${w.anno + 1} è il tuo anno`],
        },
  );

  p.push({
    sfondo: '#3DDC84',
    sopra: 'LA TUA CHIUSURA MIGLIORE',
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
      sfondo: '#F472B6',
      sopra: 'IL TUO RIVALE',
      grande: r.nome.toUpperCase(),
      sotto: [
        `${r.partite} ${r.partite === 1 ? 'sfida' : 'sfide'}: ${r.vinte} ${r.vinte === 1 ? 'vinta' : 'vinte'}, ${r.perse} ${r.perse === 1 ? 'persa' : 'perse'}`,
        w.bestiaNera && w.bestiaNera.id !== r.id ? `La tua bestia nera: ${w.bestiaNera.nome}` : w.bestiaNera ? 'Ed è anche la tua bestia nera' : r.perse === 0 ? 'E non ti ha mai messo sotto' : r.perse > r.vinte ? 'Per ora è in vantaggio' : r.perse === r.vinte ? 'Per ora siete pari' : 'Per ora sei in vantaggio',
      ],
    });
  }

  if (w.giornoPiuLungo && w.giornoPiuLungo.partite > 1) {
    p.push({
      sfondo: '#2EC4B6',
      sopra: 'LA SERATA PIÙ LUNGA',
      grande: giorno(w.giornoPiuLungo.data).toUpperCase(),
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
      {pagina ? <PaginaVista key={i} pagina={pagina} testo={testo} /> : <Riepilogo dati={dati} colore={colore} />}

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
          <Text style={[stili.chiudiTesto, { color: testo }]}>✕</Text>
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
  const dimensione = Math.min(104, Math.floor(340 / (parolaPiuLunga * 0.5)));
  return (
    <View style={stili.pagina} pointerEvents="none">
      <Animated.Text style={[stili.sopra, { color: testo, opacity: entra }]}>{pagina.sopra}</Animated.Text>
      <Animated.Text
        style={[
          stili.grande,
          { color: testo, fontSize: dimensione, lineHeight: Math.round(dimensione * 1.06) },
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
      <Text style={[stili.sopra, { color: colori.testoTenue }]}>DART CAVE WRAPPED {dati.anno}</Text>
      <Text style={[stili.grande, { color: colore, fontSize: 72, lineHeight: 78 }]} numberOfLines={1} adjustsFontSizeToFit>
        {dati.nome.toUpperCase()}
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
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  elenco: { padding: spazi.l, gap: spazi.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  titolo: { fontFamily: caratteri.titolo, fontSize: 40, color: colori.primario, marginBottom: spazi.s },
  esempio: { alignSelf: 'center', borderWidth: 1, borderColor: colori.linea, borderRadius: raggio.bottone, paddingHorizontal: spazi.l, paddingVertical: spazi.sm, marginTop: spazi.m },
  esempioTesto: { fontFamily: caratteri.medio, fontSize: 18, color: colori.testoTenue, letterSpacing: 1 },
  vuoto: { color: colori.testoTenue, fontSize: 16 },
  riga: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.s, borderWidth: 1, borderColor: colori.linea },
  rigaNome: { fontFamily: caratteri.titolo, fontSize: 32 },
  anni: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  anno: { borderRadius: raggio.bottone, paddingHorizontal: spazi.l, paddingVertical: spazi.s },
  annoTesto: { fontFamily: caratteri.numero, fontSize: 24 },
  pieno: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  pagina: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', padding: spazi.l, gap: spazi.m, maxWidth: 640, alignSelf: 'center', width: '100%' },
  sopra: { fontFamily: caratteri.medio, fontSize: 24, letterSpacing: 2 },
  grande: { fontFamily: caratteri.titolo },
  sotto: { fontFamily: caratteri.medio, fontSize: 24, lineHeight: 30 },
  tocchi: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  barra: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spazi.m, paddingTop: spazi.s },
  progressi: { flexDirection: 'row', gap: 4, marginTop: spazi.s },
  traccia: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  riempito: { height: 4, borderRadius: 2 },
  chiudi: { alignSelf: 'flex-end', padding: spazi.s, marginTop: spazi.xs },
  chiudiTesto: { fontSize: 26, fontWeight: '700' },
  griglia: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s, marginTop: spazi.m },
  cella: { width: '48%', flexGrow: 1, backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m },
  cellaValore: { fontFamily: caratteri.titolo, fontSize: 40 },
  cellaEtichetta: { color: colori.testoTenue, fontSize: 15, fontWeight: '600' },
});
