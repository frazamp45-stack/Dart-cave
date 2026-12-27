import Feather from '@expo/vector-icons/Feather';
import type { Giocatore } from '@dartcave/core';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { client } from '@/online/client';
import { giocatoreNuovo } from '@/profilo';
import { scegliMio } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori } from '@/ui/tema';
import { ModuloGiocatore } from './ModuloGiocatore';

/** «Chi sei?»: la prima volta ci si arriva dalla Home, poi con «Non sei tu?» si cambia giocatore. */
export function ChiSei({ giocatori, fatto, annulla }: { giocatori: Giocatore[]; fatto: () => Promise<void>; annulla?: () => void }) {
  const [scelto, scegli] = useState(giocatori.find((g) => g.mio)?.id);
  const [nuovo, crea] = useState<Giocatore>();
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);
  const blocco = useRef(false);
  const io = giocatori.find((g) => g.id === scelto);

  async function conferma(g: Giocatore) {
    await scegliMio({ ...g, mio: g.mio ?? {} });
    await fatto();
  }

  if (nuovo) return <ModuloGiocatore key="nuovo" titolo="Il tuo profilo" iniziale={nuovo} chiudi={() => crea(undefined)} salva={conferma} />;

  return (
    <>
      <Intestazione titolo="Chi sei?" onIndietro={annulla} senzaIndietro={!annulla} />
      <Schermata azioni={<>
        {errore && <Testo accessibilityRole="alert" colore="pericolo">Non sono riuscito a salvare. Riprova.</Testo>}
        {giocatori.length > 0 && <Bottone testo={io ? `Sono ${io.nome}` : 'Scegli il tuo giocatore'} icona="check" disabled={!io || attesa} onPress={async () => {
          if (blocco.current) return;
          blocco.current = true;
          attendi(true);
          segnala(false);
          await conferma(io!).catch(() => segnala(true));
          blocco.current = false;
          attendi(false);
        }} />}
        <Bottone testo={giocatori.length ? 'Non ci sono, creane uno nuovo' : 'Crea il tuo profilo'} icona="user-plus"
          variante={giocatori.length ? 'neutro' : 'primario'} disabled={attesa} onPress={() => crea(giocatoreNuovo(giocatori))} />
      </>}>
        <Testo colore="testoTenue">
          {giocatori.length ? 'Scegli il tuo giocatore: partite e statistiche restano sue, e l’app ti riconosce ovunque.'
            : 'Nome, soprannome e colore: li scegli una volta e valgono in tutta l’app.'}
        </Testo>
        {giocatori.length > 0 && <Gruppo titolo="Giocatori su questo telefono">
          {giocatori.map((g) => (
            <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} maglia={g.maglia} posto={g.id === scelto ? 1 : 0}
              coda={g.id === scelto ? <Feather name="check" size={20} color={colori.secondarioVivo} /> : null}
              accessibilityRole="radio" accessibilityLabel={g.nome} accessibilityState={{ checked: g.id === scelto }} onPress={() => scegli(g.id)} />
          ))}
        </Gruppo>}
        {!annulla && !!client && <Link href="/online" asChild><Bottone testo="Ho già un account online" icona="wifi" variante="neutro" /></Link>}
        {!annulla && !giocatori.length && <Link href="/copie" asChild><Bottone testo="Recupera da una copia" icona="rotate-ccw" variante="neutro" /></Link>}
      </Schermata>
    </>
  );
}
