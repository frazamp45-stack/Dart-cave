import { creaPartita, eChiudibile, registraTurno, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';

/**
 * Partite inventate per vedere il Wrapped prima di avere un anno di dati.
 * Non vengono salvate: servono solo all'anteprima.
 */
export function partiteEsempio(anno: number): Partita[] {
  let seme = 7;
  const caso = () => {
    seme = (seme * 16807) % 2147483647;
    return (seme - 1) / 2147483646;
  };
  const giocatori = [
    { id: 'esempio-francesco', nome: 'Francesco', bravura: 0.62 },
    { id: 'esempio-alessio', nome: 'Alessio', bravura: 0.55 },
    { id: 'esempio-michele', nome: 'Michele', bravura: 0.5 },
  ];
  const punteggi = [22, 26, 26, 41, 45, 45, 55, 57, 60, 60, 60, 66, 81, 85, 95, 100, 100, 121, 140, 180];

  function turno(rimanente: number, bravura: number): InputTurno {
    if (rimanente <= 40 && rimanente % 2 === 0) {
      return caso() < bravura * 0.55
        ? { tipo: 'freccette', freccette: [{ settore: (rimanente / 2) as Freccetta['settore'], moltiplicatore: 2 }] }
        : { tipo: 'totale', punteggio: 0, freccetteAlDoppio: 3 };
    }
    if (rimanente === 170 && caso() < 0.25) {
      return { tipo: 'freccette', freccette: [{ settore: 20, moltiplicatore: 3 }, { settore: 20, moltiplicatore: 3 }, { settore: 25, moltiplicatore: 2 }] };
    }
    if (rimanente <= 120 && eChiudibile(rimanente) && caso() < bravura * 0.3) {
      return { tipo: 'totale', punteggio: rimanente, freccetteLanciate: 3, freccetteAlDoppio: 1 };
    }
    // Più bravo = punteggi più alti.
    const k = Math.min(punteggi.length - 1, Math.floor(Math.pow(caso(), 1.6 - bravura) * punteggi.length));
    let p = punteggi[k];
    if (rimanente - p < 2) p = rimanente > 40 ? rimanente - 40 : rimanente % 2 ? 1 : 0;
    return { tipo: 'totale', punteggio: p };
  }

  const partite: Partita[] = [];
  for (let n = 0; n < 48; n++) {
    const a = giocatori[n % 3];
    const b = giocatori[(n + 1 + Math.floor(caso() * 2)) % 3];
    if (a.id === b.id) continue;
    const mese = Math.floor(caso() * 12);
    const giorno = 1 + Math.floor(caso() * 27);
    let p = creaPartita({
      id: `esempio-${n}`,
      creataIl: new Date(anno, mese, giorno, 21, n % 60).toISOString(),
      impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'alMeglioDi' },
      giocatori: [a, b].map(({ id, nome }) => ({ id, nome })),
    });
    for (let t = 0; t < 400 && p.stato === 'in_corso'; t++) {
      const set = p.set[p.set.length - 1];
      const leg = set.legs[set.legs.length - 1];
      const chi = p.giocatori[(p.giocatori.findIndex((g) => g.id === leg.iniziaGiocatoreId) + leg.turni.length) % 2].id;
      const rimanente = leg.turni.filter((x) => x.giocatoreId === chi).reduce((r, x) => r - x.punteggio, 501);
      const bravura = (chi === a.id ? a : b).bravura;
      p = registraTurno(p, turno(rimanente, bravura));
    }
    if (p.stato === 'finita') partite.push(p);
  }
  return partite;
}
