import type { Giocatore } from '@dartcave/core';
import { CONTRO_BOT, DA_BOT, OBIETTIVI, type Traguardo, type Trofei, type Trofeo } from '@dartcave/stats';
import { LIVELLI, NOME_GEMELLO, quantoForte, CLASSICI, SPECIALI, type Personaggio } from '../bot/livelli';
import { nomeInPartita } from '../profilo';
import { chiaveNome } from '../suoni/abbina';
import type { Icona } from '../ui/Bottone';
import { decimali } from '../ui/numeri';

/** Da 0 a 3: la forma e il metallo dipendono da questo. */
export type Difficolta = 0 | 1 | 2 | 3;
export const DIFFICOLTA = ['Facili', 'Medi', 'Difficili', 'Leggendari'] as const;

export interface SchedaTraguardo {
  nome: string;
  /** Cosa bisogna fare. */
  come: string;
  difficolta: Difficolta;
  /** Dentro lo stemma: una scritta corta o un'icona. */
  segno: string | { icona: Icona };
  /** Cosa vuol dire `valore`. */
  unita?: 'punti' | 'freccette' | 'media';
}

/** Il gruppo non è di professionisti: la maggior parte si vince giocando, pochi sono un sogno. */
export const TRAGUARDI_APP: Record<Traguardo, SchedaTraguardo> = {
  leg: { nome: 'Doppio fuori', come: 'Chiudi un leg', difficolta: 0, segno: { icona: 'check' } },
  vit: { nome: 'Prima vittoria', come: 'Batti una persona, in locale o online', difficolta: 0, segno: { icona: 'thumbs-up' } },
  p26: { nome: 'Il classico', come: 'Segna 26 in un turno', difficolta: 0, segno: '26' },
  f40: { nome: 'Mano calda', come: 'Tre turni di fila da 40 o più', difficolta: 0, segno: '40×3' },
  c100: { nome: 'Tripla cifra', come: 'Un turno da 100 o più', difficolta: 0, segno: '100', unita: 'punti' },
  tre: { nome: 'All’ultima freccia', come: 'Chiudi un leg con la terza freccetta', difficolta: 0, segno: { icona: 'chevrons-right' } },
  co40: { nome: 'Chiusura pulita', come: 'Una chiusura da 40 o più', difficolta: 0, segno: '40+', unita: 'punti' },
  g10: { nome: 'Di casa', come: 'Gioca 10 partite', difficolta: 0, segno: { icona: 'home' } },
  dd3: { nome: 'Tre porte', come: 'Chiudi su 3 doppi diversi', difficolta: 0, segno: 'D×3' },
  al5: { nome: 'In palestra', come: 'Finisci 5 allenamenti', difficolta: 0, segno: { icona: 'activity' } },

  f60: { nome: 'Mano bollente', come: 'Tre turni di fila da 60 o più', difficolta: 1, segno: '60×3' },
  d100: { nome: 'Doppia cento', come: 'Due turni di fila da 100 o più', difficolta: 1, segno: '100×2' },
  p140: { nome: 'Pezzo grosso', come: 'Un turno da 140 o più', difficolta: 1, segno: '140', unita: 'punti' },
  co70: { nome: 'Chiusura seria', come: 'Una chiusura da 70 o più', difficolta: 1, segno: '70+', unita: 'punti' },
  uno: { nome: 'Buona la prima', come: 'Chiudi un leg con la prima freccetta tirata al doppio', difficolta: 1, segno: { icona: 'crosshair' } },
  d1: { nome: 'Manicomio', come: 'Chiudi sul doppio 1', difficolta: 1, segno: 'D1' },
  rim: { nome: 'Rimonta', come: 'Batti una persona dopo aver perso il primo leg', difficolta: 1, segno: { icona: 'trending-up' } },
  cap: { nome: 'Cappotto', come: 'Batti una persona senza lasciarle un leg, con almeno due leg da vincere', difficolta: 1, segno: { icona: 'umbrella' } },
  v3: { nome: 'Tripletta', come: 'Vinci 3 partite di fila contro persone', difficolta: 1, segno: { icona: 'zap' } },
  m40: { nome: 'Media 40', come: 'Finisci una partita da 501 con media 40 o più', difficolta: 1, segno: 'Ø40', unita: 'media' },
  g50: { nome: 'Abbonato', come: 'Gioca 50 partite', difficolta: 1, segno: { icona: 'calendar' } },
  dd6: { nome: 'Sei porte', come: 'Chiudi su 6 doppi diversi', difficolta: 1, segno: 'D×6' },
  al30: { nome: 'Costanza', come: 'Finisci 30 allenamenti', difficolta: 1, segno: { icona: 'repeat' } },
  gdd: { nome: 'Giro completo', come: 'Finisci il Giro dei doppi intero', difficolta: 1, segno: 'D1-20', unita: 'freccette' },
  cc5: { nome: 'Sangue freddo', come: 'In Chiusure a caso, chiudine 5 su 10 da 41 in su', difficolta: 1, segno: '5/10' },

  t100: { nome: 'Tris da cento', come: 'Tre turni di fila da 100 o più', difficolta: 2, segno: '100×3' },
  co100: { nome: 'Chiusura a tre cifre', come: 'Una chiusura da 100 o più', difficolta: 2, segno: '100+', unita: 'punti' },
  bull: { nome: 'Al centro', come: 'Chiudi un leg sul bull', difficolta: 2, segno: { icona: 'target' }, unita: 'punti' },
  m50: { nome: 'Media 50', come: 'Finisci una partita da 501 con media 50 o più', difficolta: 2, segno: 'Ø50', unita: 'media' },
  l24: { nome: 'Leg veloce', come: 'Vinci un leg da 501 in 24 freccette o meno', difficolta: 2, segno: '≤24', unita: 'freccette' },
  v5: { nome: 'Imbattibile', come: 'Vinci 5 partite di fila contro persone', difficolta: 2, segno: { icona: 'shield' } },
  g200: { nome: 'Padrone della Cave', come: 'Gioca 200 partite', difficolta: 2, segno: { icona: 'key' } },
  dd12: { nome: 'Passepartout', come: 'Chiudi su 12 doppi diversi', difficolta: 2, segno: 'D×12' },
  sh: { nome: 'Shanghai', come: 'Nel minigioco Shanghai, prendi singolo, doppio e triplo nello stesso turno', difficolta: 2, segno: 'SDT' },
  v27: { nome: 'Sopravvissuto', come: 'Arriva in fondo al 27 classico', difficolta: 2, segno: '27', unita: 'punti' },

  p180: { nome: 'Centottanta', come: 'Tre triplo 20 nello stesso turno', difficolta: 3, segno: '180' },
  bf: { nome: 'Big Fish', come: 'Chiudi 170, la chiusura più alta che c’è', difficolta: 3, segno: '170' },
  l15: { nome: 'Da pro', come: 'Vinci un leg da 501 in 15 freccette o meno', difficolta: 3, segno: '≤15', unita: 'freccette' },
  l9: { nome: 'Nove freccette', come: 'Vinci un leg da 501 in 9 freccette', difficolta: 3, segno: '9' },

  // Uno per bot, legato al suo carattere. Vale a qualunque livello.
  tur: { nome: 'Cartolina', come: 'Batti il Turista segnando almeno un 26, il punteggio più turistico che c’è', difficolta: 0, segno: '26' },
  bir: { nome: 'Ultimo giro', come: 'Batti Zio Birretta quando gli restano 40 punti o meno', difficolta: 1, segno: { icona: 'coffee' } },
  geo: { nome: 'A misura', come: 'Batti il Geometra chiudendo con la prima freccetta tirata al doppio', difficolta: 1, segno: { icona: 'compass' } },
  mac: { nome: 'Un etto giusto', come: 'Batti il Macellaio con almeno un turno da 100 o più', difficolta: 2, segno: '100g' },
  cav: { nome: 'Colpo di clava', come: 'Batti il Cavernicolo con almeno una chiusura da 60 o più', difficolta: 2, segno: '60+' },
  gem: { nome: 'L’originale', come: 'Batti il tuo Gemello senza lasciargli un leg, con almeno due leg da vincere', difficolta: 1, segno: { icona: 'copy' } },
  por: { nome: 'Porcino', come: 'Batti il Fungaiolo chiudendo la partita sul doppio 3', difficolta: 1, segno: 'D3' },
};

