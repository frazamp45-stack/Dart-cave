import Feather from '@expo/vector-icons/Feather';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSessione } from '@/online/useSessione';
import { Bottone, Fila } from '@/ui/Bottone';
import { CancellaPartita } from '@/ui/CancellaPartita';
import { Card } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Tendina } from '@/ui/Tendina';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { leggiDati, type Dati } from '../Statistiche/dati';
import { Esito } from '../Statistiche/pezzi';
import { filtra, perGiorno, provenienze, unisci, type Provenienza, type RigaStorico } from './elenco';

const PAGINA = 30;
const TUTTI = '';
const ora = (data: string) => new Date(data).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const leggiTelefono = () => leggiDati('telefono');

/** Tutte le partite di chi usa l'app, in un elenco solo: online, locali e contro i bot. */
export default function StoricoSchermata() {
  const { dove } = useLocalSearchParams<{ dove?: Provenienza }>();
  const utente = useSessione()?.user.id;
  const { dati: telefono, aggiorna, stato } = useArchivio(leggiTelefono);
  // Le sfide online arrivano dopo: senza rete si vedono lo stesso le altre.
  const leggiOnline = useCallback((): Promise<Dati | null> => leggiDati('online', utente).catch(() => null), [utente]);
  const { dati: online, aggiorna: rileggiOnline } = useArchivio(leggiOnline);
  const [provenienza, scegli] = useState<Provenienza>(provenienze.find((p) => p === dove) ?? 'Tutte');
  const [scelto, scegliAvversario] = useState(TUTTI);
  const [limite, mostra] = useState(PAGINA);

  const righe = useMemo(() => (telefono ? unisci(telefono.partite, online?.partite ?? [], { telefono: telefono.io, utente }) : []), [telefono, online, utente]);
  const diQui = useMemo(() => filtra(righe, provenienza), [righe, provenienza]);
  const avversari = useMemo(() => [...new Set(diQui.flatMap((r) => r.nomi))].sort((a, b) => a.localeCompare(b)), [diQui]);
  const avversario = avversari.includes(scelto) ? scelto : TUTTI;
  const elenco = filtra(diQui, 'Tutte', avversario);
  const aperte = elenco.filter((r) => r.p.stato === 'in_corso');
  const chiuse = elenco.filter((r) => r.p.stato !== 'in_corso');

  return (
    <Schermata>
      <Linguette opzioni={provenienze} valore={provenienza} scegli={(v) => { scegli(v); mostra(PAGINA); }} />
      {stato}
      {avversari.length > 1 && <Fila>
        <Tendina titolo="Avversario" opzioni={[TUTTI, ...avversari]} valore={avversario} etichetta={(v) => v || 'Tutti gli avversari'}
          scegli={(v) => { scegliAvversario(v); mostra(PAGINA); }} />
      </Fila>}
      {online === null && (provenienza === 'Tutte' || provenienza === 'Online') && <Card>
        <Testo accessibilityRole="alert">Le sfide online adesso non si leggono. Controlla la connessione.</Testo>
        <Bottone testo="Riprova" icona="refresh-cw" variante="neutro" onPress={rileggiOnline} />
      </Card>}
      {aperte.length > 0 && <Gruppo titolo="In corso">
        {aperte.map((r) => <InCorso key={r.p.id} r={r} onCancellata={aggiorna} />)}
      </Gruppo>}
      {perGiorno(chiuse.slice(0, limite)).map(({ giorno, righe: sue }) => (
        <Gruppo key={giorno} titolo={giorno}>
          <Card style={stili.elenco}>{sue.map((r, i) => <Riga key={r.p.id} r={r} prima={i === 0} />)}</Card>
        </Gruppo>
      ))}
      {limite < chiuse.length && <Bottone testo="Mostra altre partite" variante="neutro" onPress={() => mostra(limite + PAGINA)} />}
      {telefono && online === undefined && <ActivityIndicator color={colori.primarioVivo} accessibilityLabel="Caricamento sfide online" />}
      {telefono && online !== undefined && !elenco.length && <Card>
        <Testo variante="sottotitolo">Nessuna partita</Testo>
        <Testo colore="testoTenue">
          {provenienza === 'Online' && !utente ? 'Entra con il tuo account per vedere le sfide online.' : 'Le partite che giochi compaiono qui.'}
        </Testo>
        <Link href={provenienza === 'Online' ? '/online' : provenienza === 'Bot' ? '/sfida-bot' : '/sfida-locale'} asChild>
          <Bottone testo={provenienza === 'Online' ? 'Vai a Online' : 'Gioca'} icona="play" />
        </Link>
      </Card>}
    </Schermata>
  );
}

function Riga({ r, prima }: { r: RigaStorico; prima: boolean }) {
  const { p, provenienza, nomi, esito, risultato } = r;
  const finita = p.stato === 'finita';
  const titolo = nomi.join(' · ');
  return (
    <Pressable disabled={!finita} accessibilityRole="button" accessibilityHint={finita ? 'Apre il riepilogo' : undefined}
      accessibilityLabel={[titolo, esito === 'V' ? 'vinta' : esito === 'P' ? 'persa' : undefined, risultato].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/partita', params: { id: p.id, origine: p.origine } })}
      style={({ pressed }) => [stili.riga, !prima && stili.bordo, pressed && stili.premuta]}>
      <Esito esito={esito} />
      <View style={stili.testi}>
        <Testo variante="bottone" numberOfLines={1}>{titolo}</Testo>
        <Testo variante="nota" colore="testoTenue">{provenienza} · {p.impostazioni.punteggioIniziale} · {ora(p.creataIl)}{finita ? '' : ' · Abbandonata'}</Testo>
      </View>
      {!!risultato && <Testo variante="sottotitolo">{risultato}</Testo>}
      {finita && <Feather accessible={false} name="chevron-right" size={18} color={colori.testoTenue} />}
    </Pressable>
  );
}

function InCorso({ r, onCancellata }: { r: RigaStorico; onCancellata: () => void }) {
  return (
    <Card>
      <Testo variante="sottotitolo">{r.p.giocatori.map((g) => g.nome).join(' · ')}</Testo>
      <Testo variante="nota" colore="testoTenue">{r.provenienza} · {r.p.impostazioni.punteggioIniziale} · {new Date(r.p.creataIl).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}, {ora(r.p.creataIl)}</Testo>
      <Fila>
        <Link href={{ pathname: '/gioco', params: { id: r.p.id } }} asChild><Bottone testo="Riprendi" icona="play" affiancato /></Link>
        <CancellaPartita id={r.p.id} onCancellata={onCancellata} />
      </Fila>
    </Card>
  );
}

const stili = StyleSheet.create({
  elenco: { gap: 0, padding: 0, overflow: 'hidden' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: 64, paddingVertical: spazi.s, paddingHorizontal: spazi.m },
  bordo: { borderTopWidth: 1, borderTopColor: colori.linea },
  testi: { flex: 1 },
  premuta: { opacity: 0.7 },
});
