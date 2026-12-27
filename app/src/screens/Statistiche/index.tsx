import { Link } from 'expo-router';
import { elencoGiocatori, elencoPartite } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { Azzera } from './Azzera';
import { partecipanti } from './filtri';
import { Pannello } from './Pannello';

async function leggi() {
  const [profili, partite] = await Promise.all([elencoGiocatori(), elencoPartite()]);
  return { partite, nomi: partecipanti(profili, partite) };
}

export default function StatisticheSchermata() {
  const { dati, aggiorna, stato } = useArchivio(leggi);
  return (
    <Schermata>
      {stato}
      {dati && (dati.nomi.size ? <Pannello {...dati} titoloClassifica="Classifica locale" vuoto={<Invito />} /> : <Invito />)}
      {!!dati?.partite.length && <Azzera partite={dati.partite} onAzzerate={aggiorna} />}
    </Schermata>
  );
}

function Invito() {
  return (
    <Card>
      <Testo variante="sottotitolo">Nessuna partita conclusa</Testo>
      <Testo colore="testoTenue">Completa la prima partita per vedere le tue statistiche.</Testo>
      <Link href="/sfida-locale" asChild><Bottone testo="Sfida locale" icona="play" /></Link>
    </Card>
  );
}
