import type { Stanza } from '../../../../online/gioco';
import { rivincita } from './rivincita';
import { Archivio } from './Archivio';
import { Bilancio } from './Bilancio';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { client, invia, operazione } from '@/online/client';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { Campo } from './Campo';
import { Duello } from './Duello';

export function Sala({ utente }: { utente: string }) {
  const [stanza, apri] = useState('');
  const [storico, mostraStorico] = useState(false);
  const { dati, live, errore, aggiorna } = useSincronizzazione(stanza);
  const [nome, rinomina] = useState('');
  const [codice, scrivi] = useState('');
  const [sfidato, scegli] = useState('');
  const [punti, imposta] = useState(501);
  const [leg, cambiaLeg] = useState(1);
  const [set, cambiaSet] = useState(1);
  const [attesa, attendi] = useState(false);
  const blocco = useRef(false);
  const [avviso, segnala] = useState('');

  async function esegui(azione: () => Promise<void>) {
    if (blocco.current) return;
    blocco.current = true;
    attendi(true);
    segnala('');
    try {
      await azione();
    } catch (e) {
      segnala(e instanceof Error ? e.message : 'Operazione non riuscita');
    } finally {
      aggiorna();
      blocco.current = false;
      attendi(false);
    }
  }

  const scelta = dati?.stanze.find((s) => s.id === stanza);
  const stato = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spazi.s }}>
        <Testo variante="etichetta" colore={errore ? 'primario' : 'secondario'}>
          {errore ? 'Riconnessione…' : live ? 'In diretta' : 'Sincronizzazione'}
        </Testo>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={aggiorna}><Testo colore="primario">Aggiorna</Testo></Pressable>
      </View>
      {!!avviso && <Testo accessibilityRole="alert">{avviso}</Testo>}
      {errore && <Testo>Connessione interrotta. I dati potrebbero essere incompleti.</Testo>}
    </>
  );

  const profilo = dati?.profilo;
  const amici = dati?.amici ?? [];
  const stanze = dati?.stanze ?? [];
  const altro = (a: { da: string; a: string }) => a.da === utente ? a.a : a.da;
  const avversario = amici.find((a) => altro(a) === sfidato && a.accettata);
  const occupato = attesa || errore;
  const attive = stanze.filter((s) => s.fase === 'invito' || s.fase === 'in_corso');

  function entra(id: string) {
    mostraStorico(false);
    segnala('');
    apri(id);
  }

  function schedaStanza(s: Stanza) {
    const mio = s.host === utente;
    const id = mio ? s.ospite : s.host;
    const rivale = s.partita?.giocatori.find((g) => g.id === id)?.nome ?? amici.find((a) => altro(a) === id)?.nome;
    return (
      <Card key={s.id}>
        <Testo variante="sottotitolo">{rivale} · {s.punti}</Testo>
        <Testo>Primo a {s.leg} leg · {s.set_vittoria} set</Testo>
        {s.fase === 'invito' ? <>
          {mio ? <Testo>In attesa di risposta</Testo> :
            <Bottone testo="Accetta sfida" disabled={occupato} onPress={() => esegui(async () => {
              await invia({ id: s.id, revisione: s.revisione, azione: 'accetta' });
              entra(s.id);
            })} />}
          <Bottone testo={mio ? 'Annulla invito' : 'Rifiuta'} variante="neutro" disabled={occupato}
            onPress={() => esegui(() => invia({ id: s.id, revisione: s.revisione, azione: 'lascia' }))} />
        </> : <Bottone testo="Entra in partita" icona="play" onPress={() => entra(s.id)} />}
      </Card>
    );
  }

  function azioneRivincita(fine: Stanza) {
    const proposta = rivincita(fine, utente, amici, attive);
    if (!proposta) return null;
    if (proposta.tipo === 'stanza') return schedaStanza(proposta.stanza);
    return (
      <Card>
        <Testo variante="sottotitolo">Rivincita con {proposta.nome}</Testo>
        <Testo>{fine.punti} · Primo a {fine.leg} leg e {fine.set_vittoria} set · Inizi tu</Testo>
        <Bottone testo="Invita alla rivincita" disabled={occupato}
          onPress={() => esegui(() => operazione('dc_invita', proposta.parametri))} />
      </Card>
    );
  }

  if (scelta?.partita) return (
    <>
      {stato}
      <Duello key={scelta.id + ':' + scelta.revisione} stanza={scelta} utente={utente}
        disabilitato={attesa || errore} invio={(c) => esegui(() => invia(c))} />
      {azioneRivincita(scelta)}
      <Bottone testo="Torna alle stanze" variante="neutro" onPress={() => { apri(''); segnala(''); }} />
    </>
  );

  if (storico) return <>
    {stato}
    <Archivio utente={utente} azioneRivincita={azioneRivincita} chiudi={() => mostraStorico(false)} />
  </>;
  return (
    <>
      {stato}
      {!dati && !errore && <ActivityIndicator />}
      {dati && !profilo && <Card>
        <Testo variante="sottotitolo">Profilo online</Testo>
        <Campo titolo="Nome visibile agli amici" value={nome} maxLength={28} onChangeText={rinomina} />
        <Bottone testo="Crea profilo" disabled={!nome.trim() || occupato} onPress={() =>
          esegui(() => operazione('dc_profilo', { nickname: nome.trim() }))} />
      </Card>}
      {profilo && <>
        <Card>
          <Testo variante="sottotitolo">{profilo.nome}</Testo>
          <Testo variante="nota" colore="testoTenue">Il tuo codice amico · tieni premuto per copiarlo</Testo>
          <Testo selectable variante="sottotitolo" colore="primario">{profilo.codice}</Testo>
        </Card>
        <Bilancio utente={utente} />
        <Bottone variante="neutro" testo="Storico online" onPress={() => mostraStorico(true)} />
        {!!attive.length && <Testo variante="etichetta">Stanze private</Testo>}
        {attive.map(schedaStanza)}
        <Testo variante="etichetta">Amici e richieste</Testo>
        <Card>
          <Campo titolo="Codice amico" autoCapitalize="characters" value={codice} maxLength={12} onChangeText={scrivi} />
          <Bottone testo="Invia richiesta" icona="user-plus" disabled={occupato || !/^[a-f0-9]{12}$/i.test(codice.trim())}
            onPress={() => esegui(async () => {
              await operazione('dc_aggiungi', { codice_amico: codice.trim() });
              scrivi('');
            })} />
        </Card>
        {amici.map((a) => (
          <Card key={a.id}>
            <Testo variante="sottotitolo">{a.nome}</Testo>
            {a.accettata ? <Bottone testo="Sfida" icona="target" disabled={occupato} onPress={() => scegli(altro(a))} /> :
              a.a === utente ? <Bottone testo="Accetta amicizia" disabled={occupato} onPress={() =>
                esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: true }))} /> : <Testo>Richiesta inviata</Testo>}
            <Bottone variante="neutro" testo={a.accettata ? 'Rimuovi amico' : a.a === utente ? 'Rifiuta richiesta' : 'Annulla richiesta'}
              disabled={occupato} onPress={() => esegui(() => operazione('dc_rispondi', { richiesta: a.id, accetta: false }))} />
            {avversario?.id === a.id && <>
              <Scelta<number> titolo="Double out · inizi tu" opzioni={[501, 301, 170]} valore={punti} scegli={imposta} />
              <Scelta<number> titolo="Leg da vincere" opzioni={[1, 2, 3, 4, 5]} valore={leg} scegli={cambiaLeg} />
              <Scelta<number> titolo="Set da vincere" opzioni={[1, 2, 3]} valore={set} scegli={cambiaSet} />
              <Bottone testo="Invita in stanza" disabled={occupato} onPress={() => esegui(async () => {
                await operazione('dc_invita', { amico: sfidato, punteggio: punti, numero_leg: leg, numero_set: set });
                scegli('');
              })} />
              <Bottone testo="Annulla" variante="neutro" onPress={() => scegli('')} />
            </>}
          </Card>
        ))}

      </>}
      <Bottone testo="Esci dall’account" variante="neutro" disabled={attesa} onPress={async () => {
        const { error } = await client!.auth.signOut({ scope: 'local' });
        if (error) segnala('Uscita non riuscita.');
      }} />
    </>
  );
}
