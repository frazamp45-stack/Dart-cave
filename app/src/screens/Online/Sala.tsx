import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';
import { client, operazione, type Amico } from '@/online/client';
import { fermaPresenze, seguiPresenze, usePresenze } from '@/online/presenza';
import { useAzioni } from '@/online/useAzioni';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { Bottone, BottoneIcona, Collegamento, Fila } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { Card, CardAzione } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { Scelta } from '@/ui/Scelta';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { statoVersione, VERSIONE } from '@/versione';
import { Archivio } from './Archivio';
import { SezioneStatistiche } from '../Statistiche/Sezione';
import { AzioneRivincita, SchedaStanza } from './SchedaStanza';

const schede = ['Gioca', 'Statistiche', 'Profilo'] as const;
type Scheda = typeof schede[number];

/** Tre schede: gli amici con cui giocare, i numeri di tutto il gruppo, e il profilo con inviti e account. */
export function Sala({ utente }: { utente: string }) {
  const { dati, live, errore, aggiorna } = useSincronizzazione('');
  const { attesa, avviso, segnala, esegui } = useAzioni(aggiorna);
  const [scheda, mostraScheda] = useState<Scheda>('Gioca');
  const [storico, mostraStorico] = useState(false);
  const elenco = dati?.amici;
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
      {profilo && <Linguette opzioni={schede} valore={scheda} scegli={cambia} numeri={{ Profilo: richieste }} />}
      {!!avviso && <Testo accessibilityRole="alert" colore="pericolo">{avviso}</Testo>}
      {errore && <Testo>Connessione interrotta. I dati potrebbero essere incompleti.</Testo>}
      {!dati && !errore && <ActivityIndicator color={colori.primarioVivo} />}
      {dati && !profilo && <Card>
        <Testo variante="sottotitolo">Profilo online</Testo>
        <Nome testo="Crea profilo" occupato={occupato} esegui={esegui} />
      </Card>}
      {profilo && (storico ? (
        <Archivio utente={utente} chiudi={() => mostraStorico(false)}
          azioneRivincita={(fine) => <AzioneRivincita {...comune} fine={fine} attive={attive} />} />
      ) : scheda === 'Statistiche' ? <SezioneStatistiche origine="online" utente={utente} /> : scheda === 'Gioca' ? <>
        {attive.length > 0 && <Gruppo titolo="Sfide aperte">
          {attive.map((s) => <SchedaStanza key={s.id} {...comune} stanza={s} />)}
        </Gruppo>}
        <ListaAmici {...comune} vaiAlProfilo={() => cambia('Profilo')} />
        <CardAzione titolo="Storico" descrizione="Tutte le sfide giocate" icona="clock" onPress={() => mostraStorico(true)} />
      </> : <>
        <Card>
          <MioNome key={profilo.nome} nome={profilo.nome} occupato={occupato} esegui={esegui} />
        </Card>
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
      {(!profilo || (scheda === 'Profilo' && !storico)) && (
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

function Nome({ iniziale = '', testo, occupato, esegui }: Pick<Comune, 'occupato' | 'esegui'> & { iniziale?: string; testo: string }) {
  const [nome, rinomina] = useState(iniziale);
  return <>
    <Campo titolo="Nome visibile agli amici" value={nome} maxLength={28} autoCapitalize="words" autoCorrect={false} onChangeText={rinomina} />
    <Bottone testo={testo} disabled={!nome.trim() || nome.trim() === iniziale || occupato}
      onPress={() => esegui(() => operazione('dc_profilo', { nickname: nome.trim() }))} />
  </>;
}

/** Il nome si legge; per cambiarlo si tocca la matita. */
function MioNome({ nome, ...comune }: Pick<Comune, 'occupato' | 'esegui'> & { nome: string }) {
  const [aperto, apri] = useState(false);
  if (aperto) return <>
    <Nome iniziale={nome} testo="Salva nome" {...comune} />
    <Bottone variante="neutro" testo="Annulla" onPress={() => apri(false)} />
  </>;
  return <>
    <Testo variante="nota" colore="testoTenue">Il tuo nome</Testo>
    <View style={stili.codice}>
      <Testo variante="titolo" accessibilityRole="none" style={{ flexShrink: 1 }}>{nome}</Testo>
      <BottoneIcona icona="edit-2" etichetta="Cambia nome" onPress={() => apri(true)} />
    </View>
  </>;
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
      const { online = false, versione } = presenze[id] ?? {};
      const stato = statoVersione(versione);
      return (
        <Card key={a.id}>
          <View style={stili.amico}>
            <View style={[stili.pallino, { backgroundColor: online ? colori.verde : colori.linea }]} />
            <View style={{ flex: 1 }}>
              <Testo variante="sottotitolo">{a.nome}</Testo>
              <Testo variante="nota" colore={online ? 'verde' : 'testoTenue'}>{online ? 'Online ora' : 'Non collegato'}</Testo>
              <Testo variante="nota" colore={stato.allarme ? 'pericolo' : 'testoTenue'}>{stato.testo}</Testo>
            </View>
            {sfidato !== id && <Bottone testo="Sfida" accessibilityLabel={`Sfida ${a.nome}`} icona="target" disabled={occupato} onPress={() => scegli(id)} />}
          </View>
          {sfidato === id && <>
            <Scelta<number> titolo="Double out · inizi tu" opzioni={[501, 301, 170]} valore={punti} scegli={imposta} />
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
