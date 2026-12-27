import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, type Partita } from '@dartcave/core';
import { andamento, classifica, inizioSettimana, settimaneInTesta } from './periodi';

/** Partita da 170 vinta al primo turno da `vince` (che inizia), contro `perde`. */
function vittoria(id: string, data: string, vince: string, perde: string): Partita {
  const p = creaPartita({
    id,
    creataIl: data,
    impostazioni: { punteggioIniziale: 170, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
    giocatori: [{ id: vince, nome: vince }, { id: perde, nome: perde }],
  });
  return registraTurno(p, { tipo: 'totale', punteggio: 170, freccetteAlDoppio: 1 });
}

/** Partita da 301: chi inizia fa 180 e poi chiude 121, l'altro fa `punti` per turno. */
function conMedia(id: string, data: string, vince: string, perde: string, punti: number): Partita {
  let p = creaPartita({
    id,
    creataIl: data,
    impostazioni: { punteggioIniziale: 301, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' },
    giocatori: [{ id: vince, nome: vince }, { id: perde, nome: perde }],
  });
  for (const t of [180, punti, 121]) p = registraTurno(p, { tipo: 'totale', punteggio: t, freccetteAlDoppio: t === 121 ? 1 : undefined });
  return p;
}

describe('statistiche nel tempo', () => {
  it('trova il lunedì della settimana', () => {
    expect(inizioSettimana(new Date(2026, 11, 19, 15)).getDate()).toBe(14); // sab 19/12 → lun 14/12
    expect(inizioSettimana(new Date(2026, 11, 14, 0)).getDate()).toBe(14);
    expect(inizioSettimana(new Date(2026, 11, 13, 23)).getDate()).toBe(7); // dom → lun precedente
  });

  it('calcola l\u2019andamento per mese e per settimana', () => {
    const partite = [
      vittoria('1', new Date(2026, 0, 5, 20).toISOString(), 'fra', 'ale'),
      vittoria('2', new Date(2026, 0, 20, 20).toISOString(), 'ale', 'fra'),
      vittoria('3', new Date(2026, 2, 3, 20).toISOString(), 'fra', 'ale'),
    ];
    const mesi = andamento(partite, 'fra', 'mese');
    expect(mesi.map((m) => m.inizio.getMonth())).toEqual([0, 2]);
    expect(mesi[0].statistiche.partiteGiocate).toBe(2);
    expect(mesi[0].statistiche.partiteVinte).toBe(1);
    expect(andamento(partite, 'fra', 'settimana')).toHaveLength(3);
  });

  it('fa la classifica con minimo di partite e parità', () => {
    const partite = [
      conMedia('1', new Date(2026, 4, 4, 20).toISOString(), 'fra', 'ale', 60),
      conMedia('2', new Date(2026, 4, 5, 20).toISOString(), 'ale', 'fra', 100),
      vittoria('3', new Date(2026, 4, 6, 20).toISOString(), 'marco', 'ale'),
    ];
    // un 180 a testa per fra e ale, nessuno per marco
    const centottanta = classifica(partite, ['fra', 'ale', 'marco'], 'centottanta');
    expect(centottanta.map((r) => [r.giocatoreId, r.posizione])).toEqual([
      ['fra', 1],
      ['ale', 1],
      ['marco', 3],
    ]);
    const media = classifica(partite, ['fra', 'ale', 'marco'], 'media', {}, 2);
    expect(media.map((r) => r.giocatoreId)).toEqual(['fra', 'ale']); // marco ha 1 sola partita
    expect(media[0].valore).toBeGreaterThan(media[1].valore);
  });

  it('conta le settimane in testa', () => {
    const partite = [
      vittoria('1', new Date(2026, 4, 4, 20).toISOString(), 'fra', 'ale'), // settimana 1: fra
      vittoria('2', new Date(2026, 4, 11, 20).toISOString(), 'ale', 'fra'), // settimana 2: pari (1-1)
      vittoria('3', new Date(2026, 4, 18, 20).toISOString(), 'ale', 'fra'), // settimana 3: ale
    ];
    expect(settimaneInTesta(partite, ['fra', 'ale'], 'partiteVinte', { finestraSettimane: 4 })).toEqual({ fra: 2, ale: 2 });
    expect(settimaneInTesta(partite, ['fra', 'ale'], 'partiteVinte', { finestraSettimane: 1 })).toEqual({ fra: 1, ale: 2 });
  });

  it('se sono tutti a zero nessuno è in testa', () => {
    const partite = [vittoria('1', new Date(2026, 4, 6, 20).toISOString(), 'fra', 'ale')];
    expect(settimaneInTesta(partite, ['fra', 'ale'], 'centottanta')).toEqual({ fra: 0, ale: 0 });
  });
});
