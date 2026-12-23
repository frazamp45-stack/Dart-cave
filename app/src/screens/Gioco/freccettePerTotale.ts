import type { Freccetta as DatiFreccetta } from '@dartcave/core';

/** Le freccette "candidate" per mostrare un totale, dalle più tipiche. */
const CANDIDATE: DatiFreccetta[] = [20, 19, 18, 1, 5, 12, 17, 3]
  .flatMap((n) => [3, 1, 2].map((m) => ({ settore: n, moltiplicatore: m }) as DatiFreccetta))
  .concat([{ settore: 25, moltiplicatore: 1 }, { settore: 25, moltiplicatore: 2 }]);

/**
 * Tre freccette che fanno quel totale, il più vicine possibile al T20 (dove
 * si tira davvero): serve per l'animazione quando si inserisce il totale.
 */
export function freccettePerTotale(totale: number): DatiFreccetta[] {
  const valore = (f: DatiFreccetta) => f.settore * f.moltiplicatore;
  const costo = (i: number) => Math.floor(i / 3) * 2 + (i % 3);
  let migliore: { c: number; f: DatiFreccetta[] } | null = null;
  for (let a = 0; a < CANDIDATE.length; a++)
    for (let b = a; b < CANDIDATE.length; b++)
      for (let c = b; c < CANDIDATE.length; c++) {
        if (valore(CANDIDATE[a]) + valore(CANDIDATE[b]) + valore(CANDIDATE[c]) !== totale) continue;
        const k = costo(a) + costo(b) + costo(c);
        if (!migliore || k < migliore.c) migliore = { c: k, f: [CANDIDATE[a], CANDIDATE[b], CANDIDATE[c]] };
      }
  return migliore?.f ?? [{ settore: 20, moltiplicatore: 3 }, { settore: 20, moltiplicatore: 3 }, { settore: 20, moltiplicatore: 3 }];
}
