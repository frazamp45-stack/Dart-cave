import { finitaPerResa, type Allenamento, type GiocatorePartita, type Partita, type Turno } from '@dartcave/core';
import { traguardiAllenamento } from './allenamento';
import { mediaTreFreccette } from './partita';

/** Un trofeo vinto. */
export interface Trofeo {
  /** La partita della prima volta: quando è stata creata, in secondi. */
  quando: number;
  volte: number;
  /** Punti del turno o della chiusura, freccette del leg, oppure media per dieci. */
  valore?: number;
  /** Solo contro i bot: com'è finita la prima volta, in set se si giocava a set. */
  risultato?: { suoi: number; altri: number; aSet: boolean; punti: number };
  /** Solo nei traguardi: i nomi di tutti quelli contro cui è riuscito, e `CONTRO_BOT`. Manca in quelli che si riempiono un po' alla volta. */
  contro?: string[];
}

export const CONTRO_BOT = '*';
/** Fatto almeno una volta contro una persona, in locale o online. */
export const conGemma = (t?: Trofeo) => !!t?.contro?.some((n) => n !== CONTRO_BOT);

/**
 * Per chiave: un traguardo, oppure `b1`…`b24` per il livello di un bot (dal 21 il Fungaiolo) e `b0` per il Gemello.
 * Nei salvati c'è anche `x` più il momento di una partita che non conta per i
 * trofei, per un punteggio scritto male: vale se `volte` è dispari, se è pari
 * conta di nuovo. Così unendo due telefoni vince chi ha deciso per ultimo.
 */
export type Trofei = Record<string, Trofeo>;

/**
 * I traguardi. Le chiavi non si cambiano, perché restano salvate e viaggiano
 * fino agli amici: corte, così ci stanno tutte nel profilo sul server. L'ordine
 * nemmeno: i nuovi vanno in fondo, al massimo 53 in tutto (vedi `scriviControChi`).
 */
export const TRAGUARDI = [
  'leg', 'vit', 'p26', 'f40', 'c100', 'tre', 'co40', 'g10', 'dd3',
  'f60', 'd100', 'p140', 'co70', 'uno', 'd1', 'rim', 'cap', 'v3', 'm40', 'g50', 'dd6',
  't100', 'co100', 'bull', 'm50', 'l24', 'v5', 'g200', 'dd12',
  'p180', 'bf', 'l15', 'l9',
  // Allenamento.
  'al5', 'al30', 'gdd', 'cc5', 'sh', 'v27',
  // Contro i bot.
  'por', 'tur', 'bir', 'geo', 'mac', 'cav', 'gem',
] as const;
export type Traguardo = (typeof TRAGUARDI)[number];

/** Quelli che si riempiono un po' alla volta, e quanto serve. */
export const OBIETTIVI: Partial<Record<Traguardo, number>> = { g10: 10, g50: 50, g200: 200, dd3: 3, dd6: 6, dd12: 12, v3: 3, v5: 5, al5: 5, al30: 30 };

/** Quelli che si vincono allenandosi: niente gemma, e non vengono da una partita. */
export const DA_ALLENAMENTO: readonly string[] = ['al5', 'al30', 'gdd', 'cc5', 'sh', 'v27'] satisfies Traguardo[];

/** Il trofeo speciale di ogni bot: si vince battendolo in un certo modo, a qualunque livello. */
export const SPECIALE_DI: Record<string, Traguardo> = {
  turista: 'tur', birretta: 'bir', geometra: 'geo', macellaio: 'mac', cavernicolo: 'cav', gemello: 'gem', fungaiolo: 'por',
};
/** Quelli che si vincono solo contro un bot: niente gemma e niente «contro chi». */
export const DA_BOT: readonly string[] = Object.values(SPECIALE_DI);

/** Il momento con cui si riconosce la partita di un trofeo. */
export const momento = (p: { creataIl: string }) => Math.floor(Date.parse(p.creataIl) / 1000);

const chiaveBot = (id: string) => (id === 'bot-gemello' ? 'b0' : `b${id.slice(4)}`);

