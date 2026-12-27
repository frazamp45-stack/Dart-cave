import { useCallback } from 'react';
import { sfideDelGruppo } from '@/online/gruppo';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { partecipanti } from '../Statistiche/filtri';
import { Pannello } from '../Statistiche/Pannello';
import { Confronto } from './Confronto';

/** Le statistiche delle sfide online di tutto il gruppo: si parte dalle proprie, poi classifica e amici. */
export function StatisticheOnline({ utente, nome, chiudi }: { utente: string; nome: string; chiudi: () => void }) {
  const leggi = useCallback(async () => {
    const { partite, delGruppo } = await sfideDelGruppo(utente);
    // Con le più recenti davanti, di ognuno vale l'ultimo nome usato.
    return { partite, delGruppo, nomi: partecipanti([{ id: utente, nome }], partite) };
  }, [utente, nome]);
  const { dati, aggiorna, stato } = useArchivio(leggi);
  return <>
    <Intestazione titolo="Statistiche online" onIndietro={chiudi} />
    {stato}
    {dati && !dati.delGruppo && <Card>
      <Testo variante="sottotitolo">Solo le tue sfide</Testo>
      <Testo colore="testoTenue">Quelle tra i tuoi amici compaiono quando il server viene aggiornato.</Testo>
    </Card>}
    {dati && <Pannello partite={dati.partite} nomi={dati.nomi} io={utente} titoloClassifica="Classifica del gruppo"
      vuoto={<Testo>Nessuna sfida online conclusa.</Testo>}
      sotto={(partite, id) => <Confronto key={id} partite={partite} id={id} nome={id === utente ? 'Tu' : dati.nomi.get(id)!} />} />}
    {dati && <Bottone variante="neutro" icona="refresh-cw" testo="Aggiorna statistiche" onPress={aggiorna} />}
  </>;
}
