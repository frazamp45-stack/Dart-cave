import { suggerisciChiusura, valoreFreccetta, type DatiBot, type Freccetta, type Moltiplicatore, type Settore } from '@dartcave/core';

/**
 * Come tira il bot. Mira come una persona (T20, poi la chiusura consigliata) e
 * la mano trema: la freccetta cade vicino al punto mirato, tanto più lontano
 * quanto più il bot è scarso. Gli errori sono così quelli veri: 5 e 1 al posto
 * del 20, il singolo al posto del doppio, qualche freccetta fuori.
 *
 * Misure: raggio 100 = filo esterno del doppio, centro = 0,0, y verso il basso.
 */
export interface Punto {
  x: number;
  y: number;
}

export interface Tiro {
  freccetta: Freccetta;
  punto: Punto;
}

/** Ordine dei numeri sul bersaglio, in senso orario partendo dall'alto. */
const NUMERI: Settore[] = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const PASSO = (Math.PI * 2) / 20;
const RAGGI = { bull: 3.7, venticinque: 9.4, triploDa: 58, triploA: 63, doppioDa: 95, doppioA: 100 };

/** Il centro della zona da colpire. */
export function puntoDi(f: Freccetta): Punto {
  if (f.settore === 0) return { x: 0, y: -108 };
  if (f.settore === 25) return { x: 0, y: f.moltiplicatore === 2 ? 0 : -6.5 };
  const a = NUMERI.indexOf(f.settore) * PASSO - Math.PI / 2;
  const r = f.moltiplicatore === 3 ? 60.5 : f.moltiplicatore === 2 ? 97.5 : 79;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** Cosa vale una freccetta caduta in quel punto. */
export function freccettaIn({ x, y }: Punto): Freccetta {
  const r = Math.hypot(x, y);
  if (r > RAGGI.doppioA) return { settore: 0, moltiplicatore: 1 };
  if (r <= RAGGI.venticinque) return { settore: 25, moltiplicatore: r <= RAGGI.bull ? 2 : 1 };
  const giro = (Math.atan2(y, x) + Math.PI / 2 + PASSO / 2 + Math.PI * 2) % (Math.PI * 2);
  const moltiplicatore: Moltiplicatore = r >= RAGGI.doppioDa ? 2 : r >= RAGGI.triploDa && r <= RAGGI.triploA ? 3 : 1;
  return { settore: NUMERI[Math.floor(giro / PASSO) % 20], moltiplicatore };
}

/** I resti migliori da lasciarsi per il turno dopo, dal preferito. */
const RESTI = [32, 40, 16, 24, 36, 20, 8, 12, 28, 4, 38, 34, 30, 26, 22, 18, 14, 10, 6, 2];

/**
 * Dove mira con quel punteggio e quelle freccette ancora in mano. Chi ha un
 * doppio preferito prova a lasciarselo, se basta un singolo.
 */
export function mira(rimanente: number, freccette: 1 | 2 | 3, doppioPreferito?: number): Freccetta {
  const singolo = (resto: number): Freccetta | undefined =>
    rimanente - resto >= 1 && rimanente - resto <= 20 ? { settore: (rimanente - resto) as Settore, moltiplicatore: 1 } : undefined;
  const chiusura = suggerisciChiusura(rimanente, freccette);
  const preparato = doppioPreferito && chiusura?.length !== 1 ? singolo(doppioPreferito * 2) : undefined;
  if (preparato) return preparato;
  if (chiusura) return chiusura[0];
  if (rimanente <= 61) {
    // Non si chiude in questo turno: si lascia un doppio comodo.
    const resto = RESTI.find(singolo);
    if (resto) return singolo(resto)!;
  }
  return { settore: 20, moltiplicatore: rimanente > 61 ? 3 : 1 };
}

/** La freccetta che toglie proprio quei punti: meglio un singolo di un triplo. */
function cheVale(punti: number): Freccetta | undefined {
  if (punti >= 1 && punti <= 20) return { settore: punti as Settore, moltiplicatore: 1 };
  return punti > 0 && punti <= 60 && punti % 3 === 0 ? { settore: (punti / 3) as Settore, moltiplicatore: 3 } : undefined;
}

/**
 * Dove mira chi chiude solo sui suoi doppi: la strada più corta, al massimo di
 * tre freccette, anche se non bastano quelle che ha in mano. `undefined` se non c'è.
 */
function versoCari(rimanente: number, cari: Settore[]): Freccetta | undefined {
  const caro = cari.find((d) => d * 2 === rimanente);
  if (caro) return { settore: caro, moltiplicatore: 2 };
  const unaPrima = (r: number) => {
    const f = cari.flatMap((d) => cheVale(r - d * 2) ?? []);
    return f.find((x) => x.moltiplicatore === 1) ?? f[0];
  };
  // Con due prima del doppio si comincia dai suoi tripli, poi dal singolo più alto.
  const inizi: Freccetta[] = [
    ...cari.map((settore): Freccetta => ({ settore, moltiplicatore: 3 })),
    ...Array.from({ length: 20 }, (_, i): Freccetta => ({ settore: (20 - i) as Settore, moltiplicatore: 1 })),
  ];
  return unaPrima(rimanente) ?? inizi.find((f) => unaPrima(rimanente - valoreFreccetta(f)));
}

/** Dove mira un bot: quasi tutti come una persona, qualcuno ha i suoi numeri. */
export function miraDi(bot: DatiBot, rimanente: number, freccette: 1 | 2 | 3, caso: () => number): Freccetta {
  const caro = bot.doppiCari && versoCari(rimanente, bot.doppiCari);
  if (caro) return caro;
  // Il dado serve solo a chi ha più di un triplo: gli altri bot tirano come sempre.
  if (bot.tripli && rimanente > 61) return { settore: bot.tripli[Math.floor(caso() * bot.tripli.length)], moltiplicatore: 3 };
  return mira(rimanente, freccette, bot.doppioPreferito);
}

/**
 * Un dado che dallo stesso testo tira sempre gli stessi numeri, tra 0 e 1
 * (FNV-1a per il seme, poi mulberry32).
 */
export function dadoDa(testo: string): () => number {
  let seme = 2166136261;
  for (let i = 0; i < testo.length; i++) seme = Math.imul(seme ^ testo.charCodeAt(i), 16777619);
  return () => {
    seme = (seme + 0x6d2b79f5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), seme | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Dopo tanti giri del leg la mano di chi cresce smette di migliorare. */
const GIRI_DI_CRESCITA = 9;

/** Una freccetta del bot. `giro` parte da 0 a ogni leg, `caso` dà numeri tra 0 e 1 come Math.random. */
export function tira(bot: DatiBot, rimanente: number, freccette: 1 | 2 | 3, giro = 0, caso: () => number = Math.random): Tiro {
  const scelta = miraDi(bot, rimanente, freccette, caso);
  const verso = puntoDi(scelta);
  const forma = 1 + (bot.crescita ?? 0) * (1 - 2 * Math.min(1, giro / GIRI_DI_CRESCITA));
  // Box-Muller: due scarti con distribuzione normale.
  const ampiezza = (scelta.moltiplicatore === 2 ? bot.tremoreDoppi : bot.tremore) * forma * Math.sqrt(-2 * Math.log(1 - caso()));
  const angolo = caso() * Math.PI * 2;
  const punto = { x: verso.x + ampiezza * Math.cos(angolo), y: verso.y + ampiezza * Math.sin(angolo) };
  return { freccetta: freccettaIn(punto), punto };
}