const pulisci = (nome: string) => nome.replace(/[;.*\p{Cc}]/gu, '').trim().slice(0, 20);
/** Come si segna un avversario: col nome, perché l'id cambia da un telefono all'altro. */
const avversario = (g: GiocatorePartita) => (g.bot ? CONTRO_BOT : pulisci(g.nome));
const insieme = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])];

/** Il doppio con cui ha chiuso. Inserendo il totale si sa solo se gliene restava uno solo possibile. */
function doppioFinale(t: Turno): number | undefined {
  const ultima = t.freccette?.at(-1);
  return ultima ? ultima.settore : t.rimanentePrima === 2 ? 1 : undefined;
}

/** `miei` sono i turni di chi ha vinto, tutti quelli della partita. */
function specialeRiuscito(chiave: Traguardo, p: Partita, miei: Turno[]): boolean {
  const legs = p.set.flatMap((s) => s.legs);
  const ultimo = miei.at(-1)!;
  const io = ultimo.giocatoreId;
  const ultimoLeg = legs.at(-1)!.turni;
  switch (chiave) {
    case 'tur': return miei.some((t) => !t.bust && t.punteggio === 26);
    case 'bir': {
      const suo = ultimoLeg.filter((t) => t.giocatoreId !== io).at(-1);
      return !!suo && suo.rimanentePrima - suo.punteggio <= 40;
    }
    case 'geo': return ultimoLeg.reduce((n, t) => n + (t.giocatoreId === io ? t.freccetteAlDoppio ?? 0 : 0), 0) === 1;
    case 'mac': return miei.some((t) => !t.bust && t.punteggio >= 100);
    case 'cav': return miei.some((t) => t.chiusura && t.punteggio >= 60);
    case 'gem': return legs.length > 1 && legs.every((l) => l.vincitoreId === io);
    // Da 6 con una freccetta sola è doppio 3 anche se si è scritto il totale.
    case 'por': return doppioFinale(ultimo) === 3 || (ultimo.rimanentePrima === 6 && ultimo.freccetteLanciate === 1);
    default: return false;
  }
}

/**
 * I trofei che escono da queste partite. `ids` sono gli ID della stessa
 * persona: quello sul telefono e quello dell'account online. I tiri contano
 * anche contro i bot; vittorie, rimonte e serie solo contro le persone.
 */
