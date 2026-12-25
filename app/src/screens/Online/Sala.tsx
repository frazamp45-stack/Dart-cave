import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { client, operazione, type Amico } from '@/online/client';
import { fermaPresenze, seguiPresenze, usePresenze } from '@/online/presenza';
import { useAzioni } from '@/online/useAzioni';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { colori, misure, raggio, spazi } from '@/ui/tema';
import { statoVersione, VERSIONE } from '@/versione';
import { Archivio } from './Archivio';
import { Bilancio } from './Bilancio';
import { Campo } from './Campo';
import { AzioneRivincita, SchedaStanza } from './SchedaStanza';

type Scheda = 'amici' | 'profilo';

/** Due schede: gli amici con cui giocare, e il profilo con inviti, statistiche e account. */
export function Sala({ utente }: { utente: string }) {
  const { dati, live, errore, aggiorna } = useSincronizzazione('');
  const { attesa, avviso, segnala, esegui } = useAzioni(aggiorna);
  const [scheda, mostraScheda] = useState<Scheda>('amici');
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
        <Testo variante="etichetta" colore={errore ? 'primario' : 'secondario'}>
          {errore ? 'Riconnessione…' : live ? 'In diretta' : 'Sincronizzazione'}
        </Testo>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={aggiorna}><Testo colore="primario">Aggiorna</Testo></Pressable>
      </View>
      {profilo && (
        <View accessibilityRole="tablist" style={stili.schede}>
          <Linguetta testo="Amici" attiva={scheda === 'amici'} onPress={() => cambia('amici')} />
          <Linguetta testo="Profilo e inviti" attiva={scheda === 'profilo'} numero={richieste} onPress={() => cambia('profilo')} />
        </View>
      )}
      {!!avviso && <Testo accessibilityRole="alert">{avviso}</Testo>}
      {errore && <Testo>Connessione interrotta. I dati potrebbero essere incompleti.</Testo>}
      {!dati && !errore && <ActivityIndicator />}
      {dati && !profilo && <Card>
        <Testo variante="sottotitolo">Profilo online</Testo>
        <Nome testo="Crea profilo" occupato={occupato} esegui={esegui} />
      </Card>}
      {profilo && (storico ? (
        <Archivio utente={utente} chiudi={() => mostraStorico(false)}
          azioneRivincita={(fine) => <AzioneRivincita {...comune} fine={fine} attive={attive} />} />
      ) : scheda === 'amici' ? <>
        {attive.length > 0 && <Testo variante="etichetta">Sfide aperte</Testo>}
        {attive.map((s) => <SchedaStanza key={s.id} {...comune} stanza={s} />)}
        <ListaAmici {...comune} vaiAlProfilo={() => cambia('profilo')} />
      </> : <>
        <Card>
          <Testo variante="sottotitolo">{profilo.nome}</Testo>
          <Testo variante="nota" colore="testoTenue">Il tuo codice amico · tieni premuto per copiarlo</Testo>
          <Testo selectable variante="sottotitolo" colore="primario">{profilo.codice}</Testo>
        </Card>
        <Inviti {...comune} />
        <Testo variante="etichetta">Le tue sfide</Testo>
        <Bilancio utente={utente} />
        <Bottone variante="neutro" testo="Storico online" onPress={() => mostraStorico(true)} />
        <Testo variante="etichetta">Impostazioni</Testo>
        <Card>
          <Nome key={profilo.nome} iniziale={profilo.nome} testo="Salva nome" occupato={occupato} esegui={esegui} />
        </Card>
        <Rimozioni {...comune} />
      </>)}
      {(!profilo || (scheda === 'profilo' && !storico)) && (
        <Bottone testo="Esci dall’account" variante="neutro" disabled={attesa} onPress={async () => {
          const { error } = await client!.auth.signOut({ scope: 'local' });
          if (error) segnala('Uscita non riuscita.');
          else fermaPresenze();
        }} />
      )}
    </>
  );
}

