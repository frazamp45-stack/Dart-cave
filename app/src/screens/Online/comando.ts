import { registraTurno, type InputTurno, type Partita } from '@dartcave/core';
import { turniPartita } from '@dartcave/stats';
import type { Comando, Stanza } from '../../../../online/gioco';

/**
 * Il turno da inviare. Il server pubblicato oggi capisce solo il totale, quindi
 * le freccette viaggiano insieme a un totale che dà lo stesso risultato.
 */
export function comandoTurno(stanza: Pick<Stanza, 'id' | 'revisione'>, partita: Partita, input: InputTurno): Comando {
  const base = { id: stanza.id, revisione: stanza.revisione, azione: 'turno' } as const;
  if (input.tipo === 'totale') {
    return { ...base, punteggio: input.punteggio, lanciate: input.freccetteLanciate ?? 3, doppi: input.freccetteAlDoppio };
  }
  const turno = turniPartita(registraTurno(partita, input)).at(-1)!;
  // Uno sballo si manda come 180, che supera sempre il rimanente. A 180 esatti
  // nessun totale valido sballa: lo zero lascia comunque gli stessi punti.
  const punteggio = !turno.bust ? turno.punteggio : turno.rimanentePrima < 180 ? 180 : 0;
  return { ...base, punteggio, lanciate: turno.freccetteLanciate, doppi: turno.freccetteAlDoppio, freccette: input.freccette };
}
