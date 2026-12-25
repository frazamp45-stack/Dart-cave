import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { isAuthError, type Session } from '@supabase/supabase-js';
import { client } from '@/online/client';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { Schermata } from '@/ui/Schermata';
import { Campo } from './Campo';
import { Sala } from './Sala';

export default function Online() {
  const [sessione, aggiorna] = useState<Session | null>();
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, session) => aggiorna(session));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <Schermata>
      {!client ? <Card>
        <Testo variante="sottotitolo">Online da configurare</Testo>
        <Testo>Questa installazione non è collegata a Supabase. Le partite locali restano disponibili.</Testo>
      </Card> : sessione === undefined ? <ActivityIndicator /> : sessione
        ? <Sala key={sessione.user.id} utente={sessione.user.id} /> : <Accesso />}
    </Schermata>
  );
}

const options = { emailRedirectTo: 'dartcave://online' };

type Passo = 'accesso' | 'registrazione' | 'conferma';

function Accesso() {
  const [passo, cambia] = useState<Passo>('accesso');
  const [email, indirizzo] = useState('');
  const [password, segreto] = useState('');
  const [codice, scrivi] = useState('');
  const [avviso, mostra] = useState('');
  const [attesa, attendi] = useState(false);
  const blocco = useRef(false);
  const nuovo = passo === 'registrazione';
  const conferma = passo === 'conferma';
  const destinatario = email.trim();

  function vai(a: Passo) {
    cambia(a);
    segreto('');
    scrivi('');
    mostra('');
  }

  async function entra(ripeti = false) {
    if (blocco.current) return;
    blocco.current = true;
    attendi(true);
    mostra('');
    try {
      const auth = client!.auth;
      const credenziali = { email: destinatario, password };
      if (ripeti) {
        const { error } = await auth.resend({ type: 'signup', email: destinatario, options });
        if (error) throw error;
        scrivi('');
        mostra('Controlla la posta e usa l’ultima e-mail ricevuta.');
      } else if (conferma) {
        const { error } = await auth.verifyOtp({ email: destinatario, token: codice, type: 'email' });
        if (error) throw error;
      } else if (nuovo) {
        const { data, error } = await auth.signUp({ ...credenziali, options });
        if (error) throw error;
        if (!data.session) vai('conferma');
      } else {
        const { error } = await auth.signInWithPassword(credenziali);
        if (error?.code === 'email_not_confirmed') {
          vai('conferma');
          mostra('Se non hai un codice recente, richiedine uno nuovo.');
        } else if (error) throw error;
      }
    } catch (e) {
      if (!isAuthError(e) || !e.status || e.status >= 500) mostra('Servizio non disponibile. Riprova tra poco.');
      else if (e.status === 429) mostra('Troppi tentativi. Attendi prima di riprovare.');
      else if (ripeti) mostra('Invio non riuscito. Verifica l’indirizzo o riprova più tardi.');
      else if (conferma) mostra('Codice errato o scaduto. Usa l’ultimo ricevuto o richiedine uno nuovo.');
      else mostra(nuovo ? 'Registrazione non riuscita. Verifica e-mail e password.' : 'Controlla e-mail e password.');
    } finally {
      blocco.current = false;
      attendi(false);
    }
  }

  return (
    <>
      <Testo variante="etichetta" colore="secondario">Double out · 1 contro 1</Testo>
      <Testo variante="titolo">Sfida un amico</Testo>
      {!conferma && <Testo colore="testoTenue">Invita un amico con il suo codice e giocate a distanza. Solo le partite online vengono salvate nel cloud.</Testo>}
      <Card>
        <Testo variante="sottotitolo">{conferma ? 'Conferma e-mail' : nuovo ? 'Crea account' : 'Accedi'}</Testo>
        {conferma ? <>
          <Testo>Controlla la posta di {destinatario}. Inserisci il codice qui sotto. Se ricevi un link, aprilo e poi torna all’accesso per entrare con la password.</Testo>
          <Campo titolo="Codice di conferma" keyboardType="number-pad" autoComplete="one-time-code"
            maxLength={10} value={codice} editable={!attesa} onChangeText={(v) => scrivi(v.replace(/\D/g, ''))} />
        </> : <>
          <Campo titolo="E-mail" keyboardType="email-address" autoComplete="email" editable={!attesa} value={email} onChangeText={indirizzo} />
          <Campo titolo="Password" secureTextEntry autoComplete={nuovo ? 'new-password' : 'current-password'}
            placeholder={nuovo ? 'Almeno 8 caratteri' : 'Password'} editable={!attesa} value={password} onChangeText={segreto} />
        </>}
        {!!avviso && <Testo accessibilityRole="alert">{avviso}</Testo>}
        <Bottone testo={conferma ? 'Conferma ed entra' : nuovo ? 'Registrati' : 'Entra'}
          disabled={attesa || !destinatario || (conferma ? codice.length < 6 : password.length < (nuovo ? 8 : 1))}
          onPress={() => entra()} />
        {conferma && <Bottone variante="neutro" testo="Invia di nuovo l’e-mail" disabled={attesa} onPress={() => entra(true)} />}
        <Bottone variante="neutro" testo={conferma ? 'Torna all’accesso' : nuovo ? 'Ho già un account' : 'Crea account'}
          disabled={attesa} onPress={() => vai(passo === 'accesso' ? 'registrazione' : 'accesso')} />
      </Card>
    </>
  );
}
