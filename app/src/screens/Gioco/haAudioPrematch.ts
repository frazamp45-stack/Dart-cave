import type { Giocatore } from '@dartcave/core';
import { voceDi, type ImpostazioniSuoni } from '@/suoni';

/** Il prematch parte solo se c'è almeno un audio scelto. */
export function haAudioPrematch(suoni: ImpostazioniSuoni | null, giocatori: { nome: string; profilo?: Giocatore }[]): boolean {
  return (
    Object.entries(suoni ?? {}).some(([chiave, a]) => chiave !== 'voci' && !!a) ||
    giocatori.some(({ nome, profilo }) => {
      const voce = voceDi(suoni, nome, profilo?.voce);
      return !!(profilo?.canzoneIngresso || voce.nome || voce.inizia);
    })
  );
}
