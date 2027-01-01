import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { sfideGiaLette } from '@/online/gruppo';
import { useSessione } from '@/online/useSessione';
import { caricaPartita } from '@/storage';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { Riepilogo } from '../FinePartita/Riepilogo';

/** Una partita già giocata, aperta dallo Storico. Si guarda e basta: correggere si può solo appena finita. */
export default function PartitaSchermata() {
  const { id, origine } = useLocalSearchParams<{ id: string; origine?: string }>();
  const utente = useSessione()?.user.id;
  const leggi = useCallback(async () => {
    if (origine !== 'online') return (await caricaPartita(id)) ?? null;
    return utente ? (await sfideGiaLette(utente)).partite.find((p) => p.id === id) ?? null : null;
  }, [id, origine, utente]);
  const { dati: p, stato } = useArchivio(leggi);
  const quando = p && new Date(p.creataIl).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <Schermata>
      <Intestazione titolo="Partita" sotto={quando ? `${quando} · ${p.impostazioni.punteggioIniziale}` : undefined} />
      {stato}
      {p === null && <Testo colore="testoTenue">Partita non trovata</Testo>}
      {p && <Riepilogo partita={p} />}
    </Schermata>
  );
}