export const CHIAVI_TRAGUARDI = Object.keys(TRAGUARDI_APP) as Traguardo[];
/** Senza gli speciali dei bot, che hanno un gruppo loro. */
export const diDifficolta = (d: Difficolta) => CHIAVI_TRAGUARDI.filter((k) => !DA_BOT.includes(k) && TRAGUARDI_APP[k].difficolta === d);

/** Una coppa per personaggio: si riempie di un pezzo a ogni suo livello battuto. Il Gemello ne ha uno solo. */
export const COPPE: Personaggio[] = [...CLASSICI, ...SPECIALI];
/** I pezzi di una coppa, dal più facile. */
export const pezziDi = (personaggio: string) => (personaggio === 'gemello'
  ? [{ chiave: 'b0', nome: NOME_GEMELLO, grado: 4, forza: undefined }]
  : LIVELLI.filter((l) => l.dati.personaggio === personaggio).map((l) => ({ chiave: `b${l.livello}`, nome: l.nome, grado: l.dati.grado, forza: quantoForte(l) })));

/** Tutto quello che si può vincere. */
export const QUANTI = LIVELLI.length + 1 + CHIAVI_TRAGUARDI.length;
export const livelliBattuti = (t: Trofei) => LIVELLI.filter((l) => t[`b${l.livello}`]).length;

