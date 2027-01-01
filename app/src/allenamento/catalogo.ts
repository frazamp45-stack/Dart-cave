import { creaAllenamento, menoEMeglio, nuovoId, PARTENZA, TENTATIVI, VARIANTI, type Allenamento, type AndamentoGiocatore, type GiocatorePartita, type Minigioco } from '@dartcave/core';
import type { Icona } from '../ui/Bottone';

interface SchedaGioco {
  nome: string;
  icona: Icona;
  /** A cosa serve, in una riga. */
  breve: string;
  /** Le regole, una frase per riga. */
  regole: string[];
  /** Nome della variante e minuti, per chi ha una media intorno ai 40. */
  varianti: Record<string, { nome: string; minuti: number; nota?: string }>;
}

/**
 * I minuti vengono da prove simulate con la mano dei bot da media 30, 40 e 50,
 * contando mezzo minuto per turno.
 */
export const GIOCHI: Record<Minigioco, SchedaGioco> = {
  giro: {
    nome: 'Giro del bersaglio', icona: 'refresh-cw', breve: 'Scalda la mano, un numero alla volta',
    regole: ['Prendi i numeri in ordine, dall’1 in su.', 'Vale qualsiasi punto dello spicchio: singolo, doppio o triplo.', 'Preso uno, passi subito al prossimo. Vince chi usa meno freccette.'],
    varianti: { corto: { nome: 'Da 1 a 10', minuti: 4 }, intero: { nome: 'Da 1 a 20 e bull', minuti: 8 } },
  },
  doppi: {
    nome: 'Giro dei doppi', icona: 'target', breve: 'Per chiudere di più',
    regole: ['Prendi i doppi uno dopo l’altro.', 'Resti sullo stesso finché non lo prendi.', 'Vince chi usa meno freccette. Alla fine vedi su quale doppio ne hai perse di più.'],
    varianti: {
      corto: { nome: 'I 7 più usati', minuti: 10, nota: 'D20, D16, D12, D10, D8, D4 e D2: quelli su cui si finisce più spesso.' },
      intero: { nome: 'Tutti e 21', minuti: 30, nota: 'Dal D1 al D20, poi il bull da 50.' },
    },
  },
  ventisette: {
    nome: 'Il 27', icona: 'activity', breve: 'I doppi sotto pressione, un classico',
    regole: [`Parti da ${PARTENZA.ventisette} punti. Tre freccette al D1, tre al D2, e così via fino al bull.`, 'Ogni doppio preso aggiunge il suo valore.', 'Se lo manchi con tutte e tre, lo togli.'],
    varianti: {
      facile: { nome: 'Facile', minuti: 10, nota: 'I punti non scendono sotto zero e arrivi sempre in fondo.' },
      classico: { nome: 'Classico', minuti: 5, nota: 'Sotto zero sei fuori. È difficile: arrivare in fondo vale un trofeo.' },
    },
  },
  caso: {
    nome: 'Chiusure a caso', icona: 'shuffle', breve: 'Impara a finire da qualsiasi punteggio',
    regole: [`${TENTATIVI} punteggi a sorpresa, da chiudere sul doppio.`, 'Per ognuno hai due turni, cioè sei freccette.', 'Conta quante ne chiudi. Con un bust perdi il resto del turno.'],
    varianti: { facile: { nome: 'Fino a 40', minuti: 7 }, media: { nome: 'Da 41 a 80', minuti: 9 }, difficile: { nome: 'Da 81 a 130', minuti: 10 } },
  },
  scala: {
    nome: 'Il 121', icona: 'chevrons-up', breve: 'Chiusure sempre più alte',
    regole: ['Chiudi il punteggio in tre turni, cioè nove freccette.', 'Se ci riesci sali di uno, se no scendi di uno. Mai sotto la partenza.', `${TENTATIVI} tentativi: conta il punteggio più alto che hai chiuso.`],
    varianti: {
      41: { nome: 'Da 41', minuti: 11 }, 61: { nome: 'Da 61', minuti: 11 }, 81: { nome: 'Da 81', minuti: 12 },
      121: { nome: 'Da 121', minuti: 14, nota: 'La partenza dei giocatori forti.' },
    },
  },
  punti: {
    nome: 'Più punti che puoi', icona: 'zap', breve: 'Solo punteggio, senza chiudere',
    regole: ['Tira dove vuoi e fai più punti possibile.', 'Di solito si mira al triplo 20, o al triplo 19 se il 20 non entra.'],
    varianti: { 10: { nome: '10 turni', minuti: 5 }, 5: { nome: '5 turni', minuti: 3 } },
  },
  shanghai: {
    nome: 'Shanghai', icona: 'sun', breve: 'Veloce, bello in compagnia',
    regole: ['Un turno per ogni numero: valgono solo le freccette su quello.', 'Il doppio vale due volte, il triplo tre.', 'Singolo, doppio e triplo nello stesso turno è Shanghai: tra amici vinci subito.'],
    varianti: { bassi: { nome: 'Da 1 a 7', minuti: 4 }, alti: { nome: 'Da 14 a 20', minuti: 4 } },
  },
  dimezza: {
    nome: 'Dimezza', icona: 'scissors', breve: 'Si ribalta tutto all’ultimo turno',
    regole: [`Parti da ${PARTENZA.dimezza} punti. Un turno per obiettivo: 15, 16, un doppio, 17, 18, un triplo, 19, 20, bull.`, 'Quello che prendi si somma.', 'Se non prendi niente i tuoi punti si dimezzano.'],
    varianti: { classico: { nome: 'Classico', minuti: 5 } },
  },
};

