import { Link } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { client } from '@/online/client';
import { useSessione } from '@/online/useSessione';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori } from '@/ui/tema';
import { SezioneStatistiche } from './Sezione';

const parti = ['Online', 'Sul telefono'] as const;
type Parte = typeof parti[number];

/** Le statistiche aperte dalla Home: online se si è entrati, altrimenti quelle del telefono. */
export default function StatisticheSchermata() {
  const sessione = useSessione();
  const [scelta, scegli] = useState<Parte>();
  const inAttesa = !!client && sessione === undefined;
  const parte = scelta ?? (sessione || inAttesa ? 'Online' : 'Sul telefono');
  return (
    <Schermata>
      <Linguette opzioni={parti} valore={parte} scegli={scegli} />
      {parte === 'Sul telefono' ? <SezioneStatistiche key="telefono" origine="telefono" />
        : inAttesa ? <ActivityIndicator color={colori.primarioVivo} />
          : sessione ? <SezioneStatistiche key={sessione.user.id} origine="online" utente={sessione.user.id} />
            : <Card>
              <Testo variante="sottotitolo">Classifica del gruppo</Testo>
              <Testo colore="testoTenue">Entra con il tuo account online per vedere le sfide e i numeri di tutti.</Testo>
              <Link href="/online" asChild><Bottone testo="Vai a Online" icona="wifi" /></Link>
            </Card>}
    </Schermata>
  );
}
