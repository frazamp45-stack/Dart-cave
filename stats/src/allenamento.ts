import { andamentoDi, menoEMeglio, type Allenamento, type AndamentoGiocatore, type Minigioco } from '@dartcave/core';
import { momento, type Traguardo, type Trofeo } from './trofei';

/** Una prova finita di una persona. */
export interface Prova {
  al: Allenamento;
  a: AndamentoGiocatore;
}

/** Le prove finite di una persona, dalla prima. Chi non è arrivato in fondo perché ha finito prima un altro non c'è. */
export function proveDi(allenamenti: Allenamento[], ids: readonly string[], gioco?: Minigioco, variante?: string): Prova[] {
  return allenamenti
    .filter((al) => al.stato === 'finita' && (!gioco || al.gioco === gioco) && (!variante || al.variante === variante))
    .sort((a, b) => a.creataIl.localeCompare(b.creataIl))
    .flatMap((al) => {
      const a = andamentoDi(al).giocatori.find((x) => ids.includes(x.giocatoreId));
      return a?.risultato === undefined ? [] : [{ al, a }];
    });
}

/** La prova migliore. A pari risultato resta la prima. */
export function recordDi(prove: Prova[]): Prova | undefined {
  return prove.reduce<Prova | undefined>((m, p) => {
    if (!m) return p;
    const d = p.a.risultato! - m.a.risultato!;
    return (menoEMeglio(p.al.gioco) ? d < 0 : d > 0) ? p : m;
  }, undefined);
}

/** I trofei che si vincono allenandosi, con le stesse regole degli altri: le chiavi non si cambiano. */
export function traguardiAllenamento(allenamenti: Allenamento[], ids: readonly string[]): { vinti: Partial<Record<Traguardo, Trofeo>>; progressi: Partial<Record<Traguardo, number>> } {
  const vinti: Partial<Record<Traguardo, Trofeo>> = {};
  const dai = (chiave: Traguardo, al: Allenamento, valore?: number) => {
    const gia = vinti[chiave];
    if (gia) gia.volte++;
    else vinti[chiave] = { quando: momento(al), volte: 1, ...(valore !== undefined && { valore }) };
  };
  // Conta anche una sfida in cui un altro è arrivato prima: ci si è allenati lo stesso.
  const finiti = allenamenti.filter((al) => al.stato === 'finita' && al.giocatori.some((g) => ids.includes(g.id)))
    .sort((a, b) => a.creataIl.localeCompare(b.creataIl));
  finiti.forEach((al, i) => {
    if (i + 1 === 5) dai('al5', al);
    if (i + 1 === 30) dai('al30', al);
    const a = andamentoDi(al).giocatori.find((x) => ids.includes(x.giocatoreId))!;
    if (a.shanghai > 0) dai('sh', al);
    if (a.risultato === undefined) return;
    if (al.gioco === 'doppi' && al.variante === 'intero') dai('gdd', al, a.freccette);
    if (al.gioco === 'caso' && al.variante !== 'facile' && a.prese >= 5) dai('cc5', al);
    if (al.gioco === 'ventisette' && al.variante === 'classico' && !a.eliminato) dai('v27', al, a.punti);
  });
  return { vinti, progressi: { al5: finiti.length, al30: finiti.length } };
}
