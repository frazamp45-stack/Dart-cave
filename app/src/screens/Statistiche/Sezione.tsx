import { Link } from 'expo-router';
import { useCallback } from 'react';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { Azzera } from './Azzera';
import { Classifica } from './Classifica';
import { leggiDati, type Origine } from './dati';

/** Classifica e numeri di tutti. È la stessa in Statistiche e nella scheda Statistiche di Online. */
export function SezioneStatistiche({ origine, utente }: { origine: Origine; utente?: string }) {
  const leggi = useCallback(() => leggiDati(origine, utente), [origine, utente]);
  const { dati, aggiorna, stato } = useArchivio(leggi);
  const online = origine === 'online';
  return (
    <>
      {stato}
      {dati?.soloMie && <Card>
        <Testo variante="sottotitolo">Solo le tue sfide</Testo>
        <Testo colore="testoTenue">Quelle tra i tuoi amici compaiono quando il server viene aggiornato.</Testo>
      </Card>}
      {dati && (dati.partite.some((p) => p.stato === 'finita') ? <Classifica dati={dati} origine={origine} io={online ? utente : undefined} /> : (
        <Card>
          <Testo variante="sottotitolo">Nessuna partita conclusa</Testo>
          <Testo colore="testoTenue">{online ? 'Finisci una sfida online per vedere la classifica del gruppo.' : 'Completa la prima partita per vedere le tue statistiche.'}</Testo>
          {!online && <Link href="/sfida-locale" asChild><Bottone testo="Sfida locale" icona="play" /></Link>}
        </Card>
      ))}
      {!online && !!dati?.partite.length && <Azzera partite={dati.partite} onAzzerate={aggiorna} />}
    </>
  );
}
