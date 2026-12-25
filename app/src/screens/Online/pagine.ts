import type { Stanza } from '../../../../online/gioco';

export const filtri = ['Tutte', 'Vinte', 'Perse', 'Abbandonate'] as const;
export type Filtro = typeof filtri[number];
export type Cursore = Pick<Stanza, 'id' | 'aggiornata'>;
export const dimensione = 10;

export function pagina(righe: Stanza[]) {
  const partite = righe.slice(0, dimensione);
  const ultima = partite[dimensione - 1];
  const dopo = righe.length > dimensione ? { id: ultima.id, aggiornata: ultima.aggiornata } : undefined;
  return { partite, dopo };
}

export function sintesi(s: Stanza, utente: string) {
  const p = s.partita!;
  const rivale = p.giocatori.find(g => g.id !== utente)!.nome;
  const esito = s.fase === 'abbandonata' ? 'Abbandonata' : p.vincitoreId === utente ? 'Vinta' : 'Persa';
  return { rivale, esito };
}
