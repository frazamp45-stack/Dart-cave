import { describe, expect, it } from 'vitest';
import { annullaUltimaFreccetta, annullaUltimoTurno, correggiTurno, creaPartita, daAlMeglioDi, finitaPerResa, freccetteAlDoppioPossibili, registraTurno, scegliChiInizia, sorteggiaChiInizia, statoPartita, terminaPerResa, type InputTurno } from './motore';
import type { Freccetta, ImpostazioniPartita, Partita } from './types';

const T = (n: number): Freccetta => ({ settore: n as Freccetta['settore'], moltiplicatore: 3 });
const D = (n: number): Freccetta => ({ settore: n as Freccetta['settore'], moltiplicatore: 2 });
const S = (n: number): Freccetta => ({ settore: n as Freccetta['settore'], moltiplicatore: 1 });

function partita(imp: Partial<ImpostazioniPartita> = {}, giocatori = ['anna', 'bruno']): Partita {
  return creaPartita({
    id: 'p1',
    creataIl: '2026-12-19T10:00:00.000Z',
    impostazioni: { punteggioIniziale: 501, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA', ...imp },
    giocatori: giocatori.map((id) => ({ id, nome: id })),
  });
}

const tot = (punteggio: number, extra: Partial<Extract<InputTurno, { tipo: 'totale' }>> = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });
const rim = (p: Partita, id: string) => statoPartita(p).punteggi.find((x) => x.giocatoreId === id)!.rimanente;
const gioca = (p: Partita, ...turni: InputTurno[]) => turni.reduce(registraTurno, p);

