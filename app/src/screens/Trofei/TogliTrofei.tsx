import type { Giocatore } from '@dartcave/core';
import type { Trofei } from '@dartcave/stats';
import { useState } from 'react';
import { nomeInPartita } from '@/profilo';
import { giorno, paginaDi } from '@/trofei/catalogo';
import { segnaPerTrofei } from '@/trofei/partitaTolta';
import { Bottone, Collegamento } from '@/ui/Bottone';
import { Dialogo } from '@/ui/Dialogo';

interface Props { g: Giocatore; quando: number; vinti: Trofei; onFatto: () => void }

/** Per un punteggio scritto male di cui ci si accorge dopo: via tutti i trofei di quella partita. */
export function TogliTrofei({ g, quando, vinti, onFatto }: Props) {
  const [aperto, apri] = useState(false);
  const [errore, segnala] = useState(false);
  const nomi = Object.keys(vinti).filter((k) => vinti[k].quando === quando).map((k) => paginaDi(k).nome);

  async function togli() {
    try {
      await segnaPerTrofei(g, quando, false);
      apri(false);
      onFatto();
    } catch {
      segnala(true);
    }
  }

  return (
    <>
      <Collegamento testo="Punteggio scritto male?" onPress={() => { segnala(false); apri(true); }} />
      {aperto && (
        <Dialogo titolo={!nomi.length ? 'Togliere la partita dai trofei?' : nomi.length === 1 ? 'Togliere il trofeo?' : `Togliere ${nomi.length} trofei?`} onChiudi={() => apri(false)}
          testo={errore ? 'Non è riuscito. Riprova.'
            : `La partita del ${giorno({ quando, volte: 1 })} non conterà più per i trofei${g.mio ? '' : ` di ${nomeInPartita(g)}`}${nomi.length ? `: ${nomi.join(', ')}` : ''}. Quelli vinti anche in un’altra partita restano. Storico e statistiche non cambiano.`}>
          <Bottone testo="No, lascia così" onPress={() => apri(false)} />
          <Bottone testo="Sì, togli" icona="trash-2" variante="pericolo" onPress={togli} />
        </Dialogo>
      )}
    </>
  );
}
