import type { Giocatore } from '@dartcave/core';
import { useRef, useState } from 'react';
import { MASSIMO_NOME } from '@/profilo';
import { Bottone, Fila } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { Dialogo } from '@/ui/Dialogo';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { aggiornaProfilo } from './profilo';
import { SceltaColore } from './SceltaColore';

type Props = {
  titolo: string;
  iniziale: Giocatore;
  chiudi: () => void;
  salva: (g: Giocatore) => Promise<void>;
  /** Solo per gli altri giocatori già salvati. */
  elimina?: () => Promise<void>;
};

/** Nome, soprannome e colore di un giocatore, nuovo o già salvato. */
export function ModuloGiocatore({ titolo, iniziale, chiudi, salva, elimina }: Props) {
  const [bozza, modifica] = useState(iniziale);
  const [conferma, chiedi] = useState(false);
  const [errore, segnala] = useState('');
  const [occupato, attendi] = useState(false);
  const blocco = useRef(false);

  async function fai(azione: () => Promise<void>) {
    if (blocco.current) return;
    blocco.current = true;
    attendi(true);
    segnala('');
    try {
      await azione();
    } catch {
      segnala('Operazione non riuscita. Riprova.');
      attendi(false);
      blocco.current = false;
    }
  }

  return (
    <Schermata azioni={
      <Fila>
        <Bottone testo="Annulla" variante="neutro" affiancato disabled={occupato} onPress={chiudi} />
        <Bottone testo="Salva" accessibilityLabel="Salva giocatore" icona="check" affiancato disabled={occupato || !bozza.nome.trim()}
          onPress={() => fai(() => salva(aggiornaProfilo(bozza, bozza.nome, bozza.soprannome ?? '', bozza.colore)))} />
      </Fila>
    }>
      <Intestazione titolo={titolo} onIndietro={chiudi} />
      <Campo titolo="Nome" placeholder="Nome del giocatore" value={bozza.nome} editable={!occupato} maxLength={MASSIMO_NOME}
        onChangeText={(nome) => modifica({ ...bozza, nome })} />
      <Campo titolo="Soprannome" placeholder="Facoltativo" value={bozza.soprannome ?? ''} editable={!occupato} maxLength={MASSIMO_NOME}
        onChangeText={(soprannome) => modifica({ ...bozza, soprannome })} />
      <Gruppo titolo="Colore in partita">
        <SceltaColore valore={bozza.colore} disabled={occupato} scegli={(colore) => modifica({ ...bozza, colore })} />
      </Gruppo>
      {bozza.canzoneIngresso && <Testo variante="nota" colore="testoTenue">Ingresso · {bozza.canzoneIngresso.nome}</Testo>}
      {elimina && <Bottone testo="Elimina giocatore" variante="pericolo" icona="trash-2" disabled={occupato} onPress={() => chiedi(true)} />}
      {!!errore && !conferma && <Testo accessibilityRole="alert" colore="pericolo">{errore}</Testo>}
      {conferma && elimina && (
        <Dialogo titolo={`Eliminare ${iniziale.nome}?`} testo={errore || 'Le partite restano nello storico.'} onChiudi={() => chiedi(false)}>
          <Bottone testo="No, tienilo" disabled={occupato} onPress={() => chiedi(false)} />
          <Bottone testo="Sì, elimina" icona="trash-2" variante="pericolo" disabled={occupato} onPress={() => fai(elimina)} />
        </Dialogo>
      )}
    </Schermata>
  );
}
