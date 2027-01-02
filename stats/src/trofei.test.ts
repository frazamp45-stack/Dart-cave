import { describe, expect, it } from 'vitest';
import { creaPartita, registraTurno, terminaPerResa, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { DA_BOT, OBIETTIVI, TRAGUARDI, calcolaTrofei, conGemma, leggiTrofei, momento, scriviTrofei, segnaPartita, trofeiDi, unisciTrofei, type Trofei } from './trofei';

const tot = (punteggio: number, extra: object = {}): InputTurno => ({ tipo: 'totale', punteggio, ...extra });
const fr = (...f: [number, 1 | 2 | 3][]): InputTurno => ({
  tipo: 'freccette', freccette: f.map(([settore, moltiplicatore]) => ({ settore, moltiplicatore }) as Freccetta),
});
const DATI_BOT = { personaggio: 'turista', grado: 3, tremore: 20, tremoreDoppi: 16 };
let giorno = 0;
/** Inizia sempre «io». */
function avvia(punti: 501 | 301 | 170, leg = 1, bot?: string, io = 'io', set = 1): Partita {
  giorno++;
  return creaPartita({
    id: `t${giorno}`, creataIl: new Date(Date.UTC(2026, 0, giorno, 12)).toISOString(),
    impostazioni: { punteggioIniziale: punti, legPerSet: leg, setPerPartita: set, formatoScelto: 'primoA' },
    giocatori: [{ id: io, nome: 'Io' }, bot ? { id: bot, nome: 'Bot', bot: DATI_BOT } : { id: 'lui', nome: 'Lui' }],
  });
}
const tira = (p: Partita, ...turni: InputTurno[]) => turni.reduce(registraTurno, p);
const chiudo = tot(170, { freccetteLanciate: 3, freccetteAlDoppio: 1 });
const vinti = (...p: Partita[]) => calcolaTrofei(p, ['io']).vinti;

describe('trofei', () => {
  it('batte un bot: quando, come e quante volte', () => {
    const prima = tira(avvia(170, 2, 'bot-3'), chiudo, chiudo, chiudo);
    // Leg 2 lo inizia il bot, che chiude; il terzo è mio.
    expect(prima.vincitoreId).toBe('io');
    const dopo = tira(avvia(170, 1, 'bot-3'), chiudo);
    const v = vinti(dopo, prima);
    expect(v.b3).toMatchObject({ quando: momento(prima), volte: 2, valore: 1700, risultato: { suoi: 2, altri: 1, aSet: false, punti: 170 } });
    expect(v.vit).toBeUndefined();
    expect(vinti(tira(avvia(170, 1, 'bot-gemello'), chiudo)).b0).toBeDefined();
  });

  it('il trofeo speciale di ogni bot, solo se lo si batte nel suo modo', () => {
    const contro = (personaggio: string, leg: number, ...turni: InputTurno[]) => {
      const p = avvia(170, leg, 'bot-1');
      return vinti(tira({ ...p, giocatori: [p.giocatori[0], { ...p.giocatori[1], bot: { ...DATI_BOT, personaggio } }] }, ...turni));
    };
    const a = (punteggio: number) => tot(punteggio, { freccetteLanciate: 1, freccetteAlDoppio: 1 });
    expect(contro('fungaiolo', 1, tot(164), tot(0), fr([3, 2])).por).toMatchObject({ volte: 1 });
    expect(contro('fungaiolo', 1, tot(164), tot(0), a(6)).por).toBeDefined();
    expect(contro('fungaiolo', 1, tot(164), tot(0), a(6)).por.contro).toBeUndefined();
    expect(contro('fungaiolo', 1, tot(130), tot(0), a(40)).por).toBeUndefined();
    expect(contro('turista', 1, tot(164), tot(0), a(6)).por).toBeUndefined();
    expect(contro('turista', 1, tot(26), tot(0), tot(104), tot(0), a(40)).tur).toBeDefined();
    expect(contro('turista', 1, chiudo).tur).toBeUndefined();
    expect(contro('birretta', 1, tot(130), tot(130), a(40)).bir).toBeDefined();
    expect(contro('birretta', 1, tot(130), tot(129), a(40)).bir).toBeUndefined();
    expect(contro('geometra', 1, tot(130), tot(0), a(40)).geo).toBeDefined();
    expect(contro('geometra', 1, tot(130), tot(0), tot(0, { freccetteAlDoppio: 3 }), tot(0), a(40)).geo).toBeUndefined();
    expect(contro('macellaio', 1, tot(130), tot(0), a(40)).mac).toBeDefined();
    expect(contro('macellaio', 1, tot(90), tot(0), tot(40), tot(0), a(40)).mac).toBeUndefined();
    expect(contro('cavernicolo', 1, chiudo).cav).toBeDefined();
    expect(contro('cavernicolo', 1, tot(130), tot(0), a(40)).cav).toBeUndefined();
    expect(contro('gemello', 2, chiudo, tot(0), chiudo).gem).toBeDefined();
    expect(contro('gemello', 1, chiudo).gem).toBeUndefined();
    // Chi perde non vince niente.
    expect(contro('cavernicolo', 1, tot(0), chiudo).cav).toBeUndefined();
  });

  it('una resa del bot non vale, i tiri fatti sì', () => {
    const p = terminaPerResa(tira(avvia(501, 1, 'bot-20'), tot(180)), 'io');
    const v = vinti(p);
    expect(v.b20).toBeUndefined();
    expect(v.p180).toMatchObject({ volte: 1 });
    expect(vinti(terminaPerResa(avvia(501), 'io')).vit).toBeUndefined();
  });

  it('partita in corso: niente trofei', () => {
    expect(vinti(tira(avvia(501), tot(180)))).toEqual({});
  });

  it('tre 100+ di fila, e chi si ferma a due', () => {
    const tre = tira(avvia(501, 1), tot(100), tot(0), tot(121), tot(0), tot(140), tot(0), tot(140, { freccetteLanciate: 3, freccetteAlDoppio: 1 }));
    expect(vinti(tre)).toMatchObject({ t100: { volte: 1 }, d100: { volte: 2 }, c100: { volte: 4, valore: 100 }, p140: { volte: 2 }, l15: { valore: 12 } });
    const due = tira(avvia(501), tot(100), tot(0), tot(100), tot(0), tot(26), tot(0), tot(100), tot(0), tot(135), tot(0), tot(40, { freccetteLanciate: 1, freccetteAlDoppio: 1 }));
    expect(vinti(due).t100).toBeUndefined();
    expect(vinti(due)).toMatchObject({ d100: { volte: 2 }, p26: { volte: 1 }, co40: { valore: 40 }, uno: { volte: 1 } });
  });

  it('chiusure: terza freccetta, doppio 1, bull e doppi diversi', () => {
    const a = tira(avvia(170), fr([20, 3], [20, 3], [25, 2]));
    expect(vinti(a)).toMatchObject({ bf: { volte: 1 }, bull: { valore: 170 }, tre: { volte: 1 }, co100: { valore: 170 } });
    const b = tira(avvia(170), tot(168), tot(0), tot(2, { freccetteLanciate: 1, freccetteAlDoppio: 1 }));
    const c = tira(avvia(170), tot(130), tot(0), fr([20, 2]));
    expect(vinti(b).d1).toBeDefined();
    expect(vinti(b).tre).toBeUndefined();
    expect(vinti(a, b).dd3).toBeUndefined();
    expect(vinti(a, b, c).dd3).toMatchObject({ quando: momento(c) });
    expect(calcolaTrofei([a, b], ['io']).progressi).toMatchObject({ dd3: 2, g10: 2 });
  });

  it('rimonta, cappotto e vittorie di fila', () => {
    const cappotto = tira(avvia(170, 2), chiudo, tot(0), chiudo);
    const rimonta = tira(avvia(170, 2), tot(0), chiudo, tot(0), chiudo, chiudo);
    expect(vinti(cappotto)).toMatchObject({ cap: {}, vit: {} });
    expect(vinti(cappotto).rim).toBeUndefined();
    expect(rimonta.vincitoreId).toBe('io');
    expect(vinti(rimonta).rim).toBeDefined();
    const persa = tira(avvia(170), tot(0), chiudo);
    const v = () => tira(avvia(170), chiudo);
    expect(vinti(v(), v(), persa).v3).toBeUndefined();
    expect(vinti(v(), v(), v()).v3).toMatchObject({ volte: 1 });
  });

  it('somma telefono e account online', () => {
    const qui = tira(avvia(170), chiudo);
    const online = tira(avvia(170, 1, undefined, 'u1'), chiudo);
    expect(calcolaTrofei([qui, online], ['io', 'u1']).vinti.vit).toMatchObject({ volte: 2, quando: momento(qui) });
  });

  it('un tiro corretto dopo toglie il trofeo salvato, una partita cancellata no', () => {
    const p = terminaPerResa(tira(avvia(501), tot(180)), 'io');
    const salvati = scriviTrofei(vinti(p));
    const corretta = { ...terminaPerResa(tira(avvia(501), tot(18)), 'io'), creataIl: p.creataIl };
    expect(trofeiDi([corretta], ['io'], salvati).vinti.p180).toBeUndefined();
    expect(trofeiDi([], ['io'], salvati).vinti.p180).toMatchObject({ volte: 1 });
  });

  it('una partita tolta non conta più, nemmeno se un altro telefono la ricorda; si può rimettere', () => {
    const vera = terminaPerResa(tira(avvia(501), tot(100)), 'lui');
    const sbagliata = terminaPerResa(tira(avvia(501), tot(180)), 'lui');
    const tutte = [vera, sbagliata];
    const prima = scriviTrofei(vinti(...tutte));
    const dopo = segnaPartita(tutte, ['io'], prima, momento(sbagliata), false);
    for (const testo of [dopo, scriviTrofei(unisciTrofei(leggiTrofei(prima), leggiTrofei(dopo))), scriviTrofei(unisciTrofei(leggiTrofei(dopo), leggiTrofei(prima)))]) {
      // Anche quando le partite non sono più qui.
      for (const qui of [tutte, []]) {
        const r = trofeiDi(qui, ['io'], testo);
        expect(r.vinti.p180).toBeUndefined();
        expect(r.vinti.c100).toMatchObject({ quando: momento(vera), volte: 1 });
        expect(Object.keys(r.vinti).some((k) => k[0] === 'x')).toBe(false);
        expect(r.esclusi.has(momento(sbagliata))).toBe(true);
      }
    }
    const rimessa = segnaPartita(tutte, ['io'], dopo, momento(sbagliata), true);
    // Vince l'ultima scelta anche contro un telefono rimasto indietro.
    const unita = scriviTrofei(unisciTrofei(leggiTrofei(dopo), leggiTrofei(rimessa)));
    expect(trofeiDi(tutte, ['io'], unita).vinti).toMatchObject({ p180: { volte: 1 }, c100: { volte: 2 } });
  });

  it('ricorda contro chi, e la gemma è solo contro le persone', () => {
    const bot = terminaPerResa(tira(avvia(501, 1, 'bot-3'), tot(180)), 'bot-3');
    const lui = terminaPerResa(tira(avvia(501), tot(180)), 'lui');
    expect(conGemma(vinti(bot).p180)).toBe(false);
    expect(vinti(bot, lui).p180).toMatchObject({ quando: momento(bot), volte: 2, contro: ['*', 'Lui'] });
    const testo = scriviTrofei(vinti(bot, lui));
    expect(leggiTrofei(testo).p180.contro).toEqual(['*', 'Lui']);
    expect(scriviTrofei(leggiTrofei(testo))).toBe(testo);
    // Tolta la partita sbagliata sparisce anche la gemma, e un telefono rimasto indietro non la riporta.
    const dopo = segnaPartita([bot, lui], ['io'], testo, momento(lui), false);
    expect(trofeiDi([], ['io'], scriviTrofei(unisciTrofei(leggiTrofei(testo), leggiTrofei(dopo)))).vinti.p180).toMatchObject({ volte: 1, contro: ['*'] });
    // Nomi strani e numeri a caso non rompono niente; quelli di troppo restano fuori.
    expect(leggiTrofei('p180.tle2k0.1;=.1;=a.b.c;=Anna;=Anna.zzzzzzzzzzzzz').p180.contro).toBeUndefined();
    const tanti = Array.from({ length: 200 }, (_, n) => `Avversario ${n}`);
    expect(scriviTrofei({ p180: { quando: 1_800_000_000, volte: 9, contro: tanti } }).length).toBeLessThanOrEqual(1500);
  });

  it('di tante partite tolte tiene le ultime, e il testo non supera il posto sul server', () => {
    const segni: Trofei = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`x${(1_800_000_000 + i).toString(36)}`, { quando: 1_800_000_000 + i, volte: 1 }]));
    const letti = leggiTrofei(scriviTrofei(segni));
    expect(Object.keys(letti)).toHaveLength(10);
    expect(Object.values(letti).some((t) => t.quando === 1_800_000_029)).toBe(true);
    expect(scriviTrofei(segni).length).toBeLessThan(180);
  });

  it('scrive e rilegge; il testo più lungo sta nel profilo del server', () => {
    const t = vinti(tira(avvia(170, 1, 'bot-3', 'io', 2), chiudo, chiudo, chiudo));
    expect(t.b3.risultato).toMatchObject({ aSet: true, suoi: 2, altri: 1 });
    expect(leggiTrofei(scriviTrofei(t))).toEqual(t);
    const r = { suoi: 9, altri: 8, aSet: true, punti: 501 };
    const pieno: Trofei = Object.fromEntries([
      // Il valore ce l'hanno solo tiri, medie e freccette.
      ...TRAGUARDI.map((k) => [k, { quando: 1_800_000_000, volte: 999, ...(!DA_BOT.includes(k) && !(k in OBIETTIVI) && { valore: 170 }) }]),
      ...Array.from({ length: 25 }, (_, i) => [`b${i}`, { quando: 1_800_000_000, volte: 99, valore: 999, risultato: r }]),
    ]);
    const testo = scriviTrofei(pieno);
    expect(leggiTrofei(testo)).toEqual(pieno);
    expect(testo.length).toBeLessThan(1500);
  });

  it('dal telefono di un altro tiene solo quello che si capisce', () => {
    expect(leggiTrofei('p180.tle2k0.1;boh.tle2k0.1;b25.tle2k0.1.400.1-0.501;b2.tle2k0.1;<x>;c100.tle2k0.2.300.1-0.501')).toEqual({ p180: { quando: parseInt('tle2k0', 36), volte: 1 } });
    for (const x of [undefined, 3, '', 'x'.repeat(5000)]) expect(leggiTrofei(x)).toEqual({});
    expect(unisciTrofei({ leg: { quando: 5, volte: 9 } }, { leg: { quando: 3, volte: 2, valore: 40 } })).toEqual({ leg: { quando: 3, volte: 9, valore: 40 } });
  });
});
