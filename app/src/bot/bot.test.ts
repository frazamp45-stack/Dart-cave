import { annullaUltimoTurno, creaPartita, registraTurno, statoPartita, terminaPerResa, valoreFreccetta, type DatiBot, type Freccetta, type Partita } from '@dartcave/core';
import { partiteFiltrate, statisticheGiocatore } from '@dartcave/stats';
import { describe, expect, it } from 'vitest';
import { LIVELLI, SCALA, SPECIALI, quantoForte } from './livelli';
import { creaGemello } from './gemello';
import { dadoDa, freccettaIn, mira, miraDi, puntoDi, tira } from './motore';
import { annullaTiro, botDiTurno, haTiriDaAnnullare, preparaControBot, tiroDelBot, ultimeSfide } from './partita';

/** Sempre gli stessi numeri: i test non cambiano da una volta all'altra. */
function dado(seme = 7) {
  return () => {
    seme = (seme * 16807) % 2147483647;
    return (seme - 1) / 2147483646;
  };
}

function turnoBot(bot: DatiBot, rimanente: number, giro: number, caso: () => number): Freccetta[] {
  const f: Freccetta[] = [];
  let r = rimanente;
  while (f.length < 3 && r >= 2) {
    f.push(tira(bot, r, (3 - f.length) as 1 | 2 | 3, giro, caso).freccetta);
    r -= valoreFreccetta(f[f.length - 1]);
  }
  return f;
}

