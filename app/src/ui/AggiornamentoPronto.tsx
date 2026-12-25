import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Platform } from 'react-native';
import { Bottone } from './Bottone';
import { Card } from './Card';
import { Testo } from './Testo';

/** Avviso in Home quando la versione nuova è già scaricata: basta riavviare. */
export const AggiornamentoPronto = Platform.OS === 'web' ? () => null : Avviso;

function Avviso() {
  const { isUpdatePending } = Updates.useUpdates();
  const [errore, segnala] = useState(false);
  if (!isUpdatePending) return null;
  return (
    <Card>
      <Testo variante="sottotitolo">Nuova versione pronta</Testo>
      <Testo>{errore ? 'Riavvio non riuscito. Chiudi e riapri l’app.' : 'È già scaricata. Le partite salvate restano.'}</Testo>
      <Bottone testo="Riavvia e aggiorna" icona="refresh-cw" onPress={() => Updates.reloadAsync().catch(() => segnala(true))} />
    </Card>
  );
}
