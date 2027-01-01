import type { Giocatore } from '@dartcave/core';
import { beforeEach, expect, it, vi } from 'vitest';

// Il server e il telefono finti: quello che conta è cosa resta scritto nei due.
const s = vi.hoisted(() => ({
  profilo: { id: 'u1', nome: 'Francesco', codice: '' } as Record<string, unknown>,
  giocatori: [] as unknown[], inviati: [] as { nickname: string; aspetto: Record<string, unknown> }[],
  rifiuta: false,
}));
vi.mock('./client', () => ({
  client: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: () => ({ select: () => ({ maybeSingle: async () => ({ data: s.profilo, error: null }) }) }),
    rpc: async () => ({ data: [{ id: 'u2', nome: 'Alessio', dati: { nome: 'Alessio', trofei: 'p180.tqpri0.1' } }], error: null }),
  },
  operazione: async (_nome: string, p: (typeof s.inviati)[number]) => {
    if (s.rifiuta) throw new Error('no');
    s.inviati.push(p);
    s.profilo = { ...s.profilo, dati: p.aspetto };
  },
}));
vi.mock('./presenza', () => ({ presentaMio: () => {}, ultimiVisti: async () => ({}) }));
vi.mock('./gruppo', () => ({ sfideRecenti: async () => { throw new Error('senza rete'); } }));
vi.mock('@/storage', () => ({
  elencoGiocatori: async () => s.giocatori, elencoAllenamenti: async () => [], elencoPartite: async () => [], unisciGiocatori: async () => {},
  aggiornaGiocatori: async (cambia: (t: Giocatore[]) => Giocatore[]) => {
    const nuovi = cambia(s.giocatori as Giocatore[]);
    for (const n of nuovi) s.giocatori = [...(s.giocatori as Giocatore[]).filter((g) => g.id !== n.id), n];
    return nuovi.length;
  },
}));
import { sincronizza } from './nome';
import { aspettoDi, collegaAmico, firma } from './profili';

const base: Giocatore = { id: 'g1', nome: 'Francesco', creatoIl: '', colore: '#2F6BFF' };
const io = (aspetto = firma(aspettoDi(base)), trofei = 'c100.tqpri0.3.121'): Giocatore => ({ ...base, trofei, mio: { online: { utente: 'u1', nome: 'Francesco', aspetto } } });
const mio = () => (s.giocatori as Giocatore[]).find((g) => g.mio)!;

beforeEach(() => { s.inviati = []; s.rifiuta = false; });

it('somma i trofei dei miei telefoni e li manda una volta sola, senza toccare il resto', async () => {
  s.giocatori = [io()];
  s.profilo = { ...s.profilo, dati: { nome: 'Francesco', colore: '#2F6BFF', futuro: 1, trofei: 'leg.tqpri0.5' } };
  await sincronizza(true);
  expect(mio().trofei).toBe('c100.tqpri0.3.121;leg.tqpri0.5');
  expect(s.inviati).toEqual([{ nickname: 'Francesco', aspetto: { nome: 'Francesco', colore: '#2F6BFF', futuro: 1, trofei: 'c100.tqpri0.3.121;leg.tqpri0.5' } }]);
  await sincronizza(true);
  expect(s.inviati).toHaveLength(1);
  // Quelli dell'amico arrivano nel suo giocatore.
  expect((s.giocatori as Giocatore[]).find((g) => g.amico)).toMatchObject({ nome: 'Alessio', trofei: 'p180.tqpri0.1' });
});

it('con la maglia cambiata qui i trofei del server non si perdono', async () => {
  s.giocatori = [io('altra')];
  s.profilo = { ...s.profilo, dati: { nome: 'Francesco', trofei: 'leg.tqpri0.5' } };
  await sincronizza(true);
  expect(s.inviati).toHaveLength(1);
  expect(s.inviati[0].aspetto).toMatchObject({ colore: '#2F6BFF', trofei: 'c100.tqpri0.3.121;leg.tqpri0.5' });
});

it('se il server rifiuta i trofei, gli amici si allineano lo stesso', async () => {
  s.giocatori = [io()];
  s.profilo = { ...s.profilo, dati: { nome: 'Francesco', colore: '#2F6BFF' } };
  s.rifiuta = true;
  await sincronizza(true);
  expect((s.giocatori as Giocatore[]).some((g) => g.amico)).toBe(true);
});

it('un trofeo tolto qui sparisce anche dal server, e non torna', async () => {
  s.giocatori = [io(undefined, 'xtqpri0.tqpri0.1')];
  s.profilo = { ...s.profilo, dati: { nome: 'Francesco', colore: '#2F6BFF', trofei: 'p180.tqpri0.1' } };
  await sincronizza(true);
  expect(s.inviati.at(-1)?.aspetto.trofei).toBe('xtqpri0.tqpri0.1');
  expect(mio().trofei).toBe('xtqpri0.tqpri0.1');
  await sincronizza(true);
  expect(s.inviati).toHaveLength(1);
});

it('se l’amico non ha più trofei, qui non restano', () => {
  const amico: Giocatore = { ...base, id: 'u2', trofei: 'p180.tqpri0.1;xtqpri1.tqpri1.1', amico: { utente: 'u2' } };
  expect(collegaAmico(amico, { id: 'u2', nome: 'Alessio', aspetto: { nome: 'Alessio' } }).trofei).toBe('xtqpri1.tqpri1.1');
});
