import { nuovoId, type Giocatore } from '@dartcave/core';
import { coloriGiocatori } from '../../ui/tema';

export function aggiornaProfilo(originale: Giocatore, nome: string, soprannome: string, colore: string | undefined) {
  const pulito = nome.trim().replace(/\s+/g, ' ');
  if (!pulito) throw new Error('Inserisci il nome del giocatore.');
  return { ...originale, nome: pulito, soprannome: soprannome.trim() || undefined, colore };
}

/** Una scheda vuota, con un colore che nessuno ha ancora. */
export function giocatoreNuovo(altri: Giocatore[]): Giocatore {
  return {
    id: nuovoId(), nome: '', creatoIl: new Date().toISOString(),
    colore: coloriGiocatori.find((c) => !altri.some((g) => g.colore === c)) ?? coloriGiocatori[altri.length % coloriGiocatori.length],
  };
}
