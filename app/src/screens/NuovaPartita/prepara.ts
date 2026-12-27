import { creaPartita, daAlMeglioDi, nuovoId, sorteggiaChiInizia, type Giocatore, type ImpostazioniPartita } from '@dartcave/core';
import { nomeInPartita } from '../../profilo';

export function prepara(profili: Giocatore[], ordine: string[], impostazioni: ImpostazioniPartita) {
  if (new Set(ordine).size !== ordine.length) throw new Error('Giocatore ripetuto');
  const giocatori = ordine.map((id) => {
    const g = profili.find((p) => p.id === id);
    if (!g) throw new Error('Profilo assente');
    return { id, nome: nomeInPartita(g) };
  });
  // Chi inizia è già a sorte: vale se poi si salta «Chi tira per primo?».
  return sorteggiaChiInizia(creaPartita({ id: nuovoId(), giocatori, impostazioni }));
}

// Internamente i valori indicano sempre quante vittorie servono.
export function daVisualizzare(vittorie: number, formato: ImpostazioniPartita['formatoScelto']) {
  return formato === 'alMeglioDi' ? 2 * vittorie - 1 : vittorie;
}

export function daSalvare(valore: number, formato: ImpostazioniPartita['formatoScelto']) {
  return formato === 'alMeglioDi' ? daAlMeglioDi(valore) : valore;
}
