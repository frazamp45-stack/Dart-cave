import Feather from '@expo/vector-icons/Feather';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { ultimaSfida } from '@/online/finite';
import { useGruppo } from '@/online/useGruppo';
import { useSessione } from '@/online/useSessione';
import { ultimaPartitaAperta } from '@/storage/ripresa';
import { VERSIONE } from '@/versione';
import { AggiornamentoPronto } from '@/ui/AggiornamentoPronto';
import { CancellaPartita } from '@/ui/CancellaPartita';
import { Bottone, Fila } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Pallino } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, misure, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import { Ingresso, Logo, useIngresso } from './Ingresso';
import { piuRecente, riepilogo } from './riepilogo';
import { SceltaCartella, useCopie, VoceCopie } from './AvvisoCopie';
import { SfideOnline } from './SfideOnline';

type Dati = ReturnType<typeof riepilogo>;

export default function HomeSchermata() {
  const { fontScale } = useWindowDimensions();
  const [dati, setDati] = useState<Dati | 'errore'>();
  const allenati = () => router.push('/allenamento');
  const { da, entra } = useIngresso(allenati);
  // Resta anche con i caratteri molto grandi: è l'unica strada per l'allenamento.
  const largo = fontScale <= 1.35 ? 156 : 104;
  const copie = useCopie(dati && dati !== 'errore' ? dati.quante : undefined);
  const { dati: profili, aggiorna: rileggi } = useArchivio(elencoGiocatori);
  useGruppo(rileggi);
  const utente = useSessione()?.user.id;
  // Senza rete resta l'ultima giocata sul telefono.
  const leggiOnline = useCallback(async () => (utente ? (await ultimaSfida(utente).catch(() => undefined)) ?? null : null), [utente]);
  const { dati: online } = useArchivio(leggiOnline);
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

  // La prima volta si passa da «Chi sei?», che sta in Profilo. Tornando indietro senza scegliere ci si ripassa.
  const ignoto = profili && !profili.some((g) => g.mio);
  useEffect(() => {
    if (ignoto) router.push('/profilo');
  }, [ignoto, profili]);
  if (ignoto) return <View style={stili.pagina} />;

  return (
    <SafeAreaView style={stili.pagina} edges={['top']}>
      <Schermata barra={<Navigazione />}>
        <View style={stili.marchio}>
          <View style={stili.nome}>
            <Testo variante="enorme" accessibilityRole="header" accessibilityLabel="Dart Cave" style={stili.titolo}>
              DART{'\n'}<Testo variante="enorme" colore="primarioVivo" style={stili.titolo}>CAVE</Testo>
            </Testo>
          </View>
          <Logo largo={largo} nascosto={!!da} entra={entra} />
        </View>

        <AggiornamentoPronto />
        <SfideOnline />
        {dati && dati !== 'errore' && dati.quante > 0 && <SceltaCartella {...copie} />}

        {dati === undefined ? (
          <ActivityIndicator accessibilityLabel="Caricamento partite" color={colori.primarioVivo} />
        ) : dati === 'errore' ? (
          <Card>
            <Testo accessibilityRole="alert">Non riesco a leggere le partite salvate.</Testo>
            <Bottone testo="Riprova" icona="refresh-cw" onPress={carica} />
          </Card>
        ) : dati.aperte.length > 0 && <InCorso partite={dati.aperte} onCancellata={carica} />}

        <Fila style={fontScale > 1.15 && stili.colonna}>
          <Link href="/sfida-locale" asChild>
            <CardAzione titolo="Sfida locale" descrizione="Contro amici o bot" icona="target" accento="primario" />
          </Link>
          <Link href="/online" asChild>
            <CardAzione titolo="Sfida online" descrizione="Amici a distanza" icona="wifi" accento="secondario" />
          </Link>
        </Fila>

        <Gruppo>
          {altre.map(({ href, ...voce }) => <Link key={voce.titolo} href={href} asChild><CardAzione {...voce} /></Link>)}
          <VoceCopie stato={copie.stato} />
        </Gruppo>

        {dati && dati !== 'errore' && <UltimaPartita partita={piuRecente(dati.ultima, online ?? undefined)} />}
      </Schermata>
      {da && <Ingresso da={da} largo={largo} fine={allenati} />}
    </SafeAreaView>
  );
}