/** Come stanno in elenco. */
export const GRUPPI: { titolo: string; giochi: Minigioco[] }[] = [
  { titolo: 'Doppi e chiusure', giochi: ['doppi', 'caso', 'ventisette', 'scala'] },
  { titolo: 'Mira e punti', giochi: ['giro', 'punti'] },
  { titolo: 'Da fare in compagnia', giochi: ['shanghai', 'dimezza'] },
];

export interface Passo { gioco: Minigioco; variante: string }
export interface Routine { id: string; nome: string; icona: Icona; breve: string; passi: Passo[] }

/** Minigiochi messi in fila. Gli id restano salvati: non si cambiano. */
export const ROUTINE: Routine[] = [
  { id: 'riscaldamento', nome: 'Prima della partita', icona: 'sunrise', breve: 'Il giro corto, poi un po’ di punti', passi: [{ gioco: 'giro', variante: 'corto' }, { gioco: 'punti', variante: '5' }] },
  { id: 'doppi', nome: 'Mano sui doppi', icona: 'target', breve: 'Se arrivi in fondo e non chiudi', passi: [{ gioco: 'doppi', variante: 'corto' }, { gioco: 'ventisette', variante: 'facile' }] },
  { id: 'chiusure', nome: 'Chiusure', icona: 'check-circle', breve: 'Dalle facili in su', passi: [{ gioco: 'caso', variante: 'facile' }, { gioco: 'scala', variante: '41' }] },
  { id: 'completa', nome: 'Allenamento completo', icona: 'list', breve: 'Un po’ di tutto', passi: [{ gioco: 'giro', variante: 'corto' }, { gioco: 'punti', variante: '10' }, { gioco: 'doppi', variante: 'corto' }, { gioco: 'caso', variante: 'media' }] },
];

export const minutiDi = (passi: Passo[]) => passi.reduce((n, p) => n + GIOCHI[p.gioco].varianti[p.variante].minuti, 0);
export const variantiDi = (gioco: Minigioco): readonly string[] => VARIANTI[gioco];
export const nomeVariante = ({ gioco, variante }: Passo) => GIOCHI[gioco].varianti[variante].nome;
/** «Giro dei doppi · I 7 più usati», oppure solo il nome se la variante è una. */
export const nomeCompleto = (p: Passo) => [GIOCHI[p.gioco].nome, ...(variantiDi(p.gioco).length > 1 ? [nomeVariante(p)] : [])].join(' · ');

/** Un minigioco nuovo, oppure il passo di una routine. */
export const nuovoAllenamento = (p: Passo, giocatori: GiocatorePartita[], routine?: Allenamento['routine']) => creaAllenamento({ id: nuovoId(), ...p, giocatori, routine });
export const giroNuovo = (r: Routine) => ({ id: r.id, passo: 0, giro: nuovoId() });
/** Il passo dopo, se l'allenamento fa parte di una routine e non era l'ultimo. */
export function passoDopo({ routine }: Allenamento): { passo: Passo; routine: NonNullable<Allenamento['routine']> } | undefined {
  const dopo = routine && ROUTINE.find((r) => r.id === routine.id)?.passi[routine.passo + 1];
  return dopo && { passo: dopo, routine: { ...routine, passo: routine.passo + 1 } };
}

/** Riscaldamento: un minigioco a caso nella sua versione più leggera, mai lo stesso due volte di fila. */
export function aSorte(escluso?: Minigioco, caso = Math.random): Passo {
  const tra = GRUPPI.flatMap((g) => g.giochi).filter((g) => g !== escluso);
  const gioco = tra[Math.floor(caso() * tra.length)];
  return { gioco, variante: gioco === 'punti' ? '5' : variantiDi(gioco)[0] };
}

const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;
/** Un risultato con la sua unità. */
export function inParole(gioco: Minigioco, risultato: number): string {
  if (menoEMeglio(gioco)) return conta(risultato, 'freccetta', 'freccette');
  if (gioco === 'caso') return `${risultato} su ${TENTATIVI}`;
  if (gioco === 'scala') return risultato ? `chiuso ${risultato}` : 'nessuna chiusa';
  return conta(risultato, 'punto', 'punti');
}
/** A che punto è uno mentre si gioca, in poco spazio. */
export function parziale(gioco: Minigioco, a: AndamentoGiocatore): string {
  if (menoEMeglio(gioco)) return `${a.passo}/${a.passi}`;
  return String(gioco === 'caso' || gioco === 'scala' ? a.prese : a.punti);
}
