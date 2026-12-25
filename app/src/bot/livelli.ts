import type { DatiBot } from '@dartcave/core';

/**
 * I venti livelli: cinque personaggi, quattro aggettivi ciascuno. Le medie
 * seguono la scala di DartCounter, da 15-25 fino a 90 e oltre.
 *
 * L'id di un livello resta sempre quello: il bilancio contro ogni bot si conta da lì.
 */
export type Personaggio = 'turista' | 'birretta' | 'geometra' | 'macellaio' | 'cavernicolo' | 'gemello';

export interface Bot {
  id: string;
  /** Per esteso, es. «Il Turista Smarrito». */
  nome: string;
  dati: DatiBot;
}

export interface LivelloBot extends Bot {
  /** Da 1 a 20. */
  livello: number;
  aggettivo: string;
  /** Media a 3 freccette, misurata facendogli giocare migliaia di leg da 501. */
  media: number;
}

type Grado = [aggettivo: string, media: number, tremore: number];

interface Scheda {
  nome: string;
  motto: string;
  /** Tremore sui doppi rispetto al resto: sotto 1 si concentra, sopra 1 gli tremano le mani. */
  doppi: number;
  crescita?: number;
  gradi: Grado[];
}

export const PERSONAGGI: Record<Exclude<Personaggio, 'gemello'>, Scheda> = {
  turista: {
    nome: 'Il Turista', motto: 'A volte manca il bersaglio.', doppi: 0.8,
    gradi: [['Smarrito', 15, 33.1], ['Distratto', 20, 26.4], ['Curioso', 25, 21.6], ['Abbronzato', 30, 17.9]],
  },
  birretta: {
    nome: 'Zio Birretta', motto: 'Migliora a ogni giro.', doppi: 0.8, crescita: 0.25,
    gradi: [['Assetato', 35, 18.3], ['Allegro', 38, 16.45], ['Brillo', 42, 14.2], ['Ispirato', 46, 12.45]],
  },
  geometra: {
    nome: 'Il Geometra', motto: 'Preciso, ma trema sui doppi.', doppi: 1.15,
    gradi: [['Praticante', 50, 9.15], ['Pignolo', 53, 8.6], ['Puntiglioso', 57, 8.05], ['Millimetrico', 61, 7.5]],
  },
  macellaio: {
    nome: 'Il Macellaio', motto: 'Solo T20, niente complimenti.', doppi: 0.8,
    gradi: [['Affilato', 65, 7.75], ['Sanguigno', 69, 7.2], ['Spietato', 72, 6.85], ['Feroce', 75, 6.45]],
  },
  cavernicolo: {
    nome: 'Il Cavernicolo', motto: 'La Cave è casa sua.', doppi: 0.8,
    gradi: [['Affamato', 79, 6.05], ['Furioso', 83, 5.65], ['Primordiale', 88, 5.2], ['Leggendario', 95, 4.6]],
  },
};

export const LIVELLI: LivelloBot[] = Object.entries(PERSONAGGI)
  .flatMap(([personaggio, s]) => s.gradi.map(([aggettivo, media, tremore], i) => ({
    nome: `${s.nome} ${aggettivo}`, aggettivo, media,
    dati: { personaggio, grado: i + 1, tremore, tremoreDoppi: tremore * s.doppi, ...(s.crescita && { crescita: s.crescita }) },
  })))
  .map((l, i) => ({ ...l, livello: i + 1, id: `bot-${i + 1}` }));

export const NOME_GEMELLO = 'Il Tuo Gemello';

/** Dentro una frase: «Sfida il Turista», «Tira Zio Birretta». */
export const inFrase = (nome: string) => nome.replace(/^Il /, 'il ');

/** Il personaggio senza aggettivo, per quando c'è poco spazio. */
export function nomeBreve(personaggio: string): string {
  return personaggio in PERSONAGGI ? PERSONAGGI[personaggio as keyof typeof PERSONAGGI].nome : 'Gemello';
}
