import type { GiocatorePartita } from '@dartcave/core';
import { useState } from 'react';
import { Bottone } from '@/ui/Bottone';
import { Dialogo } from '@/ui/Dialogo';

interface Props {
  onContinua: () => void;
  /** Torna alla Home: la partita resta salvata. */
  onEsci: () => void;
  onCancella: () => Promise<void>;
  /** Online la partita non si cancella: si abbandona, per tutti e due. */
  online?: boolean;
  /** Solo locale: finisce subito la partita e sceglie chi vince. Se manca, il tasto non c'è. */
  resa?: { giocatori: GiocatorePartita[]; onVince: (giocatoreId: string) => void };
}

/** Uscita dalla partita non finita: si riprende dopo, si chiude con una resa o si cancella. */
export function MenuUscita({ onContinua, onEsci, onCancella, online, resa }: Props) {
  const [conferma, setConferma] = useState(false);
  const [chiVince, setChiVince] = useState(false);
  const [errore, setErrore] = useState(false);
  if (chiVince && resa) return (
    <Dialogo titolo="Chi vince?" testo="La partita finisce qui e conta nelle statistiche solo con i tiri già fatti." onChiudi={onContinua}>
      {resa.giocatori.map((g) => <Bottone key={g.id} testo={`Vince ${g.nome}`} variante="neutro" onPress={() => resa.onVince(g.id)} />)}
      <Bottone testo="Indietro" onPress={() => setChiVince(false)} />
    </Dialogo>
  );
  if (conferma) return (
    <Dialogo titolo={online ? 'Abbandonare la partita?' : 'Cancellare la partita?'} onChiudi={onContinua}
      testo={errore ? (online ? 'Abbandono non riuscito. Riprova.' : 'Cancellazione non riuscita. Riprova.')
        : online ? 'Finisce per tutti e due.' : 'Non si può recuperare.'}>
      <Bottone testo={online ? 'No, continua' : 'No, tienila'} onPress={() => setConferma(false)} />
      <Bottone testo={online ? 'Sì, abbandona' : 'Sì, cancella'} variante="pericolo" onPress={() => void onCancella().catch(() => setErrore(true))} />
    </Dialogo>
  );
  return (
    <Dialogo titolo="Uscire dalla partita?" onChiudi={onContinua}
      testo={online ? 'Se esci la partita resta aperta e la riprendi da Online.' : 'Se esci resta salvata e la riprendi dalla Home.'}>
      <Bottone testo="Continua a giocare" onPress={onContinua} />
      <Bottone testo="Esci e riprendi dopo" variante="neutro" onPress={onEsci} />
      {!online && resa && resa.giocatori.length > 1 && <Bottone testo="Mi arrendo, finisce qui" variante="neutro" onPress={() => setChiVince(true)} />}
      <Bottone testo={online ? 'Abbandona partita' : 'Cancella partita'} variante="pericolo" onPress={() => setConferma(true)} />
    </Dialogo>
  );
}