function Linguetta({ testo, attiva, numero = 0, onPress }: { testo: string; attiva: boolean; numero?: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: attiva }} accessibilityLabel={numero ? `${testo}, ${numero} da vedere` : testo}
      onPress={onPress} style={[stili.linguetta, attiva && stili.attiva]}>
      <Testo variante="bottone" colore={attiva ? 'testoSuChiaro' : 'testo'}>{testo}</Testo>
      {numero > 0 && <View style={stili.numero}><Testo variante="nota" style={{ color: '#FFFFFF', fontWeight: '700' }}>{numero}</Testo></View>}
    </Pressable>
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
    <Campo titolo="Nome visibile agli amici" value={nome} maxLength={28} onChangeText={rinomina} />
    <Bottone testo={testo} disabled={!nome.trim() || nome.trim() === iniziale || occupato}
      onPress={() => esegui(() => operazione('dc_profilo', { nickname: nome.trim() }))} />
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

  return <>
    <Testo variante="etichetta">I tuoi amici</Testo>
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
              <Testo variante="nota" colore={stato.allarme ? 'primario' : 'testoTenue'}>{stato.testo}</Testo>
            </View>
          </View>
          {sfidato !== id ? <Bottone testo="Sfida" icona="target" disabled={occupato} onPress={() => scegli(id)} /> : <>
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
  </>;
}

/** Aggiunta con il codice e richieste ancora aperte. */
function Inviti({ utente, amici, occupato, esegui }: Comune) {
  const [codice, scrivi] = useState('');
  return <>
    <Testo variante="etichetta">Invita un amico</Testo>
    <Card>
      <Campo titolo="Codice amico" autoCapitalize="characters" value={codice} maxLength={12} onChangeText={scrivi} />
      <Bottone testo="Invia richiesta" icona="user-plus" disabled={occupato || !/^[a-f0-9]{12}$/i.test(codice.trim())}
        onPress={async () => {
          if (await esegui(() => operazione('dc_aggiungi', { codice_amico: codice.trim() }))) scrivi('');
        }} />
    </Card>
    {amici.filter((a) => !a.accettata).map((a) => {
      const ricevuta = a.a === utente;
      return (
        <Card key={a.id}>
          <Testo variante="sottotitolo">{a.nome}</Testo>
          {ricevuta ? <Bottone testo="Accetta amicizia" disabled={occupato}
            onPress={() => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: true }))} /> : <Testo>Richiesta inviata</Testo>}
          <Bottone variante="neutro" testo={ricevuta ? 'Rifiuta richiesta' : 'Annulla richiesta'} disabled={occupato}
            onPress={() => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: false }))} />
        </Card>
      );
    })}
  </>;
}

/** Togliere un amico chiede conferma: per tornare amici serve una richiesta nuova. */
function Rimozioni({ amici, occupato, esegui }: Comune) {
  const [scelto, scegli] = useState('');
  return amici.filter((a) => a.accettata).map((a) => scelto === a.id ? (
    <Card key={a.id}>
      <Testo>Togliere {a.nome} dagli amici?</Testo>
      <Bottone testo="Sì, rimuovi" disabled={occupato} onPress={() => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: false }))} />
      <Bottone testo="Annulla" variante="neutro" onPress={() => scegli('')} />
    </Card>
  ) : <Bottone key={a.id} variante="neutro" testo={`Rimuovi ${a.nome}`} disabled={occupato} onPress={() => scegli(a.id)} />);
}

const stili = StyleSheet.create({
  stato: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s },
  schede: { flexDirection: 'row', backgroundColor: colori.superficie, borderRadius: raggio.bottone, padding: spazi.xs },
  linguetta: { flex: 1, flexDirection: 'row', gap: spazi.s, minHeight: misure.tocco, alignItems: 'center', justifyContent: 'center', borderRadius: raggio.bottone },
  attiva: { backgroundColor: colori.primario },
  numero: { backgroundColor: colori.rosso, borderRadius: raggio.bottone, minWidth: 24, paddingHorizontal: spazi.xs, alignItems: 'center' },
  amico: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  pallino: { width: 14, height: 14, borderRadius: 7 },
});
