import { andamentoDi, VARIANTI, type Minigioco } from '@dartcave/core';
import { expect, it } from 'vitest';
import { aSorte, GIOCHI, GRUPPI, giroNuovo, inParole, nuovoAllenamento, passoDopo, ROUTINE } from './catalogo';

it('ogni minigioco e ogni variante hanno nome e durata, e stanno in elenco una volta', () => {
  for (const [gioco, varianti] of Object.entries(VARIANTI)) expect(Object.keys(GIOCHI[gioco as Minigioco].varianti).sort()).toEqual([...varianti].sort());
  expect(GRUPPI.flatMap((g) => g.giochi).sort()).toEqual(Object.keys(VARIANTI).sort());
});

it('le routine vanno avanti fino all’ultimo passo, tutte nello stesso giro', () => {
  for (const r of ROUTINE) {
    let al = nuovoAllenamento(r.passi[0], [{ id: 'io', nome: 'Io' }], giroNuovo(r));
    const fatti = [al];
    for (let d = passoDopo(al); d; d = passoDopo(al)) fatti.push(al = nuovoAllenamento(d.passo, al.giocatori, d.routine));
    expect(fatti.map(({ gioco, variante }) => ({ gioco, variante }))).toEqual(r.passi);
    expect(new Set(fatti.map((x) => x.routine!.giro)).size).toBe(1);
    expect(fatti.every((x) => andamentoDi(x).attivoId === 'io')).toBe(true);
  }
});

it('scrive i risultati con la loro unità', () => {
  expect([inParole('doppi', 1), inParole('caso', 4), inParole('scala', 0), inParole('punti', 325)]).toEqual(['1 freccetta', '4 su 10', 'nessuna chiusa', '325 punti']);
});

it('il riscaldamento può far uscire tutti i minigiochi, tranne l’ultimo', () => {
  const usciti = Array.from({ length: 7 }, (_, i) => aSorte('giro', () => i / 7));
  expect(new Set(usciti.map((p) => p.gioco)).size).toBe(7);
  expect(usciti.some((p) => p.gioco === 'giro')).toBe(false);
  for (const p of usciti) expect(GIOCHI[p.gioco].varianti[p.variante]).toBeDefined();
});
