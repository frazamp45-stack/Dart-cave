import * as Updates from 'expo-updates';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { AggiornamentoPronto } from '@/ui/AggiornamentoPronto';
import { VERSIONE } from '@/versione';

export default function Aggiornamenti() {
  const [avviso, mostra] = useState('');
  const [attesa, attendi] = useState(false);
  const occupato = useRef(false);
  const abilitati = Platform.OS !== 'web' && Updates.isEnabled;

  async function verifica() {
    if (!abilitati || occupato.current) return;
    occupato.current = true;
    attendi(true);
    mostra('');
    try {
      const risultato = await Updates.checkForUpdateAsync();
      if (!risultato.isAvailable && !risultato.isRollBackToEmbedded) {
        mostra(`Hai già l’ultima versione, la ${VERSIONE}.`);
        return;
      }
      const scaricato = await Updates.fetchUpdateAsync();
      mostra(scaricato.isNew || scaricato.isRollBackToEmbedded
        ? 'Pronto. Tocca «Riavvia e aggiorna».'
        : 'Nessun nuovo aggiornamento da scaricare.');
    } catch {
      mostra('Impossibile controllare gli aggiornamenti. Puoi continuare a giocare e riprovare quando hai rete.');
    } finally {
      occupato.current = false;
      attendi(false);
    }
  }

  return (
    <Schermata>
      <AggiornamentoPronto />
      <Card>
        <Testo variante="sottotitolo">Aggiornamenti</Testo>
        <Testo>Versione {VERSIONE}</Testo>
        {abilitati ? <>
          <Testo>Canale {Updates.channel ?? '—'}</Testo>
          <Testo selectable>Runtime {Updates.runtimeVersion ?? '—'}</Testo>
          <Testo selectable>{Updates.isEmbeddedLaunch ? 'Versione inclusa nell’installazione' :
            'Aggiornamento ' + (Updates.updateId ?? '—')}</Testo>
          <Bottone testo={attesa ? 'Verifica in corso…' : 'Verifica aggiornamenti'} disabled={attesa} onPress={verifica} />
          {!!avviso && <Testo accessibilityLiveRegion="polite">{avviso}</Testo>}
        </> : <Testo>Gli aggiornamenti OTA sono disponibili nelle build collegate a Expo.</Testo>}
      </Card>
    </Schermata>
  );
}
