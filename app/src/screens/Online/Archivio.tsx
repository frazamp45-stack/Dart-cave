import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import type { Stanza } from '../../../../online/gioco';
import { client } from '@/online/client';
import { Bottone } from '@/ui/Bottone';
import { CardAzione } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Gruppo } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori } from '@/ui/tema';
import { dimensione, filtri, pagina, sintesi, type Cursore, type Filtro } from './pagine';
import { Riepilogo } from '../FinePartita/Riepilogo';

async function carica(utente: string, filtro: Filtro, dopo?: Cursore) {
  const q = client!.from('dc_stanze').select('*').not('partita', 'is', null)
    .or('host.eq.' + utente + ',ospite.eq.' + utente)
    .order('aggiornata', { ascending: false }).order('id', { ascending: false })
    .limit(dimensione + 1);
  if (filtro === 'Tutte') q.in('fase', ['finita', 'abbandonata']);
  else if (filtro === 'Abbandonate') q.eq('fase', 'abbandonata');
  else {
    q.eq('fase', 'finita');
    if (filtro === 'Vinte') q.eq('partita->>vincitoreId', utente);
    else q.neq('partita->>vincitoreId', utente);
  }
  // Anche con due sfide terminate nello stesso istante il cursore resta univoco.
  if (dopo) q.or(`aggiornata.lt.${dopo.aggiornata},and(aggiornata.eq.${dopo.aggiornata},id.lt.${dopo.id})`);
  const { data, error } = await q;
  if (error) throw error;
  return pagina(data as Stanza[]);
}

type Props = { utente: string; chiudi: () => void; azioneRivincita: (stanza: Stanza) => ReactNode };

export function Archivio({ utente, chiudi, azioneRivincita }: Props) {
  const [filtro, filtra] = useState<Filtro>('Tutte');
  const [passi, naviga] = useState<Cursore[]>([]);
  const [scelta, apri] = useState<Stanza>();
  const [dati, mostra] = useState<ReturnType<typeof pagina> | null>();

  useEffect(() => {
    let attivo = true;
    carica(utente, filtro, passi.at(-1)).then(
      risultato => { if (attivo) mostra(risultato); },
      () => { if (attivo) mostra(null); },
    );
    return () => { attivo = false; };
  }, [utente, filtro, passi]);

  function cambia(nuovi: Cursore[]) {
    mostra(undefined);
    naviga(nuovi);
  }

  if (scelta) return <>
    <Intestazione titolo="Riepilogo" onIndietro={() => apri(undefined)} />
    <Riepilogo partita={scelta.partita!} />
    {azioneRivincita(scelta)}
  </>;

  return <>
    <Intestazione titolo="Storico online" onIndietro={chiudi} />
    <Scelta<Filtro> titolo="Risultato" opzioni={filtri} valore={filtro} scegli={v => { filtra(v); cambia([]); }} />
    {dati === undefined ? <ActivityIndicator color={colori.primarioVivo} /> : dati === null ? <>
      <Testo accessibilityRole="alert" colore="pericolo">Storico non disponibile.</Testo>
      <Bottone testo="Riprova" onPress={() => cambia([...passi])} />
    </> : <Gruppo titolo={`Pagina ${passi.length + 1} · Dalla più recente`}>
      {!dati.partite.length ? <Testo>Nessuna sfida con questo risultato.</Testo> :
        dati.partite.map(s => {
          const { esito, rivale } = sintesi(s, utente);
          return <CardAzione key={s.id} titolo={rivale} onPress={() => apri(s)}
            descrizione={`${esito} · ${s.punti} · ${new Date(s.aggiornata).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}`} />;
        })}
    </Gruppo>}
    {dati?.dopo && <Bottone variante="neutro" testo="Sfide precedenti" onPress={() => cambia([...passi, dati.dopo!])} />}
    {!!passi.length && <Bottone variante="neutro" testo="Sfide più recenti" onPress={() => cambia(passi.slice(0, -1))} />}
  </>;
}
