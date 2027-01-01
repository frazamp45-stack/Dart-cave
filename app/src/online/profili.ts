import type { Giocatore } from '@dartcave/core';
import { leggiTrofei, scriviTrofei, unisciTrofei } from '@dartcave/stats';
import { giocatoreNuovo } from '../profilo';
import { cercaPerNome, chiaveNome } from '../suoni/abbina';
import { sponsorValidi, type Sponsor } from '../sponsor';
import { magliaValida, type DatiMaglia } from '../ui/maglie';
import { coloriGiocatori } from '../ui/tema';

/** Come uno vuole apparire, uguale su tutti i telefoni. */
export interface Aspetto {
  /** Il nome vero, anche se in partita usa il soprannome. */
  nome?: string;
  colSoprannome?: boolean;
  colore?: string;
  soprannome?: string;
  maglia?: DatiMaglia;
  sponsor?: Sponsor;
  /** I trofei vinti, scritti con `scriviTrofei`. */
  trofei?: string;
}

/** Quello che un amico fa sapere di sé quando ha Online aperto. Resta salvato anche dopo. */
export type Visto = Aspetto & { versione?: string };

/** Arriva dal telefono di un altro: si tiene solo quello che ha la forma giusta. */
export function leggiVisto(dati: unknown): Visto {
  const { versione, nome, colSoprannome, colore, soprannome, maglia, sponsor, trofei } = (dati && typeof dati === 'object' ? dati : {}) as Record<string, unknown>;
  const pulito = (t: unknown) => (typeof t === 'string' ? t.replace(/\p{Cc}/gu, '').trim().slice(0, 28) : '');
  const vinti = scriviTrofei(leggiTrofei(trofei));
  return {
    ...(typeof versione === 'string' && /^\d+(\.\d+){2}$/.test(versione) && { versione }),
    ...(pulito(nome) && { nome: pulito(nome) }),
    ...(colSoprannome === true && { colSoprannome }),
    ...(typeof colore === 'string' && coloriGiocatori.includes(colore) && { colore }),
    ...(pulito(soprannome) && { soprannome: pulito(soprannome) }),
    ...(magliaValida(maglia) && { maglia: magliaValida(maglia) }),
    ...(sponsorValidi(sponsor) && { sponsor: sponsorValidi(sponsor) }),
    ...(vinti && { trofei: vinti }),
  };
}

export const aspettoDi = (g: Giocatore): Aspetto => {
  const { versione: _versione, ...aspetto } = leggiVisto({ ...g, colSoprannome: (g.mio ?? g.amico)?.colSoprannome });
  return aspetto;
};

/** Per confrontare due aspetti. Gli sponsor no: li decide sempre l'account. I trofei nemmeno: si sommano. */
export const firma = ({ nome, colSoprannome, colore, soprannome, maglia }: Aspetto) =>
  JSON.stringify([nome, !!colSoprannome, colore, soprannome, maglia && [maglia.disegno, maglia.secondo]]);

/** Vale quello che dice lui, anche se un trofeo non c'è più. Restano le partite di questo telefono tolte qui. */
function trofeiVisti(g: Giocatore, a: Aspetto): string | undefined {
  const suoi = a.nome ? a.trofei : a.trofei ?? g.trofei;
  const tolte = Object.fromEntries(Object.entries(leggiTrofei(g.trofei)).filter(([k]) => k[0] === 'x'));
  return scriviTrofei(unisciTrofei(leggiTrofei(suoi), tolte)) || undefined;
}

/** Mette addosso a un giocatore l'aspetto arrivato da fuori. Quello che non è arrivato resta com'è. */
export function vesti(g: Giocatore, a: Aspetto): Giocatore {
  return {
    ...g, nome: a.nome ?? g.nome, colore: a.colore ?? g.colore, sponsor: a.sponsor ?? g.sponsor, trofei: trofeiVisti(g, a),
    soprannome: a.nome ? a.soprannome : a.soprannome ?? g.soprannome,
    maglia: a.colore ? a.maglia : g.maglia,
  };
}

/** I trofei della stessa persona visti da due parti. */
export const sommaTrofei = (a?: string, b?: string) => scriviTrofei(unisciTrofei(leggiTrofei(a), leggiTrofei(b))) || undefined;

/** Una persona del gruppo. Senza `aspetto` il suo telefono non l'ha ancora mandato. */
export interface Persona {
  id: string;
  nome: string;
  aspetto?: Aspetto;
}

const nomiDi = (p: Persona) => [p.aspetto?.nome, p.nome, p.aspetto?.soprannome].filter((x): x is string => !!x);

/**
 * Le persone del gruppo diventano giocatori di questo telefono. Chi c'era già
 * con lo stesso nome o soprannome si collega e tiene id, partite e audio; se il
 * nome è solo simile («Fra» e «Francesco») decide chi usa il telefono.
 * `completo`: l'elenco viene dal server, quindi chi non c'è non è più nel gruppo.
 */
