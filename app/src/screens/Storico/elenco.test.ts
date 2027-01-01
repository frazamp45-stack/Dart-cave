import { creaPartita, type Partita } from '@dartcave/core';
import { expect, it } from 'vitest';
import { filtra, perGiorno, unisci } from './elenco';

const io = { telefono: 'f', utente: 'F' };
const leg = (vincitoreId: string) => ({ iniziaId: 'f', turni: [], vincitoreId });

function partita(id: string, giorno: string, ids: string[], vinti: string[], altro: Partial<Partita> = {}): Partita {
  const nomi: Record<string, string> = { f: 'Francesco', F: 'Francesco', a: 'Alessio', A: 'Alessio', M: 'Michele' };
  const p = creaPartita({ id, giocatori: ids.map((g) => ({ id: g, nome: nomi[g] ?? g })),
    impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'primoA' } });
  return { ...p, creataIl: `${giorno}T12:00:00.000Z`, stato: 'finita', vincitoreId: vinti.at(-1), set: [{ legs: vinti.map(leg) }], ...altro } as Partita;
}

const righe = unisci(
  [partita('1', '2026-12-30', ['a', 'f'], ['a', 'f', 'a']), partita('2', '2026-12-31', ['f', 'a'], [], { stato: 'abbandonata', vincitoreId: undefined })],
  [partita('3', '2027-01-01', ['A', 'F'], ['F', 'A', 'F'], { origine: 'online' }), partita('4', '2027-01-01', ['A', 'M'], ['A', 'A'], { origine: 'online' })],
  io,
);

it('unisce telefono e online dalla più recente, senza le sfide tra gli altri', () => {
  expect(righe.map((r) => [r.p.id, r.provenienza, r.nomi.join(), r.esito, r.risultato])).toEqual([
    ['3', 'Online', 'Alessio', 'V', '2–1'],
    ['2', 'Locale', 'Alessio', undefined, undefined],
    ['1', 'Locale', 'Alessio', 'P', '1–2'],
  ]);
});

it('filtra per provenienza e avversario, e divide per giorno', () => {
  expect(filtra(righe, 'Locale', 'Alessio').map((r) => r.p.id)).toEqual(['2', '1']);
  expect(filtra(righe, 'Tutte', 'Michele')).toEqual([]);
  expect(perGiorno(righe, new Date(2027, 0, 1, 18)).map((g) => g.giorno)).toEqual(['Oggi', 'Ieri', 'mercoledì 30 dicembre 2026']);
});

it('senza chi usa l’app il risultato è di chi ha vinto', () => {
  expect(unisci([partita('5', '2026-12-30', ['a', 'f'], ['f', 'f'])], [], {})[0]).toMatchObject({ nomi: ['Francesco', 'Alessio'], risultato: '2–0', esito: undefined });
});
