import type { Giocatore } from '@dartcave/core';

export function aggiornaProfilo(originale: Giocatore, nome: string, soprannome: string, colore: string | undefined) {
  const pulito = nome.trim().replace(/\s+/g, ' ');
  if (!pulito) throw new Error('Inserisci il nome del giocatore.');
  return { ...originale, nome: pulito, soprannome: soprannome.trim() || undefined, colore };
}