describe('motore X01', () => {
  it('converte "al meglio di"', () => {
    expect(daAlMeglioDi(5)).toBe(3);
    expect(daAlMeglioDi(3)).toBe(2);
    expect(daAlMeglioDi(1)).toBe(1);
    expect(daAlMeglioDi(4)).toBe(3);
  });

  it('alterna i giocatori e scala i punti', () => {
    let p = partita();
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('anna');
    p = gioca(p, tot(100), tot(60));
    expect(rim(p, 'anna')).toBe(401);
    expect(rim(p, 'bruno')).toBe(441);
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('anna');
  });

  it('rifiuta totali impossibili', () => {
    expect(() => registraTurno(partita(), tot(181))).toThrow();
    expect(() => registraTurno(partita(), tot(179))).toThrow();
  });

  it('fa bust se si va sotto zero o si resta a 1', () => {
    let p = partita({ punteggioIniziale: 170 });
    p = gioca(p, tot(140), tot(0)); // anna a 30
    p = registraTurno(p, tot(40));
    expect(rim(p, 'anna')).toBe(30);
    expect(p.set[0].legs[0].turni[2].bust).toBe(true);
    p = gioca(p, tot(0), tot(29));
    expect(rim(p, 'anna')).toBe(30);
  });

  it('con le freccette fa bust se si arriva a zero senza doppio', () => {
    let p = partita({ punteggioIniziale: 170 });
    p = gioca(p, tot(150), tot(0)); // anna a 20
    p = registraTurno(p, { tipo: 'freccette', freccette: [S(20)] });
    expect(p.set[0].legs[0].turni[2].bust).toBe(true);
    expect(rim(p, 'anna')).toBe(20);
  });

  it('chiude con le freccette e conta quelle al doppio', () => {
    let p = partita({ punteggioIniziale: 170 });
    p = gioca(p, tot(130), tot(0)); // anna a 40
    p = registraTurno(p, { tipo: 'freccette', freccette: [S(20), D(10)] });
    const t = p.set[0].legs[0].turni[2];
    expect(t.chiusura).toBe(true);
    expect(t.freccetteLanciate).toBe(2);
    expect(t.freccetteAlDoppio).toBe(2);
    expect(p.stato).toBe('finita');
    expect(p.vincitoreId).toBe('anna');
  });

  it('chiede 3 freccette se non si chiude e rifiuta freccette dopo la chiusura', () => {
    const p = partita({ punteggioIniziale: 170 });
    expect(() => registraTurno(p, { tipo: 'freccette', freccette: [T(20)] })).toThrow();
    expect(() => registraTurno(p, { tipo: 'freccette', freccette: [T(20), T(20), D(25), S(1)] })).toThrow();
  });

  it('non permette di chiudere punteggi impossibili o con troppe poche freccette', () => {
    let p = partita({ punteggioIniziale: 301 });
    p = gioca(p, tot(142), tot(0)); // anna a 159
    expect(() => registraTurno(p, tot(159))).toThrow();
    let q = partita({ punteggioIniziale: 170 });
    expect(() => registraTurno(q, tot(170, { freccetteLanciate: 2 }))).toThrow();
    q = registraTurno(q, tot(170, { freccetteLanciate: 3 }));
    expect(q.stato).toBe('finita');
  });

  it('gestisce set e leg e fa ruotare chi inizia', () => {
    // Primo a 2 leg per set, primo a 2 set
    let p = partita({ punteggioIniziale: 170, legPerSet: 2, setPerPartita: 2 });
    p = registraTurno(p, tot(170)); // anna vince leg 1
    expect(statoPartita(p).numeroLeg).toBe(2);
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('bruno');
    p = registraTurno(p, tot(170)); // bruno vince leg 2
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('anna');
    p = registraTurno(p, tot(170)); // anna vince leg 3 e il set 1
    expect(statoPartita(p).numeroSet).toBe(2);
    expect(statoPartita(p).numeroLeg).toBe(1);
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('bruno');
    expect(statoPartita(p).punteggi[0].setVinti).toBe(1);
    p = gioca(p, tot(0), tot(170)); // anna vince leg 1 del set 2
    p = registraTurno(p, tot(170)); // leg 5, inizia anna: vince set 2 e partita
    expect(p.stato).toBe('finita');
    expect(p.vincitoreId).toBe('anna');
  });

  it('annulla anche a cavallo di leg e set', () => {
    let p = partita({ punteggioIniziale: 170, legPerSet: 1, setPerPartita: 2 });
    p = registraTurno(p, tot(170)); // anna vince set 1
    expect(statoPartita(p).numeroSet).toBe(2);
    p = annullaUltimoTurno(p);
    expect(statoPartita(p).numeroSet).toBe(1);
    expect(rim(p, 'anna')).toBe(170);
    expect(p.set[0].vincitoreId).toBeUndefined();
    p = gioca(p, tot(170), tot(0), tot(170)); // anna vince la partita
    expect(p.stato).toBe('finita');
    p = annullaUltimoTurno(p);
    expect(p.stato).toBe('in_corso');
    expect(p.vincitoreId).toBeUndefined();
    expect(annullaUltimoTurno(partita())).toEqual(partita());
  });

  it('funziona anche in solitario', () => {
    let p = partita({ punteggioIniziale: 301 }, ['anna']);
    p = gioca(p, tot(180), tot(81));
    expect(rim(p, 'anna')).toBe(40);
    p = registraTurno(p, tot(40, { freccetteLanciate: 1 }));
    expect(p.stato).toBe('finita');
  });

  it('chi tira per primo: inizia lui e poi si alterna da lui', () => {
    let p = scegliChiInizia(partita({ punteggioIniziale: 170, legPerSet: 3 }, ['anna', 'bruno', 'carla']), 'bruno');
    expect(statoPartita(p).giocatoreDiTurnoId).toBe('bruno');
    p = gioca(p, tot(170, { freccetteLanciate: 3 }));
    expect(p.set[0].legs[1].iniziaGiocatoreId).toBe('carla');
    p = gioca(p, tot(170, { freccetteLanciate: 3 }));
    expect(p.set[0].legs[2].iniziaGiocatoreId).toBe('anna');
  });

  it('sorteggia chi inizia dando a tutti la stessa parte del caso', () => {
    const p = partita({}, ['anna', 'bruno', 'carla']);
    const esce = (n: number) => statoPartita(sorteggiaChiInizia(p, () => n)).giocatoreDiTurnoId;
    expect([0, 0.33, 0.34, 0.66, 0.67, 0.999].map(esce)).toEqual(['anna', 'anna', 'bruno', 'bruno', 'carla', 'carla']);
    expect(sorteggiaChiInizia(p, () => 0.9).giocatori).toEqual(p.giocatori);
  });

  it('chi tira per primo: non si cambia a partita iniziata', () => {
    const p = gioca(partita(), tot(60));
    expect(() => scegliChiInizia(p, 'bruno')).toThrow();
    expect(() => scegliChiInizia(partita(), 'zeno')).toThrow();
  });
});

