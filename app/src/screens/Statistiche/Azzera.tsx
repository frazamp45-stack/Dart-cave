import type { Partita } from '@dartcave/core';
import { useState } from 'react';
import { eliminaTutteLePartite } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';

const PAROLA = 'AZZERA';

/** Cancella tutte le partite del telefono. Non si torna indietro: bisogna scrivere la parola di conferma. */
export function Azzera({ partite, onAzzerate }: { partite: Partita[]; onAzzerate: () => void }) {
  const [aperto, apri] = useState(false);
  const [testo, scrivi] = useState('');
  const [occupato, attendi] = useState(false);
  const [errore, segnala] = useState(false);
  const conBot = partite.some((p) => p.giocatori.some((g) => g.bot));
  const inCorso = partite.filter((p) => p.stato === 'in_corso').length;

  function chiudi() {
    apri(false);
    scrivi('');
    segnala(false);
  }

  async function azzera() {
    attendi(true);
    try {
      await eliminaTutteLePartite();
      chiudi();
      onAzzerate();
    } catch {
      segnala(true);
    } finally {
      attendi(false);
    }
  }

  if (!aperto) return <Bottone testo="Azzera statistiche" icona="trash-2" variante="pericolo" onPress={() => apri(true)} />;
  return (
    <Card>
      <Testo variante="sottotitolo">Azzerare tutto?</Testo>
      <Testo>
        {partite.length === 1 ? 'La partita salvata' : `Le ${partite.length} partite salvate`} su questo telefono
        {partite.length === 1 ? ' sparisce' : ' spariscono'} per sempre da statistiche, storico e Wrapped
        {inCorso > 0 ? `, ${partite.length === inCorso ? 'anche se in corso' : 'comprese quelle in corso'}` : ''}.
        {conBot ? ' Anche quelle contro i bot.' : ''}
      </Testo>
      <Testo colore="testoTenue">Giocatori, trofei e audio restano. Le sfide online non cambiano.</Testo>
      <Campo titolo={`Per confermare scrivi ${PAROLA}`} accessibilityLabel={`Scrivi ${PAROLA}`} placeholder={PAROLA}
        autoCapitalize="characters" autoCorrect={false} value={testo} editable={!occupato} onChangeText={scrivi} />
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Operazione non riuscita. Riprova.</Testo>}
      <Bottone testo="Cancella tutte le partite" icona="trash-2" variante="pericolo" disabled={occupato || testo.trim().toUpperCase() !== PAROLA} onPress={azzera} />
      <Bottone testo="Annulla" variante="neutro" disabled={occupato} onPress={chiudi} />
    </Card>
  );
}