export function calcolaTrofei(partite: Partita[], ids: readonly string[]): { vinti: Trofei; progressi: Partial<Record<Traguardo, number>> } {
  const vinti: Trofei = {};
  const suo = (id?: string) => id !== undefined && ids.includes(id);
  const doppi = new Set<number>();
  let giocate = 0;
  let diFila = 0;
  let serie = 0;

  const scelte = partite
    .filter((p) => p.stato === 'finita' && p.giocatori.length > 1 && p.giocatori.some((g) => suo(g.id)))
    .sort((a, b) => a.creataIl.localeCompare(b.creataIl));
  for (const p of scelte) {
    const avversari = p.giocatori.filter((g) => !suo(g.id)).map(avversario).filter(Boolean);
    const dai = (chiave: Traguardo | `b${string}`, valore?: number, risultato?: Trofeo['risultato']) => {
      const gia = vinti[chiave];
      const contro = !risultato && !(chiave in OBIETTIVI) && !DA_BOT.includes(chiave) && avversari.length ? { contro: insieme(gia?.contro, avversari) } : {};
      vinti[chiave] = gia ? { ...gia, ...contro, volte: gia.volte + 1 }
        : { quando: momento(p), volte: 1, ...(valore !== undefined && { valore }), ...(risultato && { risultato }), ...contro };
    };
    /** Uno che si vince una volta sola. */
    const raggiungi = (chiave: Traguardo, quanto: number) => { if (quanto >= OBIETTIVI[chiave]! && !vinti[chiave]) dai(chiave); };

    const legs = p.set.flatMap((s) => s.legs);
    const miei = legs.map((l) => l.turni.filter((t) => suo(t.giocatoreId)));
    const turni = miei.flat();
    const bot = p.giocatori.find((g) => g.bot);
    const resa = finitaPerResa(p);
    const a501 = p.impostazioni.punteggioIniziale === 501;
    const media = Math.round(mediaTreFreccette(turni) * 10);

    if (turni.length) giocate++;
    for (const k of ['g10', 'g50', 'g200'] as const) raggiungi(k, giocate);

    // Serie di turni nella stessa partita. Una chiusura sotto la soglia non la interrompe.
    for (const [chiave, soglia, quanti] of [['f40', 40, 3], ['f60', 60, 3], ['d100', 100, 2], ['t100', 100, 3]] as const) {
      let n = 0;
      for (const t of turni) {
        if (t.punteggio >= soglia) { if (++n === quanti) { dai(chiave); n = 0; } } else if (!t.chiusura) n = 0;
      }
    }

    for (const t of turni) {
      if (t.bust) continue;
      const x = t.punteggio;
      if (x === 26) dai('p26');
      if (x >= 100) dai('c100', x);
      if (x >= 140) dai('p140', x);
      if (x === 180) dai('p180');
      if (!t.chiusura) continue;
      dai('leg');
      if (t.freccetteLanciate === 3) dai('tre');
      if (x >= 40) dai('co40', x);
      if (x >= 70) dai('co70', x);
      if (x >= 100) dai('co100', x);
      if (x === 170) dai('bf');
      const doppio = doppioFinale(t);
      if (doppio === 1) dai('d1');
      if (doppio === 25) dai('bull', x);
      if (doppio !== undefined) doppi.add(doppio);
      for (const k of ['dd3', 'dd6', 'dd12'] as const) raggiungi(k, doppi.size);
    }

    for (const suoi of miei) {
      if (!suoi.at(-1)?.chiusura) continue;
      if (suoi.reduce((n, t) => n + (t.freccetteAlDoppio ?? 0), 0) === 1) dai('uno');
      const freccette = suoi.reduce((n, t) => n + t.freccetteLanciate, 0);
      if (a501) for (const [chiave, massimo] of [['l24', 24], ['l15', 15], ['l9', 9]] as const) if (freccette <= massimo) dai(chiave, freccette);
    }
    if (a501 && !resa) for (const [chiave, minimo] of [['m40', 400], ['m50', 500]] as const) if (media >= minimo) dai(chiave, media);

    const vinta = suo(p.vincitoreId);
    if (bot) {
      if (!vinta || resa) continue;
      const aSet = p.impostazioni.setPerPartita > 1;
      const parti = aSet ? p.set : legs;
      const suoi = parti.filter((x) => suo(x.vincitoreId)).length;
      const altri = parti.filter((x) => x.vincitoreId !== undefined).length - suoi;
      dai(chiaveBot(bot.id) as `b${string}`, media, { suoi, altri, aSet, punti: p.impostazioni.punteggioIniziale });
      const speciale = SPECIALE_DI[bot.bot!.personaggio];
      if (speciale && specialeRiuscito(speciale, p, turni)) dai(speciale);
      continue;
    }
    diFila = vinta ? diFila + 1 : 0;
    serie = Math.max(serie, diFila);
    for (const k of ['v3', 'v5'] as const) raggiungi(k, diFila);
    if (!vinta || resa) continue;
    dai('vit');
    if (legs.length > 1 && !suo(legs[0].vincitoreId)) dai('rim');
    if (legs.length > 1 && legs.every((l) => suo(l.vincitoreId))) dai('cap');
  }
  return {
    vinti,
    progressi: { g10: giocate, g50: giocate, g200: giocate, dd3: doppi.size, dd6: doppi.size, dd12: doppi.size, v3: serie, v5: serie },
  };
}

const segno = (quando: number) => `x${quando.toString(36)}`;
const eSegno = (chiave: string) => chiave[0] === 'x';
const segniDi = (t: Trofei): Trofei => Object.fromEntries(Object.entries(t).filter(([k]) => eSegno(k)));
/** I momenti delle partite che non contano. */
const esclusiIn = (t: Trofei) => new Set(Object.entries(t).filter(([k, x]) => eSegno(k) && x.volte % 2).map(([, x]) => x.quando));
const senza = (t: Trofei, esclusi: Set<number>): Trofei => Object.fromEntries(Object.entries(t).filter(([k, x]) => eSegno(k) || !esclusi.has(x.quando)));