describe('freccette al doppio possibili', () => {
  it('accetta solo le risposte possibili quando si chiude', () => {
    for (const r of [120, 154, 170]) expect(freccetteAlDoppioPossibili(r, r)).toEqual({ min: 1, max: 1 });
    expect(freccetteAlDoppioPossibili(40, 40, 1)).toEqual({ min: 1, max: 1 });
    expect(freccetteAlDoppioPossibili(40, 40, 3).max).toBe(3);
    expect(freccetteAlDoppioPossibili(100, 100, 3).max).toBe(2);
  });

  it('conta i doppi anche partendo sopra 50', () => {
    expect(freccetteAlDoppioPossibili(60, 20).max).toBe(2);
    expect(freccetteAlDoppioPossibili(100, 60).max).toBe(2);
    expect(freccetteAlDoppioPossibili(501, 60)).toEqual({ min: 0, max: 0 });
    expect(freccetteAlDoppioPossibili(230, 180)).toEqual({ min: 0, max: 0 });
  });

  it('funziona con i bust e con i tre errori sul doppio', () => {
    expect(freccetteAlDoppioPossibili(40, 0)).toEqual({ min: 3, max: 3 });
    expect(freccetteAlDoppioPossibili(40, 45)).toEqual({ min: 1, max: 3 });
    expect(freccetteAlDoppioPossibili(60, 59).max).toBe(2);
  });
});

it('un bust vale 3 freccette in tutti e due i modi di inserire', () => {
  const inizio = { punteggioIniziale: 170 as const };
  const a = gioca(partita(inizio), tot(150), tot(0), tot(60));
  const b = gioca(partita(inizio), tot(150), tot(0), { tipo: 'freccette', freccette: [T(20)] });
  for (const p of [a, b]) expect(p.set[0].legs[0].turni[2]).toMatchObject({ bust: true, freccetteLanciate: 3 });
});

describe('annulla freccetta per freccetta', () => {
  it('riapre il turno togliendo solo l\'ultima freccetta', () => {
    const p = gioca(partita(), { tipo: 'freccette', freccette: [T(20), S(20), S(5)] });
    const r = annullaUltimaFreccetta(p);
    expect(r.freccette).toEqual([T(20), S(20)]);
    expect(statoPartita(r.partita).giocatoreDiTurnoId).toBe('anna');
    expect(rim(r.partita, 'anna')).toBe(501);
  });

  it('riapre anche una partita finita e non inventa freccette per i totali', () => {
    const p = gioca(partita({ punteggioIniziale: 170 }), { tipo: 'freccette', freccette: [T(20), T(20), D(25)] });
    expect(p.stato).toBe('finita');
    expect(annullaUltimaFreccetta(p)).toMatchObject({ partita: { stato: 'in_corso' }, freccette: [T(20), T(20)] });
    expect(annullaUltimaFreccetta(gioca(partita(), tot(60))).freccette).toEqual([]);
    expect(annullaUltimaFreccetta(partita()).freccette).toEqual([]);
  });
});

describe('resa', () => {
  it('dà la vittoria senza aggiungere tiri e si può annullare', () => {
    const p = gioca(partita(), tot(100), tot(60));
    const r = terminaPerResa(p, 'bruno');
    expect(r).toMatchObject({ stato: 'finita', vincitoreId: 'bruno', set: p.set });
    expect(finitaPerResa(r)).toBe(true);
    expect(annullaUltimaFreccetta(r)).toEqual({ partita: p, freccette: [] });
    expect(() => terminaPerResa(r, 'anna')).toThrow();
    expect(() => terminaPerResa(p, 'carlo')).toThrow();
  });

  it('subito dopo un leg vinto non riapre quel leg', () => {
    const p = gioca(partita({ punteggioIniziale: 170, legPerSet: 2 }), tot(170));
    expect(annullaUltimoTurno(terminaPerResa(p, 'anna'))).toEqual(p);
  });

  it('una partita chiusa ai doppi non è una resa', () => {
    expect(finitaPerResa(gioca(partita({ punteggioIniziale: 170 }), tot(170)))).toBe(false);
  });
});

