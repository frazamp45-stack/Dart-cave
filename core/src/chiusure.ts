/**
 * Suggerimenti di chiusura (compito C2).
 *
 * Per ogni punteggio cerca la combinazione con meno freccette che finisce su
 * un doppio, preferendo i doppi "classici" (D20, D16, D8...) e le preparazioni
 * più comode (T20, T19, singoli grandi), come nelle tabelle dei professionisti.
 */
import { valoreFreccetta } from './freccetta';
import type { Freccetta, Moltiplicatore, Settore } from './types';

const SETTORI: Settore[] = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 25];

/** Tutte le freccette che fanno punti (niente MISS, niente triplo bull). */
const TUTTE: Freccetta[] = SETTORI.flatMap((settore) =>
  ([1, 2, 3] as Moltiplicatore[]).filter((m) => !(settore === 25 && m === 3)).map((moltiplicatore) => ({ settore, moltiplicatore })),
);

const DOPPI = TUTTE.filter((f) => f.moltiplicatore === 2);

/** Ordine di preferenza dei doppi finali (più in alto = meglio). */
const ORDINE_DOPPI: Settore[] = [20, 16, 8, 18, 12, 10, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1, 25];

function costoDoppio(f: Freccetta): number {
  return ORDINE_DOPPI.indexOf(f.settore);
}

/** Quanto è "scomoda" una freccetta di preparazione. */
function costoPreparazione(f: Freccetta): number {
  if (f.moltiplicatore === 3) {
    const preferiti: Settore[] = [20, 19, 18, 17, 16, 15];
    const i = preferiti.indexOf(f.settore);
    return i >= 0 ? i : 8;
  }
  if (f.settore === 25) return f.moltiplicatore === 2 ? 12 : 9;
  if (f.moltiplicatore === 2) return 14;
  // Singolo: comodo, meglio se è un settore grande.
  return 2 + (20 - f.settore) / 20;
}

function costo(combinazione: Freccetta[]): number {
  const finale = combinazione[combinazione.length - 1];
  const preparazione = combinazione.slice(0, -1).reduce((c, f) => c + costoPreparazione(f), 0);
  // A parità di freccette si tira prima quella che vale di più (T20 S20, non S20 T20).
  const [a, b] = combinazione;
  const ordine = combinazione.length === 3 && valoreFreccetta(a) < valoreFreccetta(b) ? 0.01 : 0;
  return combinazione.length * 1000 + costoDoppio(finale) * 2 + preparazione + ordine;
}

/**
 * Poche chiusure in cui le tabelle dei professionisti scelgono diversamente
 * dal calcolo automatico (valide solo con 3 freccette a disposizione,
 * o con 2 se sono chiusure da 2).
 */
const CLASSICHE: Record<number, string> = {
  41: 'S9 D16',
  50: 'S10 D20',
  61: 'T15 D8',
  66: 'T10 D18',
  99: 'T19 S10 D16',
  121: 'T17 T10 D20',
  126: 'T19 T19 D6',
};

function daEtichetta(e: string): Freccetta {
  if (e === 'BULL') return { settore: 25, moltiplicatore: 2 };
  const moltiplicatore = ('SDT'.indexOf(e[0]) + 1) as Moltiplicatore;
  return { settore: Number(e.slice(1)) as Settore, moltiplicatore };
}

const cache = new Map<string, Freccetta[] | null>();

/**
 * La chiusura consigliata per un punteggio, con al massimo `freccette`
 * freccette (3 a inizio turno, meno se se ne sono già tirate).
 * Restituisce null se non si può chiudere.
 */
export function suggerisciChiusura(rimanente: number, freccette: 1 | 2 | 3 = 3): Freccetta[] | null {
  const chiave = `${rimanente}/${freccette}`;
  if (cache.has(chiave)) return cache.get(chiave)!;

  const classica = CLASSICHE[rimanente]?.split(' ').map(daEtichetta);
  if (classica && classica.length <= freccette) {
    cache.set(chiave, classica);
    return classica;
  }

  let migliore: Freccetta[] | null = null;
  const prova = (c: Freccetta[]) => {
    if (!migliore || costo(c) < costo(migliore)) migliore = c;
  };

  for (const d of DOPPI) {
    if (valoreFreccetta(d) === rimanente) prova([d]);
  }
  if (!migliore && freccette >= 2) {
    for (const a of TUTTE) for (const d of DOPPI) {
      if (valoreFreccetta(a) + valoreFreccetta(d) === rimanente) prova([a, d]);
    }
  }
  if (!migliore && freccette >= 3) {
    for (const a of TUTTE) for (const b of TUTTE) for (const d of DOPPI) {
      if (valoreFreccetta(a) + valoreFreccetta(b) + valoreFreccetta(d) === rimanente) prova([a, b, d]);
    }
  }
  cache.set(chiave, migliore);
  return migliore;
}
