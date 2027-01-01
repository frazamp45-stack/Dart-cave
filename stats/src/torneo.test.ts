import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, terminaPerResa, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { statisticheSimpatiche, statisticheTorneo, TIRI_MINIMI_DOPPIO } from './torneo';

const tot = (punteggio: number, extra: object = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });
const fr = (...f: [number, 1 | 2 | 3][]): InputTurno => ({
  tipo: 'freccette',
  freccette: f.map(([settore, moltiplicatore]) => ({ settore, moltiplicatore }) as Freccetta),
});

let giorno = 0;
function gioca(turni: InputTurno[], o: { punti?: 501 | 301 | 170; leg?: number; soli?: boolean } = {}): Partita {
  giorno++;
  let p = creaPartita({
    id: `p${giorno}`,
    creataIl: new Date(Date.UTC(2026, 0, giorno, 12)).toISOString(),
    impostazioni: { punteggioIniziale: o.punti ?? 170, legPerSet: o.leg ?? 1, setPerPartita: 1, formatoScelto: 'primoA' },
    giocatori: o.soli ? [{ id: 'io', nome: 'Io' }] : [{ id: 'io', nome: 'Io' }, { id: 'lui', nome: 'Lui' }],
  });
  for (const t of turni) p = registraTurno(p, t);
  return p;
}
const vinco = () => gioca([tot(170)]);
const perdo = () => gioca([tot(0), tot(170)]);

describe('statistiche da torneo', () => {
  it('distingue i leg iniziati dai break e conta i cappotti', () => {
    // Inizio io e vinco; inizia lui e vinco ancora: 2-0.
    const cappotto = gioca([tot(170), tot(0), tot(170)], { leg: 2 });
    const s = statisticheTorneo([cappotto, perdo()], 'io');
    expect(s).toMatchObject({ legIniziati: 2, legIniziatiVinti: 1, legIniziatiDaAltri: 1, break: 1, differenzaLeg: 1, cappotti: 1 });
    expect(statisticheTorneo([cappotto], 'lui')).toMatchObject({ break: 0, differenzaLeg: -2, cappotti: 0 });
  });

  it('un solo leg vinto non è un cappotto', () => {
    expect(statisticheTorneo([vinco()], 'io').cappotti).toBe(0);
  });

  it('conta le vittorie di fila in ordine di data', () => {
    const lista = [vinco(), vinco(), vinco(), perdo(), vinco()];
    expect(statisticheTorneo([...lista].reverse(), 'io')).toMatchObject({ serieVittorieMigliore: 3, serieVittorieAttuale: 1 });
  });

  it('tiene i record di partita e i leg da 9 freccette', () => {
    const perfetto = gioca([tot(180), tot(26), tot(180), tot(26), tot(141)], { punti: 501 });
    const s = statisticheTorneo([vinco(), perfetto], 'io');
    expect(s.legDa9Freccette).toBe(1);
    expect(s.piu180InPartita).toMatchObject({ valore: 2, partitaId: perfetto.id });
    expect(s.mediaMigliorePartita).toMatchObject({ valore: 170 });
  });

  it('una partita finita per resa non fa record di media', () => {
    const aperta = gioca([tot(180)], { punti: 501 });
    const resa = terminaPerResa(aperta, 'io');
    expect(statisticheTorneo([resa], 'io').mediaMigliorePartita).toBeUndefined();
  });

  it('senza partite non inventa record', () => {
    const s = statisticheTorneo([], 'io');
    expect(s.mediaMigliorePartita).toBeUndefined();
    expect(s.serieVittorieMigliore).toBe(0);
  });

  it('una partita da soli non conta come vittoria di fila', () => {
    expect(statisticheTorneo([gioca([tot(170)], { soli: true })], 'io')).toMatchObject({ serieVittorieMigliore: 0, legIniziati: 0 });
  });
});

describe('statistiche simpatiche', () => {
  it('trova il record di errori al doppio prima di chiudere, anche con i totali', () => {
    const p = gioca([tot(130), tot(0), tot(0, { freccetteAlDoppio: 3 }), tot(0), tot(40, { freccetteLanciate: 2, freccetteAlDoppio: 2 })]);
    expect(statisticheSimpatiche([vinco(), p], 'io').piuErroriPrimaDiChiudere).toMatchObject({ valore: 4, partitaId: p.id });
    expect(statisticheSimpatiche([vinco()], 'io').piuErroriPrimaDiChiudere).toBeUndefined();
  });

  it('conta leg buttati, sballi, 26 e volte rimasto a 2', () => {
    // 170 → 144 → 2 → sballo → lui chiude.
    const p = gioca([tot(26), tot(0), tot(142), tot(0), tot(20, { freccetteAlDoppio: 1 }), tot(170)]);
    expect(statisticheSimpatiche([p], 'io')).toMatchObject({ ventisei: 1, volteRimastoA2: 1, sballi: 1, legButtati: 1 });
  });

  it('misura la rimonta solo nei leg vinti e a turni pari', () => {
    // Dopo un turno a testa sono indietro di 100, poi chiudo.
    const p = gioca([tot(0), tot(100), tot(170)]);
    expect(statisticheSimpatiche([p], 'io').rimontaMigliore?.valore).toBe(100);
    expect(statisticheSimpatiche([p], 'lui').rimontaMigliore).toBeUndefined();
    expect(statisticheSimpatiche([vinco()], 'io').rimontaMigliore).toBeUndefined();
  });

  it('conta tiri e centri di ogni doppio solo dalle singole freccette', () => {
    // 40: fuori, S20 (resta 20), D10.
    const p = gioca([tot(130), tot(0), fr([0, 1], [20, 1], [10, 2])]);
    const s = statisticheSimpatiche([p], 'io');
    expect(s.perDoppio).toEqual({ D20: { tiri: 2, centri: 0 }, D10: { tiri: 1, centri: 1 } });
    expect(s.fuoriBersaglio).toBe(1);
    expect(s.doppioMaledetto).toBeUndefined();
  });

  it('da 50 il 10 singolo è una preparazione, non un bull sbagliato', () => {
    const p = gioca([tot(120), tot(0), fr([10, 1], [20, 2])]);
    expect(statisticheSimpatiche([p], 'io').perDoppio).toEqual({ D20: { tiri: 1, centri: 1 } });
  });

  it('sceglie doppio del cuore e maledetto solo con abbastanza tiri', () => {
    const d20 = () => gioca([tot(130), tot(0), fr([20, 2])]);
    const d16 = () => gioca([tot(138), tot(0), fr([0, 1], [0, 1], [16, 2])]);
    const partite = [...Array.from({ length: TIRI_MINIMI_DOPPIO }, d20), ...Array.from({ length: 4 }, d16)];
    expect(statisticheSimpatiche(partite, 'io')).toMatchObject({ doppioDelCuore: 'D20', doppioMaledetto: 'D16' });
    expect(statisticheSimpatiche(partite.slice(0, 11), 'io').doppioMaledetto).toBeUndefined();
  });
});
