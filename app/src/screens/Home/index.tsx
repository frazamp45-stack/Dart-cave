import Feather from '@expo/vector-icons/Feather';
import { Link, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { elencoPartite } from '@/storage';
import { ultimaPartitaAperta } from '@/storage/ripresa';
import { VERSIONE } from '@/versione';
import { AggiornamentoPronto } from '@/ui/AggiornamentoPronto';
import { CancellaPartita } from '@/ui/CancellaPartita';
import { Bottone } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, misure, spazi } from '@/ui/tema';
import { Bersaglio } from './Bersaglio';
import { riepilogo } from './riepilogo';

type Dati = ReturnType<typeof riepilogo>;

export default function HomeSchermata() {
  const { fontScale } = useWindowDimensions();
  const [dati, setDati] = useState<Dati | 'errore'>();
  const richiesta = useRef(0);
  const carica = useCallback(async () => {
    const id = ++richiesta.current;
    setDati(undefined);
    try {
      const risultato = riepilogo(await elencoPartite(), await ultimaPartitaAperta());
      if (id === richiesta.current) setDati(risultato);
    } catch {
      if (id === richiesta.current) setDati('errore');
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void carica();
    // Ignora le letture terminate dopo il cambio di schermata.
    return () => { richiesta.current++; };
  }, [carica]));

  return (
    <SafeAreaView style={stili.pagina} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <Schermata>
        <View style={stili.marchio}>
          <View style={stili.nome}>
            <Testo variante="titolo" accessibilityLabel="Dart Cave" style={stili.titolo}>
              DART{'\n'}<Testo variante="sottotitolo" colore="primario" style={stili.titolo}>CAVE</Testo>
            </Testo>
            <Testo variante="etichetta" colore="testoTenue">X01 · Double out</Testo>
          </View>
          {fontScale <= 1.35 && <View style={stili.disegno}><Bersaglio /></View>}
        </View>

        <AggiornamentoPronto />

        {dati === undefined ? (
          <ActivityIndicator accessibilityLabel="Caricamento partite" color={colori.primario} />
        ) : dati === 'errore' ? (
          <Card>
            <Testo accessibilityRole="alert">Non riesco a leggere le partite salvate.</Testo>
            <Bottone testo="Riprova" icona="refresh-cw" onPress={carica} />
          </Card>
        ) : dati.aperte.length > 0 && <InCorso partite={dati.aperte} onCancellata={carica} />}

        <View style={[stili.azioni, fontScale > 1.15 && stili.colonna]}>
          <Link href="/nuova-partita" asChild>
            <CardAzione titolo="Nuova partita" descrizione="501, 301 o 170" icona="target" accento="primario" />
          </Link>
          <Link href="/statistiche" asChild>
            <CardAzione titolo="Statistiche" descrizione="Medie e vittorie" icona="bar-chart-2" accento="secondario" />
          </Link>
        </View>

        <Link href="/online" asChild>
          <CardAzione titolo="Sfida online" descrizione="Gioca a distanza con gli amici" icona="wifi" />
        </Link>
        <Link href="/suoni" asChild>
          <CardAzione titolo="Suoni" descrizione="Ingressi e prematch" icona="music" />
        </Link>
        <Link href="/anteprima-feste" asChild>
          <CardAzione titolo="Animazioni" descrizione="Prova le feste" icona="star" />
        </Link>
        <Link href="/wrapped" asChild>
          <CardAzione titolo="Wrapped" descrizione="Il tuo anno nella Dart Cave" icona="gift" />
        </Link>

        <Link href="/aggiornamenti" asChild>
          <CardAzione titolo="Aggiornamenti" descrizione={`Hai la versione ${VERSIONE}`} icona="download" />
        </Link>

        {dati && dati !== 'errore' && <UltimaPartita partita={dati.ultima} />}
      </Schermata>
      <Navigazione />
    </SafeAreaView>
  );
}

