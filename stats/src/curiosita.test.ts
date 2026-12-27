import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { curiosita } from './curiosita';

const tot = (punteggio: number, extra: object = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });
const fr = (...f: [number, 1 | 2 | 3][]): InputTurno => ({
  tipo: 'freccette', freccette: f.map(([settore, moltiplicatore]) => ({ settore, moltiplicatore }) as Freccetta),
});
let giorno = 0;
/** Inizia sempre «io». */
function gioca(turni: InputTurno[], punti: 501 | 301 | 170 = 170, leg = 1): Partita {
  giorno++;
  let p = creaPartita({
    id: `c${giorno}`, creataIl: new Date(Date.UTC(2026, 0, giorno, 12)).toISOString(),
    impostazioni: { punteggioIniziale: punti, legPerSet: leg, setPerPartita: 1, formatoScelto: 'primoA' },
    giocatori: [{ id: 'io', nome: 'Io' }, { id: 'lui', nome: 'Lui' }],
  });
  for (const t of turni) p = registraTurno(p, t);
  expect(p.stato).toBe('finita');
  return p;
}
const chiudo = (freccetteAlDoppio = 1) => tot(170, { freccetteAlDoppio });

describe('curiosità', () => {
  it('fantasma del 180, vicini di casa, ascensore e vergogna solo lontano dalla chiusura', () => {
    const p = gioca([
      fr([20, 3], [20, 3], [1, 1]), tot(0),   // 501 → 380
      fr([5, 1], [1, 1], [1, 1]), tot(0),     // 380 → 373
      tot(140), tot(0), tot(63), tot(0),      // 373 → 233 → 170
      chiudo(),
    ], 501);
    const c = curiosita([p], 'io');
    expect(c).toMatchObject({ fantasmiDel180: 1, viciniDiCasa: 4 });
    expect(c.ascensore).toMatchObject({ valore: 133, prima: 7, dopo: 140 });
    expect(c.turnoDellaVergogna).toMatchObject({ valore: 7, partitaId: p.id });
    expect(c.metri).toBeCloseTo(5 * 4.74);
  });

  it('ruba il leg solo se l’altro era su un doppio', () => {
    const rubato = gioca([tot(0), tot(130), chiudo()]);
    const normale = gioca([tot(0), tot(100), chiudo()]);
    expect(curiosita([rubato, normale], 'io').legRubati).toBe(1);
    expect(curiosita([rubato, normale], 'lui').legRubati).toBe(0);
  });

  it('nel leg decisivo conta i tiri al doppio, non nelle partite da un leg', () => {
    // 1-1, poi vinco il terzo con due freccette al doppio. I leg si iniziano a turno.
    const p = gioca([chiudo(), chiudo(), chiudo(2)], 170, 2);
    expect(curiosita([p, gioca([chiudo()])], 'io').sangueFreddo).toEqual({ tiri: 2, centri: 1 });
    // Sul 2-0 non c'è un leg decisivo.
    const netto = gioca([chiudo(), tot(0), chiudo()], 170, 2);
    expect(curiosita([netto], 'io').sangueFreddo).toEqual({ tiri: 0, centri: 0 });
  });

  it('cecchino: la serie si ferma quando si sbaglia un doppio', () => {
    const lista = [chiudo(), chiudo(), chiudo(2), chiudo()].map((t) => gioca([t]));
    expect(curiosita(lista, 'io').cecchino).toBe(2);
  });

  it('bestia nera e confronto tra primo e ultimo leg', () => {
    const perso = gioca([tot(0), chiudo()]);
    const c = curiosita([perso, gioca([chiudo(), tot(0), chiudo()], 170, 2)], 'io');
    expect(c.bestiaNera).toMatchObject({ id: 'lui', perse: 1 });
    expect(c.partenza).toEqual({ primo: 170, ultimo: 170 });
    expect(curiosita([], 'io').bestiaNera).toBeUndefined();
  });
});
