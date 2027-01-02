import { useLocalSearchParams } from 'expo-router';
import { DA_BOT, type Traguardo } from '@dartcave/stats';
import { nomeInPartita } from '@/profilo';
import { DIFFICOLTA, diDifficolta, livelliBattuti, QUANTI, type Difficolta } from '@/trofei/catalogo';
import { trofeiDelGiocatore, usePartiteDiTutti } from '@/trofei/useTrofei';
import { LIVELLI } from '@/bot/livelli';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { Coppe, Stemmi } from './Griglia';

/** Tutti i trofei di un giocatore, anche quelli che mancano. */
export default function TrofeiSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { giocatori, partite, allenamenti, stato } = usePartiteDiTutti();
  const g = giocatori?.find((x) => (id ? x.id === id : x.mio));
  if (!g) return <Schermata>{giocatori ? <Testo colore="testoTenue">Giocatore non trovato</Testo> : stato}</Schermata>;
  const { vinti, progressi } = trofeiDelGiocatore(g, partite, allenamenti);
  return (
    <Schermata>
      <Intestazione titolo={g.mio ? 'I miei trofei' : `Trofei di ${nomeInPartita(g)}`} sotto={`${Object.keys(vinti).length} su ${QUANTI}`} />
      <Gruppo titolo={`Bot battuti · ${livelliBattuti(vinti)} livelli su ${LIVELLI.length}`}><Coppe vinti={vinti} /></Gruppo>
      <Gruppo titolo={`Speciali dei bot · ${DA_BOT.filter((k) => vinti[k]).length} su ${DA_BOT.length}`}><Stemmi chiavi={DA_BOT as Traguardo[]} vinti={vinti} /></Gruppo>
      {DIFFICOLTA.map((nome, i) => {
        const chiavi = diDifficolta(i as Difficolta);
        return (
          <Gruppo key={nome} titolo={`${nome} · ${chiavi.filter((k) => vinti[k]).length} su ${chiavi.length}`}>
            {/* Di un amico con l'account non si sa a che punto è: sul suo telefono ci sono altre partite. */}
            <Stemmi chiavi={chiavi} vinti={vinti} progressi={g.amico ? undefined : progressi} />
          </Gruppo>
        );
      })}
      <Testo variante="nota" colore="testoTenue">I tiri contano in tutte le partite finite, anche contro i bot. Le vittorie solo contro persone, tranne coppe e speciali dei bot. Alcuni si vincono solo in Allenamento.</Testo>
    </Schermata>
  );
}