function InCorso({ partite, onCancellata }: { partite: Dati['aperte']; onCancellata: () => void }) {
  const [tutte, mostraTutte] = useState(false);
  return (
    <>
      {(tutte ? partite : partite.slice(0, 1)).map((p) => (
        <Card key={p.id} style={stili.inCorso}>
          <Testo variante="etichetta" colore="primario">Partita in corso</Testo>
          <Testo variante="nota" colore="testoTenue">{p.formato}{p.aSet ? ` · Set ${p.set}` : ''} · Leg {p.leg}</Testo>
          {p.giocatori.map((g) => (
            <View key={g.id} style={stili.riga}>
              <Testo style={stili.giocatore}>{g.nome}{g.attivo ? ' · al tiro' : ''}</Testo>
              <Testo variante="sottotitolo" colore={g.attivo ? 'primario' : 'testo'}>{g.punti}</Testo>
            </View>
          ))}
          <Link href={{ pathname: '/gioco', params: { id: p.id } }} asChild>
            <Bottone testo="Riprendi" icona="play" />
          </Link>
          <CancellaPartita id={p.id} onCancellata={onCancellata} />
        </Card>
      ))}
      {partite.length > 1 && (
        <Bottone variante="neutro" testo={tutte ? 'Mostra meno' : `Tutte le partite in corso (${partite.length})`}
          accessibilityState={{ expanded: tutte }} onPress={() => mostraTutte(!tutte)} />
      )}
    </>
  );
}

function UltimaPartita({ partita }: { partita: Dati['ultima'] }) {
  if (!partita) {
    return (
      <Link href="/giocatori" asChild>
        <CardAzione titolo="Giocatori" descrizione="Crea e gestisci i profili locali" icona="users" />
      </Link>
    );
  }
  const vincitore = partita.giocatori.find((g) => g.id === partita.vincitoreId);
  return (
    <View style={stili.ultima}>
      <Testo variante="etichetta" colore="testoTenue">Ultima partita</Testo>
      <Link href={{ pathname: '/fine-partita', params: { id: partita.id } }} asChild>
        <CardAzione titolo={partita.giocatori.map((g) => g.nome).join(' · ')} icona="award"
          descrizione={`${partita.impostazioni.punteggioIniziale} · ${vincitore ? 'Vince ' + vincitore.nome : 'Riepilogo'}`} />
      </Link>
    </View>
  );
}

const voci = [
  { href: '/', icona: 'home', testo: 'Home' },
  { href: '/giocatori', icona: 'users', testo: 'Giocatori' },
  { href: '/storico', icona: 'clock', testo: 'Storico' },
  { href: '/statistiche', icona: 'bar-chart-2', testo: 'Statistiche' },
] as const;

function Navigazione() {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={stili.barra}>
      {voci.map(({ href, icona, testo }) => {
        const attiva = href === '/';
        const colore = attiva ? colori.primario : colori.testoTenue;
        return (
          <Link key={href} href={href} accessibilityLabel={testo} accessibilityState={{ selected: attiva }}
            style={[stili.voce, { color: colore }]}>
            <Feather name={icona} size={22} color={colore} />
            {fontScale <= 1.15 && `\n${testo}`}
          </Link>
        );
      })}
    </View>
  );
}

const stili = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: colori.sfondo },
  marchio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spazi.s },
  nome: { gap: spazi.sm, flexShrink: 1 },
  titolo: { fontSize: 64, lineHeight: 62 },
  disegno: { width: '52%', maxWidth: 236, aspectRatio: 210 / 190 },
  azioni: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.sm },
  colonna: { flexDirection: 'column' },
  inCorso: { borderWidth: 1, borderColor: colori.primario },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  giocatore: { flex: 1 },
  ultima: { gap: spazi.sm, marginTop: spazi.s },
  barra: {
    flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: misure.colonna,
    borderTopWidth: 1, borderColor: colori.superficieAlta, paddingVertical: spazi.s,
  },
  voce: { flex: 1, minHeight: misure.tocco, fontSize: 12, lineHeight: 24, textAlign: 'center' },
});
