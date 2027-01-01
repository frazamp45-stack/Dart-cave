import type { Giocatore } from '@dartcave/core';
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, StyleSheet, View } from 'react-native';
import { client, operazione, type Amico } from '@/online/client';
import { fermaPresenze, presentaMio, seguiPresenze, usePresenze } from '@/online/presenza';
import { riprendiProfilo, tieniNomeOnline, usaNomeDelProfilo } from '@/online/nome';
import { useGruppo } from '@/online/useGruppo';
import { useAzioni } from '@/online/useAzioni';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { allineamento, nomeOnline, soprannomeAccanto } from '@/profilo';
import { elencoGiocatori } from '@/storage';
import { Bottone, BottoneIcona, Collegamento, Fila } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { Card, CardAzione } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { Maglia } from '@/ui/Maglia';
import { Scelta } from '@/ui/Scelta';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { statoVersione, VERSIONE } from '@/versione';
import { Archivio } from './Archivio';
import { ClassificaGruppo } from '../Statistiche/ClassificaGruppo';
import { AzioneRivincita, SchedaStanza } from './SchedaStanza';

const schede = ['Gioca', 'Classifica', 'Amici'] as const;
type Scheda = typeof schede[number];

/** Tre schede: gli amici con cui giocare, la classifica del gruppo, e gli amici con inviti e account. Nome e colore stanno in Profilo. */
export function Sala({ utente }: { utente: string }) {
  const { dati, live, errore, aggiorna } = useSincronizzazione('');
  const { attesa, avviso, segnala, esegui } = useAzioni(aggiorna);
  const [scheda, mostraScheda] = useState<Scheda>('Gioca');
  const [storico, mostraStorico] = useState(false);
  const locale = useArchivio(elencoGiocatori);
  const { controlla } = useGruppo(locale.aggiorna);
  const io = locale.dati?.find((g) => g.mio);
  const elenco = dati?.amici;
  // Un amico nuovo, o tolto, si vede subito tra i giocatori.
  const gruppo = elenco?.filter((a) => a.accettata).map((a) => a.id).sort().join();
  useEffect(() => {
    if (gruppo !== undefined) void controlla(true);
  }, [gruppo, controlla]);
  useEffect(() => {
    if (io) presentaMio(io);
  }, [io]);
  useEffect(() => {
    if (elenco) seguiPresenze(utente, elenco);
  }, [utente, elenco]);

  const profilo = dati?.profilo;
  const amici = elenco ?? [];
  const attive = (dati?.stanze ?? []).filter((s) => s.fase === 'invito' || s.fase === 'in_corso');
  const occupato = attesa || errore;
  const richieste = amici.filter((a) => !a.accettata && a.a === utente).length;
  const entra = (id: string) => {
    segnala('');
    router.push({ pathname: '/online-partita', params: { id } });
  };
  const comune = { utente, amici, occupato, esegui, entra };

  function cambia(nuova: Scheda) {
    segnala('');
    mostraStorico(false);
    mostraScheda(nuova);
  }

  return (
    <>
      <View style={stili.stato}>
        <Testo variante="etichetta" colore={errore ? 'pericolo' : 'secondarioVivo'}>
          {errore ? 'Riconnessione…' : live ? 'In diretta' : 'Sincronizzazione'}
        </Testo>
        <Collegamento testo="Aggiorna" onPress={aggiorna} />
      </View>
      {profilo && <Linguette opzioni={schede} valore={scheda} scegli={cambia} numeri={{ Amici: richieste }} />}
      {!!avviso && <Testo accessibilityRole="alert" colore="pericolo">{avviso}</Testo>}
      {errore && <Testo>Connessione interrotta. I dati potrebbero essere incompleti.</Testo>}
      {!dati && !errore && <ActivityIndicator color={colori.primarioVivo} />}
      {dati && locale.dati && <Collegamenti io={io} utente={utente} sulServer={profilo?.nome} occupato={occupato} esegui={esegui} fatto={async () => { await locale.aggiorna(); await controlla(true); }} />}
      {profilo && (storico ? (
        <Archivio utente={utente} chiudi={() => mostraStorico(false)}
          azioneRivincita={(fine) => <AzioneRivincita {...comune} fine={fine} attive={attive} />} />
      ) : scheda === 'Classifica' ? <ClassificaGruppo utente={utente} /> : scheda === 'Gioca' ? <>
        {attive.length > 0 && <Gruppo titolo="Sfide aperte">
          {attive.map((s) => <SchedaStanza key={s.id} {...comune} stanza={s} />)}
        </Gruppo>}
        <ListaAmici {...comune} vaiAlProfilo={() => cambia('Amici')} />
        <CardAzione titolo="Storico" descrizione="Tutte le sfide giocate" icona="clock" onPress={() => mostraStorico(true)} />
      </> : <>
        <Card>
          <Testo variante="nota" colore="testoTenue">Il tuo codice amico · tieni premuto per copiarlo</Testo>
          <View style={stili.codice}>
            <Testo selectable variante="titolo" accessibilityRole="none" style={{ flexShrink: 1 }}>{profilo.codice}</Testo>
            <BottoneIcona icona="share-2" etichetta="Manda il codice a un amico"
              onPress={() => { Share.share({ message: `Il mio codice amico su Dart Cave: ${profilo.codice}` }).catch(() => {}); }} />
          </View>
        </Card>
        <Inviti {...comune} />
        {amici.some((a) => a.accettata) && <Gruppo titolo="I tuoi amici"><Rimozioni {...comune} /></Gruppo>}
      </>)}
      {(!profilo || (scheda === 'Amici' && !storico)) && (
        <Bottone testo="Esci dall’account" variante="neutro" disabled={attesa} onPress={async () => {
          const { error } = await client!.auth.signOut({ scope: 'local' });
          if (error) segnala('Uscita non riuscita.');
          else fermaPresenze();
        }} />
      )}
    </>
  );
}

