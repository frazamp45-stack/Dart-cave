import { partiteFiltrate } from '@dartcave/stats';
import { Link } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { client } from '@/online/client';
import { useSessione } from '@/online/useSessione';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { Accesso } from './Accesso';
import { Azzera } from './Azzera';
import { leggiAltrove, leggiDati } from './dati';
import type { Periodo } from './filtri';
import { Numeri, useVista } from './Numeri';
import { usePeriodo } from './usePeriodo';

const parti = ['Online', 'Locale', 'Bot'] as const;
type Parte = typeof parti[number];

/** I numeri di chi usa l'app, divisi per dove ha giocato. La classifica è un'altra schermata. */
export default function StatisticheSchermata() {
  const sessione = useSessione();
  const [scelta, scegli] = useState<Parte>();
  const [periodo, scegliPeriodo] = usePeriodo('statistiche', 'sempre');
  // Finché non si sa se si è entrati, si aspetta sulla scheda Online.
  const parte = scelta ?? (sessione || (client && sessione === undefined) ? 'Online' : 'Locale');
  const vista = useVista();
  const comune = { parte, scegliPeriodo, vista };
  return (
    <Schermata>
      <Linguette opzioni={parti} valore={parte} scegli={scegli} />
      {!periodo ? <ActivityIndicator color={colori.primarioVivo} />
        : parte === 'Online'
          ? <Accesso titolo="Le tue sfide online">{(utente) => <Sezione key={utente} {...comune} periodo={periodo} utente={utente} />}</Accesso>
          : <Sezione key={parte} {...comune} periodo={periodo} utente={sessione?.user.id} />}
    </Schermata>
  );
}

const vuote = {
  Online: { testo: 'Finisci una sfida online per vedere i tuoi numeri.', href: '/online', bottone: 'Sfida online', icona: 'wifi' },
  Locale: { testo: 'Finisci una partita con un amico su questo telefono per vedere i tuoi numeri.', href: '/nuova-partita', bottone: 'Sfida locale', icona: 'target' },
  Bot: { testo: 'Finisci una partita contro un bot per vedere i tuoi numeri.', href: '/sfida-bot', bottone: 'Sfida un bot', icona: 'cpu' },
} as const;

function Sezione({ parte, utente, periodo, scegliPeriodo, vista }: {
  parte: Parte; utente?: string; periodo: Periodo; scegliPeriodo: (p: Periodo) => void; vista: ReturnType<typeof useVista>;
}) {
  const origine = parte === 'Online' ? 'online' : 'telefono';
  const avversari = parte === 'Bot' ? 'bot' : 'persone';
  const leggi = useCallback(() => leggiDati(origine, utente), [origine, utente]);
  const { dati, aggiorna, stato } = useArchivio(leggi);
  // Il totale con chi si sfida anche dall'altra parte. Se non si legge, non si scrive.
  const leggiAltre = useCallback(() => (parte === 'Bot' ? Promise.resolve([]) : leggiAltrove(origine, utente).catch(() => [])), [parte, origine, utente]);
  const { dati: altrove } = useArchivio(leggiAltre);
  const [scelto, scegli] = useState<string>();

  // Chi usa l'app è il primo, poi gli altri che qui hanno giocato.
  const giocatori = useMemo(() => {
    if (!dati) return [];
    const nome = (id: string) => dati.nomi.get(id)!;
    const conPartite = [...dati.nomi.keys()].filter((id) => partiteFiltrate(dati.partite, id, { avversari }).length);
    // Chi usa l'app c'è anche senza partite: non si aprono i numeri di un altro.
    if (conPartite.length && dati.io && dati.nomi.has(dati.io)) conPartite.push(dati.io);
    return [...new Set(conPartite)]
      .sort((a, b) => Number(b === dati.io) - Number(a === dati.io) || nome(a).localeCompare(nome(b)));
  }, [dati, avversari]);
  const id = giocatori.find((g) => g === scelto) ?? giocatori[0];
  const vuota = vuote[parte];

  return (
    <>
      {stato}
      {dati && (id
        ? <Numeri dati={dati} id={id} origine={origine} avversari={avversari} periodo={periodo} scegliPeriodo={scegliPeriodo}
          vista={vista} altrove={id === dati.io ? altrove : undefined} giocatori={giocatori} scegliGiocatore={scegli} />
        : <Card>
          <Testo variante="sottotitolo">Nessuna partita conclusa</Testo>
          <Testo colore="testoTenue">{vuota.testo}</Testo>
          <Link href={vuota.href} asChild><Bottone testo={vuota.bottone} icona={vuota.icona} /></Link>
        </Card>)}
      {parte === 'Locale' && !!dati?.partite.length && <Azzera partite={dati.partite} onAzzerate={aggiorna} />}
    </>
  );
}