describe('correzione di un turno vecchio', () => {
  const turni = (p: Partita) => p.set.at(-1)!.legs.at(-1)!.turni;

  it('cambia i punti rimasti e lascia uguali i turni dopo', () => {
    const p = gioca(partita(), tot(60), tot(45), tot(100), tot(41), tot(26));
    const dopo = correggiTurno(p, 0, tot(140));
    expect(turni(dopo).map((t) => t.punteggio)).toEqual([140, 45, 100, 41, 26]);
    expect(turni(dopo).filter((t) => t.giocatoreId === 'anna').map((t) => t.rimanentePrima)).toEqual([501, 361, 261]);
    expect(rim(dopo, 'anna')).toBe(235);
    expect(rim(dopo, 'bruno')).toBe(rim(p, 'bruno'));
    expect(statoPartita(dopo).giocatoreDiTurnoId).toBe('bruno');
    // La partita di partenza non cambia.
    expect(rim(p, 'anna')).toBe(315);
  });

  it('corregge solo il leg in corso, anche l\'ultimo turno', () => {
    let p = gioca(partita({ punteggioIniziale: 170, legPerSet: 2 }), tot(170, { freccetteLanciate: 3 }));
    p = gioca(p, tot(60), tot(80));
    const dopo = correggiTurno(p, 1, tot(100));
    expect(dopo.set[0].legs[0]).toEqual(p.set[0].legs[0]);
    expect(statoPartita(dopo).punteggi.map((x) => x.rimanente)).toEqual([70, 110]);
  });

  it('con le freccette, uno sballo e ritorno', () => {
    let p = gioca(partita({ punteggioIniziale: 170 }), tot(130), tot(0)); // anna a 40
    p = gioca(p, { tipo: 'freccette', freccette: [S(20), S(10), S(0)] }, tot(0));
    const sballo = correggiTurno(p, 2, { tipo: 'freccette', freccette: [T(20)] });
    expect(turni(sballo)[2]).toMatchObject({ bust: true, punteggio: 0, freccetteLanciate: 3 });
    expect(rim(sballo, 'anna')).toBe(40);
    expect(rim(correggiTurno(sballo, 2, tot(30, { freccetteAlDoppio: 1 })), 'anna')).toBe(10);
  });

  it('rifiuta una chiusura o un turno dopo che non ci sta più', () => {
    const p = gioca(partita({ punteggioIniziale: 170 }), tot(60), tot(0), tot(60), tot(0)); // anna a 50
    expect(() => correggiTurno(p, 0, tot(170))).toThrow(/finirebbe/);
    expect(() => correggiTurno(p, 0, tot(110))).toThrow(/60/);
    expect(() => correggiTurno(p, 0, tot(109))).toThrow(/60/);
    expect(rim(correggiTurno(p, 0, tot(108)), 'anna')).toBe(2);
    expect(() => correggiTurno(p, 9, tot(1))).toThrow();
    expect(() => correggiTurno(terminaPerResa(p, 'anna'), 0, tot(1))).toThrow();
  });

  it('ricalcola le freccette al doppio dei turni dopo', () => {
    // anna: 501-441=60 non basta, si parte da 170: 110 → 60, poi S20 S0 S0 con 40 davanti = 2 al doppio.
    let p = gioca(partita({ punteggioIniziale: 170 }), tot(110), tot(0));
    p = gioca(p, { tipo: 'freccette', freccette: [S(20), S(0), S(0)] }, tot(0));
    expect(turni(p)[2].freccetteAlDoppio).toBe(2);
    const dopo = correggiTurno(p, 0, tot(50));
    expect(turni(dopo)[2]).toMatchObject({ freccetteAlDoppio: 0, rimanentePrima: 120, punteggio: 20 });
    expect(turni(dopo)[2].freccette).toHaveLength(3);
    // Con il totale si resta tra le risposte possibili.
    let q = gioca(partita({ punteggioIniziale: 170 }), tot(130), tot(0));
    q = gioca(q, tot(0, { freccetteAlDoppio: 3 }), tot(0));
    expect(turni(correggiTurno(q, 0, tot(0)))[2].freccetteAlDoppio).toBe(0);
  });

  it('uno sballo dopo resta tale anche se le freccette non lo spiegano più', () => {
    let p = gioca(partita({ punteggioIniziale: 170 }), tot(150), tot(0));
    p = gioca(p, { tipo: 'freccette', freccette: [T(20)] }, tot(0));
    const dopo = correggiTurno(p, 0, tot(50));
    expect(turni(dopo)[2]).toMatchObject({ bust: true, punteggio: 0, rimanentePrima: 120 });
    expect(turni(dopo)[2].freccette).toBeUndefined();
    expect(rim(dopo, 'anna')).toBe(120);
  });
});
