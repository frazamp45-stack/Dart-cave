import type { Partita } from '@dartcave/core';
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { eliminaTutteLePartite } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi } from '@/ui/tema';

const PAROLA = 'AZZERA';

/** Cancella tutte le partite del telefono. Non si torna indietro: bisogna scrivere la parola di conferma. */
export function Azzera({ partite, onAzzerate }: { partite: Partita[]; onAzzerate: () => void }) {
  const [aperto, apri] = useState(false);
  const [testo, scrivi] = useState('');
  const [occupato, attendi] = useState(false);
  const [errore, segnala] = useState(false);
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

  if (!aperto) return <Bottone testo="Azzera statistiche" icona="trash-2" variante="neutro" onPress={() => apri(true)} />;
  return (
    <Card>
      <Testo variante="sottotitolo">Azzerare tutto?</Testo>
      <Testo>
        {partite.length === 1 ? 'La partita salvata' : `Le ${partite.length} partite salvate`} su questo telefono
        {partite.length === 1 ? ' sparisce' : ' spariscono'} per sempre da statistiche, storico e Wrapped
        {inCorso > 0 ? `, ${partite.length === inCorso ? 'anche se in corso' : 'comprese quelle in corso'}` : ''}.
      </Testo>
      <Testo colore="testoTenue">Giocatori e audio restano. Le sfide online non cambiano.</Testo>
      <Testo variante="nota">Per confermare scrivi {PAROLA}</Testo>
      <TextInput accessibilityLabel={`Scrivi ${PAROLA}`} placeholder={PAROLA} placeholderTextColor={colori.testoTenue}
        autoCapitalize="characters" autoCorrect={false} style={s.campo} value={testo} editable={!occupato} onChangeText={scrivi} />
      {errore && <Testo accessibilityRole="alert">Operazione non riuscita. Riprova.</Testo>}
      <Bottone testo="Cancella tutte le partite" icona="trash-2" disabled={occupato || testo.trim().toUpperCase() !== PAROLA} onPress={azzera} />
      <Bottone testo="Annulla" variante="neutro" disabled={occupato} onPress={chiudi} />
    </Card>
  );
}

const s = StyleSheet.create({
  campo: { minHeight: 50, color: colori.testo, backgroundColor: colori.superficieAlta, borderRadius: raggio.icona, padding: spazi.sm, fontSize: 17 },
});