type Comune = {
  utente: string; amici: Amico[]; occupato: boolean;
  esegui: (azione: () => Promise<void>) => Promise<boolean>;
};

const altro = (a: Amico, utente: string) => (a.da === utente ? a.a : a.da);

/**
 * Il profilo online è quello del telefono. La prima volta si conferma, o si
 * sceglie quale dei due nomi tenere; poi un nome cambiato in Profilo parte da solo.
 */
function Collegamenti({ io, utente, sulServer, occupato, esegui, fatto }: Pick<Comune, 'utente' | 'occupato' | 'esegui'> & {
  io?: Giocatore; sulServer?: string; fatto: () => Promise<void>;
}) {
  const passo = !io ? undefined : sulServer === undefined ? 'crea' : allineamento(io, utente, sulServer);
  useEffect(() => {
    // Un nome cambiato in Profilo lo manda `sincronizza`; qui si collega solo chi ha già lo stesso nome.
    if (io && passo === 'collega') tieniNomeOnline(io, sulServer!, utente).then(fatto, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passo]);

  const scegli = async (azione: () => Promise<void>) => { if (await esegui(azione)) await fatto(); };
  if (!io && sulServer) return <Card>
    <Testo variante="sottotitolo">Bentornato, {sulServer}</Testo>
    <Testo>Il tuo profilo c’è già: lo riprendo qui senza rifarlo.</Testo>
    <Bottone testo="Usa il mio profilo" icona="check" disabled={occupato} onPress={() => scegli(() => riprendiProfilo(utente))} />
    <Link href="/profilo" asChild><Bottone testo="Scegli un altro giocatore" variante="neutro" /></Link>
  </Card>;
  if (!io) return <Card>
    <Testo variante="sottotitolo">Prima dimmi chi sei</Testo>
    <Testo>Il nome online è quello del tuo Profilo.</Testo>
    <Link href="/profilo" asChild><Bottone testo="Apri Profilo" icona="user" /></Link>
  </Card>;
  if (passo !== 'crea' && passo !== 'chiedi') return null;

  const nome = nomeOnline(io);
  const usa = () => scegli(() => usaNomeDelProfilo(io, utente));
  if (passo === 'chiedi') return <Card>
    <Testo variante="sottotitolo">Un nome solo per tutto</Testo>
    <Testo>In Profilo ti chiami {nome}, gli amici online ti conoscono come {sulServer}. Quale teniamo? Con il nome arrivano anche la maglia e gli sponsor.</Testo>
    <Fila>
      <Bottone testo={nome} variante="neutro" affiancato disabled={occupato} onPress={usa} />
      <Bottone testo={sulServer!} variante="neutro" affiancato disabled={occupato} onPress={() => scegli(() => tieniNomeOnline(io, sulServer!, utente))} />
    </Fila>
    <Testo variante="nota" colore="testoTenue">Amici, sfide e statistiche restano. Puoi cambiarlo quando vuoi da Profilo.</Testo>
  </Card>;
  return <Card>
    <Testo variante="sottotitolo">Il tuo profilo online</Testo>
    <Testo variante="nota" colore="testoTenue">Preso dal tuo Profilo: gli amici ti vedranno così.</Testo>
    <View style={stili.amico}>
      <Maglia colore={io.colore ?? coloriGiocatori[0]} disegno={io.maglia?.disegno} secondo={io.maglia?.secondo} lato={72} />
      <View style={{ flex: 1 }}>
        <Testo variante="sottotitolo">{nome}</Testo>
        {!!soprannomeAccanto(nome, io.soprannome) && <Testo variante="nota" colore="testoTenue">{io.soprannome}</Testo>}
      </View>
    </View>
    <Bottone testo="Va bene, crea il profilo" icona="check" disabled={occupato} onPress={usa} />
    <Link href="/profilo" asChild><Bottone testo="Cambia qualcosa" variante="neutro" /></Link>
  </Card>;
}

/** Gli amici accettati, prima chi ha l'app aperta, con versione e sfida. */
function ListaAmici({ utente, amici, occupato, esegui, vaiAlProfilo }: Comune & { vaiAlProfilo: () => void }) {
  const presenze = usePresenze();
  const [sfidato, scegli] = useState('');
  const [punti, imposta] = useState(501);
  const [leg, cambiaLeg] = useState(1);
  const [set, cambiaSet] = useState(1);
  const accettati = amici.filter((a) => a.accettata)
    .sort((a, b) => Number(!!presenze[altro(b, utente)]?.online) - Number(!!presenze[altro(a, utente)]?.online));

  if (!accettati.length) return <Card>
    <Testo variante="sottotitolo">Ancora nessun amico</Testo>
    <Testo>Manda il tuo codice a un amico, oppure inserisci il suo.</Testo>
    <Bottone testo="Aggiungi un amico" icona="user-plus" onPress={vaiAlProfilo} />
  </Card>;

  return <Gruppo titolo="I tuoi amici">
    {accettati.map((a) => {
      const id = altro(a, utente);
      const { online = false, versione, soprannome } = presenze[id] ?? {};
      const stato = statoVersione(versione);
      return (
        <Card key={a.id}>
          <View style={stili.amico}>
            <View style={[stili.pallino, { backgroundColor: online ? colori.verde : colori.linea }]} />
            <Pressable accessibilityRole="button" accessibilityLabel={`Apri il profilo di ${a.nome}`} style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.7 }]}
              onPress={() => router.push({ pathname: '/giocatore', params: { id } })}>
              <Testo variante="sottotitolo">{a.nome}</Testo>
              {!!soprannomeAccanto(a.nome, soprannome) && <Testo variante="nota" colore="testoTenue">{soprannome}</Testo>}
              <Testo variante="nota" colore={online ? 'verde' : 'testoTenue'}>{online ? 'Online ora' : 'Non collegato'}</Testo>
              <Testo variante="nota" colore={stato.allarme ? 'pericolo' : 'testoTenue'}>{stato.testo}</Testo>
              <Testo variante="etichetta" colore="secondarioVivo">Profilo e trofei</Testo>
            </Pressable>
            {sfidato !== id && <Bottone testo="Sfida" accessibilityLabel={`Sfida ${a.nome}`} icona="target" disabled={occupato} onPress={() => scegli(id)} />}
          </View>
          {sfidato === id && <>
            <Scelta<number> titolo="Double out" opzioni={[501, 301, 170]} valore={punti} scegli={imposta} />
            <Scelta<number> titolo="Leg da vincere" opzioni={[1, 2, 3, 4, 5]} valore={leg} scegli={cambiaLeg} />
            <Scelta<number> titolo="Set da vincere" opzioni={[1, 2, 3]} valore={set} scegli={cambiaSet} />
            <Bottone testo="Invia la sfida" disabled={occupato} onPress={async () => {
              if (await esegui(() => operazione('dc_invita', { amico: id, punteggio: punti, numero_leg: leg, numero_set: set }))) scegli('');
            }} />
            <Bottone testo="Annulla" variante="neutro" onPress={() => scegli('')} />
          </>}
        </Card>
      );
    })}
    <Testo variante="nota" colore="testoTenue">La tua versione è la {VERSIONE}. Quella di un amico si vede da quando apre Online.</Testo>
  </Gruppo>;
}