/** Vale la prima volta più vecchia e il conto più alto: le due parti possono contare le stesse partite. */
export function unisciTrofei(a: Trofei, b: Trofei): Trofei {
  const segni = segniDi(a);
  for (const [k, t] of Object.entries(segniDi(b))) if (t.volte > (segni[k]?.volte ?? 0)) segni[k] = t;
  const esclusi = esclusiIn(segni);
  const tutti = { ...senza(a, esclusi), ...segni };
  // Chi non sa ancora di una partita tolta la conta di troppo: lì vale il conto dell'altro.
  const indietro = (t: Trofei) => Object.keys(segni).some((k) => t[k]?.volte !== segni[k].volte);
  const [vecchioA, vecchioB] = [indietro(a), indietro(b)];
  for (const [chiave, t] of Object.entries(senza(b, esclusi))) {
    if (eSegno(chiave)) continue;
    const altro = tutti[chiave];
    if (!altro) { tutti[chiave] = t; continue; }
    const giusto = vecchioA === vecchioB ? undefined : vecchioA ? t : altro;
    const { contro: _contro, ...primo } = t.quando < altro.quando ? t : altro;
    const contro = giusto ? giusto.contro : t.contro || altro.contro ? insieme(altro.contro, t.contro) : undefined;
    tutti[chiave] = { ...primo, volte: giusto?.volte ?? Math.max(t.volte, altro.volte), ...(contro?.length && { contro }) };
  }
  return tutti;
}

/**
 * I trofei di una persona: quelli di queste partite, quelli dei suoi
 * allenamenti e quelli salvati, che vengono da partite non più qui o da un altro
 * telefono. Se la partita di uno salvato è qui ma non lo dà più, per un tiro
 * corretto dopo, non vale.
 * `esclusi`: le partite che per questa persona non contano. `daSalvare` sono i
 * vinti con i segni di quelle partite, da scrivere con `scriviTrofei`.
 */
export function trofeiDi(partite: Partita[], ids: readonly string[], salvati?: string, allenamenti: Allenamento[] = []) {
  const letti = leggiTrofei(salvati);
  const esclusi = esclusiIn(letti);
  const [gare, prove] = [calcolaTrofei(partite.filter((p) => !esclusi.has(momento(p))), ids), traguardiAllenamento(allenamenti, ids)];
  const vinti: Trofei = { ...gare.vinti, ...prove.vinti };
  const qui = new Set([...partite, ...allenamenti].filter((p) => p.giocatori.some((g) => ids.includes(g.id))).map(momento));
  const validi = Object.fromEntries(Object.entries(senza(letti, esclusi)).filter(([k, t]) => !eSegno(k) && (!qui.has(t.quando) || vinti[k]?.quando === t.quando)));
  const tutti = unisciTrofei(vinti, validi);
  return { vinti: tutti, progressi: { ...gare.progressi, ...prove.progressi }, esclusi, daSalvare: { ...tutti, ...segniDi(letti) } };
}

/**
 * Il testo da salvare dopo aver tolto dai trofei una partita, oppure dopo
 * averla rimessa. Partita, storico e statistiche non cambiano.
 */
export function segnaPartita(partite: Partita[], ids: readonly string[], salvati: string | undefined, quando: number, conta: boolean): string {
  const letti = leggiTrofei(salvati);
  const chiave = segno(quando);
  const volte = letti[chiave]?.volte ?? 0;
  if ((volte % 2 === 0) === conta) return scriviTrofei(letti);
  // Anche quelli già vinti prima scendono di quante volte li aveva dati questa partita.
  const dati = conta ? {} : calcolaTrofei(partite.filter((p) => momento(p) === quando), ids).vinti;
  for (const [k, t] of Object.entries(dati)) {
    if (!letti[k]) continue;
    // Gli avversari di questa partita tornano da soli se ce n'è un'altra che li dà.
    const { contro, ...resto } = letti[k];
    const rimasti = contro?.filter((n) => !t.contro?.includes(n));
    letti[k] = { ...resto, volte: Math.max(1, resto.volte - t.volte), ...(rimasti?.length && { contro: rimasti }) };
  }
  letti[chiave] = { quando, volte: volte + 1 };
  return scriviTrofei(trofeiDi(partite, ids, scriviTrofei(letti)).daSalvare);
}

