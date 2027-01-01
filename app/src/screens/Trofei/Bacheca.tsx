import type { Giocatore } from '@dartcave/core';
import { router } from 'expo-router';
import { CHIAVI_TRAGUARDI, livelliBattuti, QUANTI } from '@/trofei/catalogo';
import { trofeiDelGiocatore, usePartiteDiTutti } from '@/trofei/useTrofei';
import { LIVELLI } from '@/bot/livelli';
import { Collegamento } from '@/ui/Bottone';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { Coppe, Stemmi } from './Griglia';

/** I trofei nel profilo di un giocatore: le coppe dei bot e gli ultimi traguardi. Il resto è in `/trofei`. */
export function Bacheca({ g }: { g: Giocatore }) {
  const { partite, allenamenti } = usePartiteDiTutti();
  const { vinti } = trofeiDelGiocatore(g, partite, allenamenti);
  const ultimi = CHIAVI_TRAGUARDI.filter((k) => vinti[k]).sort((a, b) => vinti[b].quando - vinti[a].quando).slice(0, 3);
  const tutti = () => router.push({ pathname: '/trofei', params: { id: g.id } });
  return (
    <>
      <Gruppo titolo={`Bot battuti · ${livelliBattuti(vinti)} livelli su ${LIVELLI.length}`}>
        <Coppe vinti={vinti} />
      </Gruppo>
      <Gruppo titolo={`Trofei · ${Object.keys(vinti).length} su ${QUANTI}`} azione={<Collegamento testo="Vedi tutti" accessibilityLabel="Vedi tutti i trofei" onPress={tutti} />}>
        {ultimi.length ? <Stemmi chiavi={ultimi} vinti={vinti} />
          : <Testo variante="nota" colore="testoTenue">Ancora nessun traguardo: il primo arriva chiudendo un leg.</Testo>}
      </Gruppo>
    </>
  );
}
