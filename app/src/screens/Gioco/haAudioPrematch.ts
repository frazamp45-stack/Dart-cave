import type { Giocatore } from '@dartcave/core';
import { voceDi, type EventoSuono, type ImpostazioniSuoni } from '@/suoni';

const DEL_PRESENTATORE: EventoSuono[] = ['presentazione', 'primoSfidante', 'avversario', 'ancora', 'precedenti', 'gameOn'];

/** Il prematch parte solo se c'è almeno un audio del presentatore o di un giocatore: quelli dei tasti e delle feste non contano. */
export function haAudioPrematch(suoni: ImpostazioniSuoni | null, giocatori: { nome: string; profilo?: Giocatore }[]): boolean {
  return (
    DEL_PRESENTATORE.some((e) => !!suoni?.[e]) ||
    giocatori.some(({ nome, profilo }) => {
      const voce = voceDi(suoni, profilo?.nome ?? nome, profilo?.voce);
      return !!(profilo?.canzoneIngresso || voce.nome || voce.inizia);
    })
  );
}