/** La coppa o il traguardo di una chiave, per il titolo e per la pagina da aprire. */
export function paginaDi(chiave: string): { id: string; nome: string } {
  const coppa = COPPE.find((c) => pezziDi(c).some((p) => p.chiave === chiave));
  return coppa ? { id: coppa, nome: pezziDi(coppa).find((p) => p.chiave === chiave)!.nome } : { id: chiave, nome: TRAGUARDI_APP[chiave as Traguardo].nome };
}

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export function giorno(t: Trofeo): string {
  const d = new Date(t.quando * 1000);
  return `${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`;
}

const volte = (n: number) => (n > 1 ? `${n} volte` : '');

/** Com'è andata la prima volta, in una riga. */
export function dettaglio(chiave: string, t: Trofeo): string {
  const r = t.risultato;
  if (r) {
    return [`${r.suoi}-${r.altri}${r.aSet ? ' set' : ''} a ${r.punti}`, t.valore !== undefined && `media ${decimali(t.valore / 10)}`, t.volte > 1 && `battuto ${t.volte} volte`].filter(Boolean).join(' · ');
  }
  const unita = TRAGUARDI_APP[chiave as Traguardo]?.unita;
  const fatto = t.valore === undefined || !unita ? '' : unita === 'media' ? `media ${decimali(t.valore / 10)}` : `${t.valore} ${unita}`;
  return [fatto, volte(t.volte)].filter(Boolean).join(' · ');
}

/** «Contro Michele, Alessio e i bot». Un avversario segnato col soprannome o col nome online resta uno solo. */
export function controChi(t: Trofeo, giocatori: Giocatore[]): string | undefined {
  if (!t.contro?.length) return undefined;
  const nomi = new Set(t.contro.filter((n) => n !== CONTRO_BOT).map((n) => {
    const g = giocatori.find((x) => [x.nome, x.soprannome].some((y) => y && chiaveNome(y) === chiaveNome(n)));
    return g?.mio ? 'te' : g ? nomeInPartita(g) : n;
  }));
  const tutti = [...nomi, ...(t.contro.includes(CONTRO_BOT) ? ['i bot'] : [])];
  return `Contro ${tutti.length > 1 ? `${tutti.slice(0, -1).join(', ')} e ${tutti.at(-1)}` : tutti[0]}`;
}

/** «4 su 10», per quelli che si riempiono un po' alla volta. */
export function aChePunto(chiave: Traguardo, progressi: Partial<Record<Traguardo, number>>): string | undefined {
  const serve = OBIETTIVI[chiave];
  return serve ? `${Math.min(progressi[chiave] ?? 0, serve)} su ${serve}` : undefined;
}