/** Aggiunta con il codice e richieste ancora aperte. */
function Inviti({ utente, amici, occupato, esegui }: Comune) {
  const [codice, scrivi] = useState('');
  const aperte = amici.filter((a) => !a.accettata);
  const rispondi = (a: Amico, accetta: boolean) => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta }));
  return <>
    {aperte.length > 0 && <Gruppo titolo="Richieste">
      {aperte.map((a) => {
        const ricevuta = a.a === utente;
        return (
          <Card key={a.id}>
            <Testo variante="sottotitolo">{a.nome}</Testo>
            <Testo variante="nota" colore="testoTenue">{ricevuta ? 'Ti chiede l’amicizia' : 'Richiesta inviata'}</Testo>
            <Fila>
              <Bottone variante="neutro" affiancato testo={ricevuta ? 'Rifiuta' : 'Annulla richiesta'} disabled={occupato} onPress={() => rispondi(a, false)} />
              {ricevuta && <Bottone affiancato testo="Accetta" disabled={occupato} onPress={() => rispondi(a, true)} />}
            </Fila>
          </Card>
        );
      })}
    </Gruppo>}
    <Gruppo titolo="Aggiungi un amico">
      <Card>
        <Campo titolo="Codice amico" autoCapitalize="characters" autoCorrect={false} value={codice} maxLength={12} onChangeText={scrivi} />
        <Bottone testo="Invia richiesta" icona="user-plus" disabled={occupato || !/^[a-f0-9]{12}$/i.test(codice.trim())}
          onPress={async () => {
            if (await esegui(() => operazione('dc_aggiungi', { codice_amico: codice.trim() }))) scrivi('');
          }} />
      </Card>
    </Gruppo>
  </>;
}

/** Togliere un amico chiede conferma: per tornare amici serve una richiesta nuova. */
function Rimozioni({ amici, occupato, esegui }: Comune) {
  const [scelto, scegli] = useState('');
  return <Card>
    {amici.filter((a) => a.accettata).map((a) => scelto === a.id ? (
      <View key={a.id} style={{ gap: spazi.s }}>
        <Testo>Togliere {a.nome} dagli amici?</Testo>
        <Fila>
          <Bottone testo="Annulla" variante="neutro" affiancato onPress={() => scegli('')} />
          <Bottone testo="Sì, rimuovi" variante="pericolo" affiancato disabled={occupato} onPress={() => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: false }))} />
        </Fila>
      </View>
    ) : (
      <View key={a.id} style={stili.codice}>
        <Testo variante="bottone" numberOfLines={1} style={{ flexShrink: 1 }}>{a.nome}</Testo>
        <Bottone variante="pericolo" testo="Rimuovi" accessibilityLabel={`Rimuovi ${a.nome}`} disabled={occupato} onPress={() => scegli(a.id)} />
      </View>
    ))}
  </Card>;
}

const stili = StyleSheet.create({
  stato: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  codice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  amico: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  pallino: { width: 12, height: 12, borderRadius: 6 },
});