export function allineaGruppo(giocatori: Giocatore[], persone: Persona[], completo: boolean) {
  const salva: Giocatore[] = [];
  const dubbi: { persona: Persona; giocatore: Giocatore }[] = [];
  const liberi = giocatori.filter((g) => !g.mio && !g.amico);
  const nuovi: Persona[] = [];
  for (const p of persone) {
    const gia = giocatori.find((g) => g.amico?.utente === p.id);
    const uguale = gia ?? liberi.find((g) => nomiDi(p).some((n) => [g.nome, g.soprannome].some((x) => x && chiaveNome(x) === chiaveNome(n) && chiaveNome(n))));
    if (!uguale) { nuovi.push(p); continue; }
    if (!gia) liberi.splice(liberi.indexOf(uguale), 1);
    const collegato = collegaAmico(uguale, p);
    if (JSON.stringify(collegato) !== JSON.stringify(uguale)) salva.push(collegato);
  }
  for (const p of nuovi) {
    const simile = nomiDi(p).map((n) => cercaPerNome(n, liberi, (x) => [x.nome, x.soprannome])).find(Boolean);
    if (simile) dubbi.push({ persona: p, giocatore: simile });
    else salva.push(nuovoAmico(p, [...giocatori, ...salva]));
  }
  if (completo) for (const { amico, ...g } of giocatori) if (amico && !persone.some((p) => p.id === amico.utente)) salva.push(g);
  return { salva, dubbi };
}

/** Un giocatore di questo telefono è questa persona: tiene id, partite e audio, l'aspetto lo decide lei. */
export function collegaAmico(g: Giocatore, p: Persona): Giocatore {
  const colSoprannome = p.aspetto?.nome ? p.aspetto.colSoprannome : g.amico?.colSoprannome;
  return { ...vesti(g, p.aspetto ?? {}), amico: { utente: p.id, ...(colSoprannome && { colSoprannome }) } };
}

/** Lo stesso account su due giocatori, per esempio dopo una copia recuperata: chi va unito a chi. */
export function doppioni(giocatori: Giocatore[]): { via: string; resta: string }[] {
  const visti = new Map<string, string>();
  const doppi: { via: string; resta: string }[] = [];
  for (const g of [...giocatori].sort((a, b) => Number(!!b.mio) - Number(!!a.mio))) {
    const utente = g.mio ? g.mio.online?.utente : g.amico?.utente;
    const primo = utente && visti.get(utente);
    if (primo) doppi.push({ via: g.id, resta: primo });
    else if (utente) visti.set(utente, g.id);
  }
  return doppi;
}

/** L'id è quello dell'account: così la stessa persona è uguale su ogni telefono. */
export function nuovoAmico(p: Persona, altri: Giocatore[]): Giocatore {
  const g = { ...giocatoreNuovo(altri), id: p.id, nome: p.nome };
  return collegaAmico(g, p);
}

/**
 * Il Profilo di questo telefono e quello sul server. Vince chi è cambiato
 * dall'ultima volta; se sono cambiati tutti e due, questo telefono. La prima
 * volta su un telefono nuovo vince il server.
 */
export function confrontaMio(g: Giocatore, sulServer?: Aspetto): 'niente' | 'prendi' | 'manda' {
  if (!sulServer) return 'manda';
  const [prima, qui] = [g.mio?.online?.aspetto, firma(aspettoDi(g))];
  if (prima !== undefined && prima !== qui) return 'manda';
  const sponsor = sulServer.sponsor && JSON.stringify(sulServer.sponsor) !== JSON.stringify(sponsorValidi(g.sponsor));
  return prima === undefined || sponsor || firma(sulServer) !== qui ? 'prendi' : 'niente';
}

/** Il mio giocatore con l'aspetto del server, segnato come allineato. */
export function prendiMio(g: Giocatore, utente: string, nome: string, aspetto?: Aspetto): Giocatore {
  const { amico: _amico, ...mio } = vesti(g, { ...aspetto, trofei: sommaTrofei(g.trofei, aspetto?.trofei) });
  const vestito: Giocatore = { ...mio, mio: { ...g.mio, ...(aspetto?.nome && { colSoprannome: aspetto.colSoprannome }) } };
  return { ...vestito, mio: { ...vestito.mio, online: { utente, nome, ...(aspetto && { aspetto: firma(aspettoDi(vestito)) }) } } };
}

/**
 * Colore, soprannome e audio di chi gioca online. Io ho quelli del mio Profilo,
 * gli altri quelli che hanno scelto loro. Finché non si sono visti, e per gli
 * audio, vale il giocatore di questo telefono con lo stesso nome.
 */
export function profiloOnline(g: { id: string; nome: string }, profili: Giocatore[], visti: Record<string, (Visto & { online?: boolean }) | undefined>) {
  const io = profili.find((p) => p.mio?.online?.utente === g.id);
  const amico = profili.find((p) => p.amico?.utente === g.id);
  const altri = profili.filter((p) => !p.mio?.online && !p.amico);
  const locale = io ?? amico ?? cercaPerNome(g.nome, altri, (x) => [x.nome, x.soprannome]);
  // Di un amico collegato qui c'è già l'ultimo aspetto; se è in linea il suo telefono è ancora più fresco.
  const visto = io || (amico && !visti[g.id]?.online) ? undefined : visti[g.id];
  return { io: !!io, locale, colore: visto?.colore ?? locale?.colore, soprannome: visto?.soprannome ?? locale?.soprannome,
    // Il colore e il disegno vanno insieme: chi ha scelto la tinta unita non prende la maglia segnata qui.
    maglia: visto?.colore ? visto.maglia : magliaValida(locale?.maglia),
    sponsor: visto?.sponsor ?? sponsorValidi(locale?.sponsor) };
}
