import type { Giocatore } from '@dartcave/core';
import { useRef, useState } from 'react';
import { MASSIMO_NOME } from '@/profilo';
import { PartitaInComune } from '@/storage';
import { Bottone, Fila } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { Dialogo } from '@/ui/Dialogo';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { aggiornaProfilo } from './profilo';
import { SceltaMaglia } from './SceltaMaglia';

type Props = {
  titolo: string;
  iniziale: Giocatore;
  chiudi: () => void;
  salva: (g: Giocatore) => Promise<void>;
  /** Solo per gli altri giocatori già salvati. */
  elimina?: () => Promise<void>;
  /** Gli amici con l'account: questo giocatore può essere uno di loro. */
  amici?: Giocatore[];
  unisci?: (amico: Giocatore) => Promise<void>;
};

/** Nome, soprannome e maglia di un giocatore, nuovo o già salvato. */
export function ModuloGiocatore({ titolo, iniziale, chiudi, salva, elimina, amici = [], unisci }: Props) {
  const [bozza, modifica] = useState(iniziale);
  const [conferma, chiedi] = useState(false);
  const [scelta, scegli] = useState(false);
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
    } catch (e) {
      segnala(e instanceof PartitaInComune ? e.message : 'Operazione non riuscita. Riprova.');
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
      <SceltaMaglia g={bozza} disabled={occupato} cambia={modifica} />
      {bozza.canzoneIngresso && <Testo variante="nota" colore="testoTenue">Ingresso · {bozza.canzoneIngresso.nome}</Testo>}
      {unisci && amici.length > 0 && <Bottone testo="È un amico con l’account" variante="neutro" icona="link" disabled={occupato} onPress={() => { segnala(''); scegli(true); }} />}
      {elimina && <Bottone testo="Elimina giocatore" variante="pericolo" icona="trash-2" disabled={occupato} onPress={() => chiedi(true)} />}
      {!!errore && !conferma && !scelta && <Testo accessibilityRole="alert" colore="pericolo">{errore}</Testo>}
      {scelta && unisci && (
        <Dialogo titolo={`Chi è ${iniziale.nome}?`} testo={errore || 'Le sue partite passano all’amico che scegli, e qui resta una scheda sola. Non si può annullare.'} onChiudi={() => scegli(false)}>
          {amici.map((a) => <Bottone key={a.id} testo={a.nome} variante="neutro" disabled={occupato} onPress={() => fai(() => unisci(a))} />)}
          <Bottone testo="Annulla" disabled={occupato} onPress={() => scegli(false)} />
        </Dialogo>
      )}
      {conferma && elimina && (
        <Dialogo titolo={`Eliminare ${iniziale.nome}?`} testo={errore || 'Le partite restano nello storico.'} onChiudi={() => chiedi(false)}>
          <Bottone testo="No, tienilo" disabled={occupato} onPress={() => chiedi(false)} />
          <Bottone testo="Sì, elimina" icona="trash-2" variante="pericolo" disabled={occupato} onPress={() => fai(elimina)} />
        </Dialogo>
      )}
    </Schermata>
  );
}
