import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import type { Session } from '@supabase/supabase-js';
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

function Accesso() {
  const [nuovo, registra] = useState(false);
  const [email, indirizzo] = useState('');
  const [password, segreto] = useState('');
  const [avviso, mostra] = useState('');
  const [attesa, attendi] = useState(false);

  async function entra() {
    attendi(true);
    mostra('');
    try {
      const credenziali = { email: email.trim(), password };
      const auth = client!.auth;
      const { data, error } = nuovo ? await auth.signUp(credenziali) : await auth.signInWithPassword(credenziali);
      if (error) {
        mostra(error.code === 'email_address_not_authorized' ? 'Il servizio e-mail di prova accetta solo indirizzi del team. Contatta chi gestisce la sala.' : error.status === 429 ? 'Troppi tentativi. Riprova più tardi.' :
          nuovo ? 'Registrazione non riuscita. Verifica e-mail e password.' : 'Controlla le credenziali e la conferma dell’e-mail.');
      } else if (nuovo && !data.session) {
        registra(false);
        segreto('');
        mostra('Controlla la posta. Conferma l’e-mail dal link, poi torna qui per accedere.');
      }
    } catch {
      mostra('Servizio non raggiungibile. Riprova.');
    } finally {
      attendi(false);
    }
  }

  return (
    <>
      <Testo variante="etichetta" colore="secondario">Double out · 1 contro 1</Testo>
      <Testo variante="titolo">Sfida un amico</Testo>
      <Testo colore="testoTenue">Invita un amico con il suo codice e giocate a distanza. Solo le partite online vengono salvate nel cloud.</Testo>
      <Card>
        <Testo variante="sottotitolo">{nuovo ? 'Crea account' : 'Accedi'}</Testo>
        <Campo titolo="E-mail" keyboardType="email-address" autoComplete="email" value={email} onChangeText={indirizzo} />
        <Campo titolo="Password" secureTextEntry autoComplete={nuovo ? 'new-password' : 'current-password'}
          placeholder={nuovo ? 'Almeno 8 caratteri' : 'Password'} value={password} onChangeText={segreto} />
        {!!avviso && <Testo accessibilityRole="alert">{avviso}</Testo>}
        <Bottone testo={nuovo ? 'Registrati' : 'Entra'} disabled={attesa || !email.trim() || password.length < (nuovo ? 8 : 1)} onPress={entra} />
        <Bottone variante="neutro" testo={nuovo ? 'Ho già un account' : 'Crea account'} disabled={attesa}
          onPress={() => { registra(!nuovo); mostra(''); segreto(''); }} />
      </Card>
    </>
  );
}