const nota = (chiave: string) => /^(b(1?\d|2[0-4])|x[0-9a-z]{6})$/.test(chiave) || (TRAGUARDI as readonly string[]).includes(chiave);

const MASSIMO_SEGNI = 10;
/** Il profilo sul server ne tiene 2000 in tutto, con maglia, nomi e sponsor. */
const MASSIMO_TESTO = 1500;

/** In un testo corto, es. `c100.tle2k0.4.121;b3.tle2k0.1.412.3-1.501`. In ordine, così due uguali sono lo stesso testo. */
export function scriviTrofei(t: Trofei): string {
  // Di partite tolte si ricordano le ultime: il profilo sul server ha poco spazio.
  const segni = Object.keys(t).filter(eSegno).sort().slice(-MASSIMO_SEGNI);
  const testo = Object.entries(t).filter(([k]) => !eSegno(k) || segni.includes(k)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([chiave, { quando, volte, valore, risultato: r }]) =>
    [chiave, quando.toString(36), volte, ...(valore !== undefined ? [valore] : []), ...(r ? [`${r.suoi}-${r.altri}${r.aSet ? 's' : ''}`, r.punti] : [])].join('.')).join(';');
  // Gli avversari solo finché ci stanno: i trofei vengono prima.
  return scriviControChi(t).reduce((tutto, pezzo) => (tutto.length + pezzo.length < MASSIMO_TESTO ? `${tutto};${pezzo}` : tutto), testo);
}

/**
 * Un pezzo per avversario, es. `=Michele.1k`: il numero ha un bit acceso per
 * ogni traguardo riuscito contro di lui, nell'ordine di `TRAGUARDI`.
 */
function scriviControChi(t: Trofei): string[] {
  const bit = new Map<string, number>();
  TRAGUARDI.forEach((k, i) => t[k]?.contro?.forEach((n) => bit.set(n, (bit.get(n) ?? 0) + 2 ** i)));
  // Prima i bot, poi chi ne ha di più; a pari numero in ordine, così due uguali sono lo stesso testo.
  const quanti = (n: number) => n.toString(2).replace(/0/g, '').length;
  return [...bit].sort(([a, x], [b, y]) => Number(b === CONTRO_BOT) - Number(a === CONTRO_BOT) || quanti(y) - quanti(x) || (a < b ? -1 : 1))
    .map(([nome, n]) => `=${nome}.${n.toString(36)}`);
}

const FORMA = /^(\w+)\.([0-9a-z]{6})\.(\d{1,4})(?:\.(\d{1,4}))?(?:\.(\d{1,2})-(\d{1,2})(s?)\.(501|301|170))?$/;

/** Può arrivare dal telefono di un altro: i pezzi che non si capiscono si saltano. */
export function leggiTrofei(testo: unknown): Trofei {
  const trofei: Trofei = {};
  if (typeof testo !== 'string' || testo.length > 2000) return trofei;
  for (const pezzo of testo.split(';')) {
    const m = FORMA.exec(pezzo);
    // Il risultato c'è solo nei trofei dei bot, e lì c'è sempre.
    if (!m || !nota(m[1]) || /^b\d/.test(m[1]) !== (m[5] !== undefined)) continue;
    trofei[m[1]] = {
      quando: parseInt(m[2], 36), volte: Number(m[3]) || 1,
      ...(m[4] !== undefined && { valore: Number(m[4]) }),
      ...(m[5] !== undefined && { risultato: { suoi: Number(m[5]), altri: Number(m[6]), aSet: m[7] === 's', punti: Number(m[8]) } }),
    };
  }
  for (const pezzo of testo.split(';')) {
    const [, nome, numero] = /^=([^.]{1,20})\.([0-9a-z]{1,11})$/.exec(pezzo) ?? [];
    if (!nome || (nome !== CONTRO_BOT && pulisci(nome) !== nome)) continue;
    const n = parseInt(numero, 36);
    TRAGUARDI.forEach((k, i) => {
      if (trofei[k] && !(k in OBIETTIVI) && Math.floor(n / 2 ** i) % 2) trofei[k].contro = insieme(trofei[k].contro, [nome]);
    });
  }
  return trofei;
}