const altre = [
  { href: '/statistiche', titolo: 'Statistiche', descrizione: 'Online, locale e contro i bot', icona: 'bar-chart-2' },
  { href: '/classifica', titolo: 'Classifica', descrizione: 'Chi è in testa tra gli amici online', icona: 'award' },
  { href: '/wrapped', titolo: 'Wrapped', descrizione: 'Il tuo anno nella Dart Cave', icona: 'gift' },
  { href: '/anteprima-feste', titolo: 'Animazioni', descrizione: 'Prova le feste', icona: 'star' },
  { href: '/aggiornamenti', titolo: 'Aggiornamenti', descrizione: `Hai la versione ${VERSIONE}`, icona: 'download' },
] as const;

function InCorso({ partite, onCancellata }: { partite: Dati['aperte']; onCancellata: () => void }) {
  const [tutte, mostraTutte] = useState(false);
  return (
    <>
      {(tutte ? partite : partite.slice(0, 1)).map((p) => (
        <Aperta key={p.id} p={p} onCancellata={onCancellata} />
      ))}
      {partite.length > 1 && (
        <Bottone variante="neutro" testo={tutte ? 'Mostra meno' : `Tutte le partite in corso (${partite.length})`}
          accessibilityState={{ expanded: tutte }} onPress={() => mostraTutte(!tutte)} />
      )}
    </>
  );
}

function Aperta({ p, onCancellata }: { p: Dati['aperte'][number]; onCancellata: () => void }) {
  const coloreDi = useColoriPartita(p);
  return (
    <Card style={stili.inCorso}>
      <Testo variante="etichetta" colore="testoTenue">
        Partita in corso · {p.formato}{p.aSet ? ` · Set ${p.set}` : ''} · Leg {p.leg}
      </Testo>
      <View>
        {p.giocatori.map((g) => (
          <View key={g.id} style={stili.riga}>
            <Pallino colore={coloreDi(g.id)} />
            <Testo style={stili.giocatore}>{g.nome}{g.attivo ? ' · al tiro' : ''}</Testo>
            <Testo variante="titolo" accessibilityRole="none">{g.punti}</Testo>
          </View>
        ))}
      </View>
      <Fila>
        <Link href={{ pathname: '/gioco', params: { id: p.id } }} asChild>
          <Bottone testo="Riprendi" icona="play" affiancato />
        </Link>
        <CancellaPartita id={p.id} onCancellata={onCancellata} />
      </Fila>
    </Card>
  );
}

function UltimaPartita({ partita }: { partita: Dati['ultima'] }) {
  if (!partita) {
    return (
      <Link href="/profilo" asChild>
        <CardAzione titolo="Giocatori" descrizione="Aggiungi chi gioca con te" icona="users" />
      </Link>
    );
  }
  const vincitore = partita.giocatori.find((g) => g.id === partita.vincitoreId);
  return (
    <Gruppo titolo="Ultima partita">
      <Link href={partita.origine === 'online' ? { pathname: '/partita', params: { id: partita.id, origine: 'online' } } : { pathname: '/fine-partita', params: { id: partita.id } }} asChild>
        <CardAzione titolo={partita.giocatori.map((g) => g.nome).join(' · ')} icona="award"
          descrizione={`${partita.origine === 'online' ? 'Online · ' : ''}${partita.impostazioni.punteggioIniziale} · ${vincitore ? 'Vince ' + vincitore.nome : 'Riepilogo'}`} />
      </Link>
    </Gruppo>
  );
}

const voci = [
  { href: '/', icona: 'home', testo: 'Home' },
  { href: '/storico', icona: 'clock', testo: 'Storico' },
  { href: '/statistiche', icona: 'bar-chart-2', testo: 'Statistiche' },
  { href: '/profilo', icona: 'user', testo: 'Profilo' },
] as const;

function Navigazione() {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={stili.barra}>
      {voci.map(({ href, icona, testo }) => {
        const attiva = href === '/';
        const colore = attiva ? 'primarioVivo' : 'testoTenue';
        return (
          <Link key={href} href={href} asChild>
            <Pressable accessibilityLabel={testo} accessibilityState={{ selected: attiva }} style={stili.voce}>
              <Feather accessible={false} name={icona} size={22} color={colori[colore]} />
              {fontScale <= 1.15 && <Testo variante="nota" colore={colore}>{testo}</Testo>}
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const stili = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: colori.sfondo },
  marchio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nome: { flexShrink: 1 },
  titolo: { lineHeight: 58 },
  colonna: { flexDirection: 'column' },
  inCorso: { gap: spazi.m },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  giocatore: { flex: 1 },
  barra: {
    flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: misure.colonna,
    borderTopWidth: 1, borderColor: colori.linea, paddingTop: spazi.s, paddingBottom: spazi.xs,
  },
  voce: { flex: 1, minHeight: misure.tocco, alignItems: 'center', justifyContent: 'center', gap: spazi.xs },
});
