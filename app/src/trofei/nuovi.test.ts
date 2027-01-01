import { creaPartita, registraTurno, type Giocatore } from '@dartcave/core';
import { expect, it } from 'vitest';
import { annunciDi, trofeiNuovi } from './nuovi';

const io: Giocatore = { id: 'io', nome: 'Io', creatoIl: '', mio: { online: { utente: 'u1', nome: 'Io' } } };
const partita = (id: string, giorno: number, suo = 'io') => registraTurno(creaPartita({
  id, creataIl: new Date(Date.UTC(2027, 0, giorno)).toISOString(), giocatori: [{ id: suo, nome: 'Io' }, { id: 'lui', nome: 'Lui' }],
  impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
}), { tipo: 'totale', punteggio: 170, freccetteLanciate: 3, freccetteAlDoppio: 1 });

it('annuncia solo i trofei vinti adesso, i più difficili per primi e non più di tre', () => {
  const prima = partita('a', 1);
  const gruppi = trofeiNuovi(prima, [io], []);
  expect(gruppi).toHaveLength(1);
  const visti = new Set<string>();
  const annunci = annunciDi(gruppi, 'a', visti);
  expect(annunci).toHaveLength(4);
  expect(annunci[0]).toMatchObject({ chiave: 'bf' });
  expect(annunci[3]).toMatchObject({ altri: gruppi[0].nuovi.length - 3 });
  // Dopo un tiro corretto non si ripetono.
  expect(annunciDi(gruppi, 'a', visti)).toEqual([]);
  // La partita dopo, anche online, non dà di nuovo gli stessi.
  expect(trofeiNuovi(partita('b', 2, 'u1'), [io], [prima])).toEqual([]);
});