const persona = { id: 'fra', nome: 'Fra', creatoIl: '2026-12-25T10:00:00Z' };
const impostazioni = { punteggioIniziale: 501, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' } as const;
const nuova = () => preparaControBot(persona, LIVELLI[4], impostazioni);

describe('mira e bersaglio', () => {
  it('il centro di ogni zona vale quella zona', () => {
    for (let settore = 1; settore <= 20; settore++) for (const moltiplicatore of [1, 2, 3] as const) {
      const f = { settore, moltiplicatore } as Freccetta;
      expect(freccettaIn(puntoDi(f))).toEqual(f);
    }
    for (const f of [{ settore: 25, moltiplicatore: 1 }, { settore: 25, moltiplicatore: 2 }, { settore: 0, moltiplicatore: 1 }] as Freccetta[]) {
      expect(freccettaIn(puntoDi(f))).toEqual(f);
    }
  });

  it('non mira mai a uno sballo', () => {
    for (let r = 2; r <= 501; r++) for (const n of [1, 2, 3] as const) {
      for (const preferito of [undefined, 1, 8, 20]) {
        const f = mira(r, n, preferito);
        const dopo = r - valoreFreccetta(f);
        expect(dopo === 0 ? f.moltiplicatore === 2 : dopo >= 2, `${r} con ${n}, preferito ${preferito}`).toBe(true);
      }
    }
  });
});

/** Partite da un leg giocate dal bot da solo, salvate con l'id di `chi`. */
function daSolo(bot: DatiBot, chi: { id: string; nome: string }, quante: number, caso: () => number): Partita[] {
  return Array.from({ length: quante }, (_, i) => {
    let p = creaPartita({ id: String(i), creataIl: new Date(2026, 0, 1, 0, i).toISOString(), giocatori: [chi], impostazioni });
    while (p.stato === 'in_corso') {
      const giro = p.set[0].legs[0].turni.length;
      p = registraTurno(p, { tipo: 'freccette', freccette: turnoBot(bot, statoPartita(p).punteggi[0].rimanente, giro, caso) });
    }
    return p;
  });
}

it('venti livelli, dal più scarso al più forte, con la media promessa', () => {
  const caso = dado();
  const scala = LIVELLI.filter((l) => !l.speciale);
  expect(scala).toHaveLength(SCALA);
  expect(scala.map((l) => l.id)).toEqual(Array.from({ length: 20 }, (_, i) => `bot-${i + 1}`));
  LIVELLI.forEach((l, i) => {
    if (i && (!l.speciale || l.dati.grado > 1)) expect(l.media).toBeGreaterThan(LIVELLI[i - 1].media);
    const { media } = statisticheGiocatore(daSolo(l.dati, persona, 300, caso), 'fra');
    expect(Math.abs(media - l.media), `${l.nome}: ${media}`).toBeLessThan(3);
  });
});

describe('il Fungaiolo', () => {
  const suoi = LIVELLI.filter((l) => l.dati.personaggio === 'fungaiolo');
  const zero = () => 0;

  it('sta negli speciali, con quattro livelli suoi e gli id dopo quelli della scala', () => {
    expect(SPECIALI).toEqual(['fungaiolo']);
    expect(suoi.map((l) => l.id)).toEqual(['bot-21', 'bot-22', 'bot-23', 'bot-24']);
    expect(quantoForte(suoi[2])).toBe('Livello 3 di 4 · media 60');
  });

  it('segna con 19 e 17, mai col 20, e non mira mai a uno sballo', () => {
    const caso = dado();
    const visti = new Set(Array.from({ length: 200 }, () => miraDi(suoi[0].dati, 501, 3, caso).settore));
    expect([...visti].sort()).toEqual([17, 19]);
    for (let r = 2; r <= 501; r++) for (const n of [1, 2, 3] as const) {
      const f = miraDi(suoi[0].dati, r, n, caso);
      const dopo = r - valoreFreccetta(f);
      expect(dopo === 0 ? f.moltiplicatore === 2 : dopo >= 2, `${r} con ${n}`).toBe(true);
    }
  });

  it('allunga il giro pur di chiudere sui suoi doppi', () => {
    for (let r = 6; r <= 130; r++) {
      let resto = r;
      let ultima: Freccetta | undefined;
      for (let i = 0; i < 9 && resto > 0; i++) { ultima = miraDi(suoi[0].dati, resto, 1, zero); resto -= valoreFreccetta(ultima); }
      expect(resto, `${r}`).toBe(0);
      expect([3, 17, 19], `${r}`).toContain(ultima!.settore);
      expect(ultima!.moltiplicatore).toBe(2);
    }
    expect(miraDi(suoi[0].dati, 40, 3, zero)).toEqual({ settore: 2, moltiplicatore: 1 });
  });
});

describe('il Gemello', () => {
  it('senza partite parte da un giocatore medio', () => {
    expect(creaGemello([], 'fra')).toMatchObject({ partite: 0, prime9: 42, doppi: 0.12 });
  });

  it('gioca come il giocatore da cui impara', () => {
    for (const l of [LIVELLI[3], LIVELLI[9], LIVELLI[17]]) {
      const caso = dado(l.livello);
      const g = creaGemello(daSolo(l.dati, persona, 20, caso), 'fra');
      const lui = statisticheGiocatore(daSolo(g.dati, persona, 300, caso), 'fra');
      expect(g.partite).toBe(20);
      expect(Math.abs(lui.media - l.media), `${l.nome}: ${lui.media}`).toBeLessThan(8);
    }
  });

  it('conta solo le ultime venti partite, bot compresi', () => {
    const caso = dado();
    const vecchie = daSolo(LIVELLI[0].dati, persona, 20, caso);
    const nuove = daSolo(LIVELLI[19].dati, persona, 20, caso).map((p) => ({ ...p, id: 'n' + p.id, creataIl: p.creataIl.replace('2026', '2027').replace('2025', '2026') }));
    expect(creaGemello([...vecchie, ...nuove], 'fra').prime9).toBeCloseTo(creaGemello(nuove, 'fra').prime9);
  });
});

describe('partita contro un bot', () => {
  const sessanta = { tipo: 'freccette', freccette: Array(3).fill({ settore: 20, moltiplicatore: 1 }) } as const;

  it('dopo la persona tocca al bot', () => {
    const p = nuova();
    expect(botDiTurno(p)).toBeUndefined();
    expect(botDiTurno(registraTurno(p, { ...sessanta, freccette: [...sessanta.freccette] }))?.id).toBe('bot-5');
  });

  it('annullando si torna all’ultima freccetta della persona, non a quella del bot', () => {
    const uno = registraTurno(nuova(), { tipo: 'freccette', freccette: [...sessanta.freccette] });
    const due = registraTurno(uno, { tipo: 'totale', punteggio: 45 });
    const { partita, freccette } = annullaTiro(due);
    expect(statoPartita(partita)).toMatchObject({ giocatoreDiTurnoId: 'fra', punteggi: [{ rimanente: 501 }, { rimanente: 501 }] });
    expect(freccette).toHaveLength(2);
  });

  const totale = (p: Partita, punteggio: number) => registraTurno(p, { tipo: 'totale', punteggio });
  /** Il bot fa il suo turno come al tavolo. */
  const tiraIlBot = (p: Partita) => {
    const bot = botDiTurno(p)!;
    const freccette: Freccetta[] = [];
    while (freccette.length < 3) freccette.push(tiroDelBot(p, bot, freccette).freccetta);
    return registraTurno(p, { tipo: 'freccette', freccette });
  };
  const turniBot = (p: Partita) => p.set[0].legs[0].turni.filter((t) => t.giocatoreId === 'bot-5');

  it('correggendo il proprio turno il bot ripete le stesse freccette', () => {
    for (let i = 0; i < 50; i++) {
      const p = nuova();
      const prima = tiraIlBot(totale(tiraIlBot(totale(p, 60)), 45));
      // Un turno indietro, con la partita riletta dal telefono come dopo un'uscita.
      const riletta: Partita = JSON.parse(JSON.stringify(annullaTiro(prima).partita));
      expect(turniBot(tiraIlBot(totale(riletta, 41)))).toEqual(turniBot(prima));
      // Due turni indietro.
      const inizio = annullaTiro(annullaTiro(prima).partita).partita;
      expect(turniBot(tiraIlBot(totale(tiraIlBot(totale(inizio, 100)), 7)))).toEqual(turniBot(prima));
    }
  });

  it('in partite diverse il bot tira in modo diverso', () => {
    const tiri = Array.from({ length: 50 }, () => JSON.stringify(turniBot(tiraIlBot(totale(nuova(), 60)))));
    expect(new Set(tiri).size).toBeGreaterThan(25);
  });

  it('il dado di ogni freccetta è equilibrato', () => {
    const n = 20000;
    const primi: number[] = [], secondi: number[] = [];
    for (let i = 0; i < n; i++) { const d = dadoDa(`partita/1/1/${i >> 2}/${i & 3}`); primi.push(d()); secondi.push(d()); }
    const media = (v: number[]) => v.reduce((a, b) => a + b, 0) / n;
    expect(media(primi)).toBeCloseTo(0.5, 1);
    expect(media(secondi)).toBeCloseTo(0.5, 1);
    expect(Math.abs(media(primi.map((x, i) => (x - 0.5) * (secondi[i] - 0.5))))).toBeLessThan(0.003);
    expect(Math.abs(media(primi.map((x, i) => (x - 0.5) * (primi[(i + 1) % n] - 0.5))))).toBeLessThan(0.003);
  });

  it('se ha tirato solo il bot non c’è niente da annullare', () => {
    const p = nuova();
    const inizia: Partita = { ...p, set: [{ legs: [{ iniziaGiocatoreId: 'bot-5', turni: [] }] }] };
    const dopo = registraTurno(inizia, { tipo: 'totale', punteggio: 26 });
    expect(haTiriDaAnnullare(dopo)).toBe(false);
    expect(annullaTiro(dopo).partita).toBe(dopo);
  });

  it('annullando una resa si riprende da dove si era', () => {
    const p = registraTurno(nuova(), { tipo: 'totale', punteggio: 60 });
    expect(annullaTiro(terminaPerResa(p, 'bot-5')).partita).toEqual(p);
    expect(annullaUltimoTurno(p).set[0].legs[0].turni).toHaveLength(0);
  });

  it('non entra nelle statistiche delle sfide vere', () => {
    const bot = terminaPerResa(registraTurno(nuova(), { tipo: 'totale', punteggio: 180 }), 'fra');
    const vera = terminaPerResa(registraTurno(creaPartita({ id: 'v', impostazioni, giocatori: [{ id: 'fra', nome: 'Fra' }, { id: 'ale', nome: 'Ale' }] }), { tipo: 'totale', punteggio: 60 }), 'ale');
    expect(partiteFiltrate([bot, vera], 'fra')).toEqual([vera]);
    expect(partiteFiltrate([bot, vera], 'fra', { avversari: 'bot' })).toEqual([bot]);
    expect(statisticheGiocatore([bot, vera], 'fra')).toMatchObject({ partiteGiocate: 1, partiteVinte: 0, media: 60 });
  });
});

it('ricorda per ogni bot l’ultimo livello sfidato da chi gioca', () => {
  const sfida = (chi: typeof persona, livello: number, giorno: number): Partita =>
    ({ ...preparaControBot(chi, LIVELLI[livello - 1], impostazioni), creataIl: `2027-01-0${giorno}T10:00:00Z` });
  const altra = { ...persona, id: 'ale' };
  const partite = [sfida(persona, 2, 3), sfida(persona, 4, 1), sfida(persona, 7, 2), sfida(altra, 20, 4)];
  expect(ultimeSfide(partite, 'fra')).toEqual({ personaggio: 'turista', gradi: { turista: 2, birretta: 3 } });
  expect(ultimeSfide(partite, 'nessuno')).toEqual({ personaggio: undefined, gradi: {} });
});
