import type { Giocatore } from '@dartcave/core';

export type Sponsor = NonNullable<Giocatore['sponsor']>;

/** Il logo di uno sponsor inventato: due righe di testo, i suoi colori e un segno su 24 × 24. */
export interface Logo {
  /** La riga piccola: di solito il mestiere. */
  sopra?: string;
  nome: string;
  fondo: string;
  inchiostro: string;
  /** Un disegno pieno; con `tratto` è una linea di quello spessore. */
  segno?: { d: string; tratto?: number };
}

/*
 * Le chiavi sono salvate nei giocatori: un nome si può cambiare, la chiave no.
 * Tutto inventato: niente marchi veri né nomi che ci somigliano.
 */
export const marchi: Record<string, Logo> = {
  'punta-moscia': { nome: 'Punta Moscia', fondo: '#17171A', inchiostro: '#FF7A66', segno: { d: 'M3 5H13Q21 5 20 20', tratto: 3 } },
  'mira-altrove': { nome: 'Mira Altrove', fondo: '#B4BEC9', inchiostro: '#17171A', segno: { d: 'M8 9A6 6 0 1 0 8 21A6 6 0 1 0 8 9z M8 15H8.1 M11 4H22 M18 1L22 4L18 7', tratto: 2.5 } },
  'rimbalzo-pro': { nome: 'Rimbalzo Pro', fondo: '#E4FF1A', inchiostro: '#17171A', segno: { d: 'M2 6L10 19L15 9L22 19', tratto: 3 } },
  'alette-rotte': { nome: 'Alette Rotte', fondo: '#D3122F', inchiostro: '#F7F3EC', segno: { d: 'M2 12L9 4H15L12 10L15 12L10 14L14 20H9z M17 5H22L18 11z M18 14L22 20H18z' } },
  fuorimuro: { nome: 'Fuorimuro', fondo: '#7A4A24', inchiostro: '#F7F3EC', segno: { d: 'M2 5H11V10H2z M13 5H22V10H13z M2 12H6V17H2z M8 12H17V17H8z M19 12H22V17H19z' } },
  'quasi-triplo': { nome: 'Quasi Triplo', fondo: '#1F5B3A', inchiostro: '#F2B705', segno: { d: 'M2 9Q12 1 22 9L20 13Q12 7 4 13z M14 15H18V19H14z M16 21H19V24H16z' } },
  'ventisei-darts': { nome: 'Ventisei Darts', fondo: '#2F6BFF', inchiostro: '#F7F3EC', segno: { d: 'M4 4H9V20H4z M11 9H15V20H11z M17 9H21V20H17z' } },
  'tre-nel-muro': { nome: 'Tre nel Muro', fondo: '#F7F3EC', inchiostro: '#8A1538', segno: { d: 'M22 1V23 M2 5H18 M2 12H18 M2 19H18 M14 2L18 5L14 8 M14 9L18 12L14 15 M14 16L18 19L14 22', tratto: 2 } },
  'gomito-rigido': { nome: 'Gomito Rigido', fondo: '#45B5F5', inchiostro: '#17171A', segno: { d: 'M5 2V18H21', tratto: 6 } },
  tremarella: { nome: 'Tremarella', fondo: '#A100FF', inchiostro: '#F7F3EC', segno: { d: 'M2 12L5 6L8 18L11 6L14 18L17 6L20 18L22 12', tratto: 2.5 } },
};

export const principali: Record<string, Logo> = {
  'il-triplo-uno': { sopra: 'Onoranze Funebri', nome: 'Il Triplo Uno', fondo: '#17171A', inchiostro: '#F7F3EC', segno: { d: 'M10 1H14V7H20V11H14V23H10V11H4V7H10z' } },
  'autospurgo-bullseye': { sopra: 'Autospurgo', nome: 'Bullseye', fondo: '#0E8A45', inchiostro: '#E4FF1A', segno: { d: 'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2z M12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9z', tratto: 3 } },
  'banca-del-buco': { sopra: 'Banca', nome: 'Del Buco', fondo: '#23307A', inchiostro: '#F2B705', segno: { d: 'M12 2L22 8V10H2V8z M4 12H7V18H4z M10.5 12H13.5V18H10.5z M17 12H20V18H17z M2 20H22V22H2z' } },
  'sballo-totale': { sopra: 'Assicurazioni', nome: 'Sballo Totale', fondo: '#D3122F', inchiostro: '#F7F3EC', segno: { d: 'M12 2L21 5V12Q21 19 12 23Q3 19 3 12V5z' } },
  'ultimo-giro': { sopra: 'Birrificio', nome: 'Ultimo Giro', fondo: '#F2B705', inchiostro: '#17171A', segno: { d: 'M4 8H16V22H4z M17 10H22V18H17V16H20V12H17z M3 6A3 3 0 0 1 7 2.5A4 4 0 0 1 13 2.5A3 3 0 0 1 17 6z' } },
  'cinquecentouno-rate': { sopra: 'Mutui', nome: 'Cinquecentouno Rate', fondo: '#7A4A24', inchiostro: '#F7F3EC', segno: { d: 'M12 2L23 12H20V22H14V15H10V22H4V12H1z' } },
  'leg-perso': { sopra: 'Materassi', nome: 'Leg Perso', fondo: '#45B5F5', inchiostro: '#23307A', segno: { d: 'M1 5H4V13H8V9H19Q23 9 23 13V20H20V17H4V20H1z' } },
  'nove-freccette': { sopra: 'Compro Oro', nome: 'Nove Freccette', fondo: '#FFD93B', inchiostro: '#17171A', segno: { d: 'M6 4H18L23 10L12 22L1 10z' } },
  'bull-e-maiale': { sopra: 'Salumificio', nome: 'Bull & Maiale', fondo: '#F58BB5', inchiostro: '#8A1538', segno: { d: 'M12 6A10 7 0 1 0 12 20A10 7 0 1 0 12 6z M8 10.5V15.5 M16 10.5V15.5', tratto: 3 } },
  'scuse-pronte': { sopra: 'Noleggio', nome: 'Scuse Pronte', fondo: '#E0480B', inchiostro: '#F7F3EC', segno: { d: 'M2 3H22V17H12L6 23V17H2z' } },
  'triplo-malto': { sopra: 'Birra', nome: 'Triplo Malto', fondo: '#8A1538', inchiostro: '#FFD93B', segno: { d: 'M2 8L7 5V9L12 5L17 9V5L22 8L20 12H4z M5 14H19V17H5z M6 19H18V22H6z' } },
  'ultimo-doppio': { sopra: 'Calmante', nome: 'Ultimo Doppio', fondo: '#CDEFFF', inchiostro: '#23307A', segno: { d: 'M8 7H11V17H8A5 5 0 0 1 8 7z M13 7H16A5 5 0 0 1 16 17H13z' } },
  'centottanta-battiti': { sopra: 'Energy Drink', nome: 'Centottanta Battiti', fondo: '#17171A', inchiostro: '#3DFF3A', segno: { d: 'M1 13H6L9 4L14 21L17 13H23', tratto: 3 } },
  'quasi-vinte': { sopra: 'Scommesse', nome: 'Quasi Vinte', fondo: '#1F5B3A', inchiostro: '#F7F3EC', segno: { d: 'M2 5H22V9A3 3 0 0 0 22 15V19H2V15A3 3 0 0 0 2 9z' } },
};

export const generici: Record<string, Logo> = {
  'oculista-mancato': { sopra: 'Oculista', nome: 'Mancato', fondo: '#F7F3EC', inchiostro: '#23307A' },
  'osteria-del-ventisei': { sopra: 'Osteria', nome: 'Del Ventisei', fondo: '#8A1538', inchiostro: '#CDB487' },
  'la-punta-storta': { sopra: 'Ferramenta', nome: 'La Punta Storta', fondo: '#F2B705', inchiostro: '#17171A' },
  'muro-bucato': { sopra: 'Stuccatore', nome: 'Muro Bucato', fondo: '#CDB487', inchiostro: '#17171A' },
  'gomito-d-oro': { sopra: 'Fisioterapia', nome: 'Gomito d’Oro', fondo: '#0B8A94', inchiostro: '#F7F3EC' },
  'terza-freccia': { sopra: 'Autoscuola', nome: 'Terza Freccia', fondo: '#2F6BFF', inchiostro: '#F7F3EC' },
  'maglia-sudata': { sopra: 'Lavanderia', nome: 'Maglia Sudata', fondo: '#CDEFFF', inchiostro: '#23307A' },
  'luce-storta': { sopra: 'Elettricista', nome: 'Luce Storta', fondo: '#17171A', inchiostro: '#FFD93B' },
  'era-dentro': { sopra: 'Avvocato', nome: 'Era Dentro', fondo: '#23307A', inchiostro: '#F7F3EC' },
  'doppio-uno': { sopra: 'Notaio', nome: 'Doppio Uno', fondo: '#F7F3EC', inchiostro: '#17171A' },
  mollica: { sopra: 'Panificio', nome: 'Mollica', fondo: '#7A4A24', inchiostro: '#FFD93B' },
  'mano-fredda': { sopra: 'Gelateria', nome: 'Mano Fredda', fondo: '#45B5F5', inchiostro: '#17171A' },
  'ritenta-domani': { sopra: 'Meccanico', nome: 'Ritenta Domani', fondo: '#D6248A', inchiostro: '#F7F3EC' },
  mezzanotte: { sopra: 'Kebab', nome: 'Mezzanotte', fondo: '#D3122F', inchiostro: '#FFD93B' },
  'la-capra-bendata': { sopra: 'Agriturismo', nome: 'La Capra Bendata', fondo: '#1F5B3A', inchiostro: '#F7F3EC' },
  'mano-ferma': { sopra: 'Enoteca', nome: 'Mano Ferma', fondo: '#8A1538', inchiostro: '#F7F3EC' },
  'tiro-sbagliato': { sopra: 'Vetreria', nome: 'Tiro Sbagliato', fondo: '#2FC79A', inchiostro: '#17171A' },
  'tre-punte': { sopra: 'Dentista', nome: 'Tre Punte', fondo: '#F7F3EC', inchiostro: '#0E8A45' },
  'match-dart': { sopra: 'Psicologo', nome: 'Match Dart', fondo: '#B48CF2', inchiostro: '#17171A' },
  'primo-turno': { sopra: 'Agenzia Viaggi', nome: 'Primo Turno', fondo: '#FF7A66', inchiostro: '#17171A' },
};

export const nomeSponsor = ({ sopra, nome }: Logo) => [sopra, nome].filter(Boolean).join(' ');

/** Solo sponsor che esistono: i dati possono arrivare da un altro telefono o da una versione più nuova. */
export function sponsorValidi(s: unknown): Sponsor | undefined {
  const { marchio, principale, altri } = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
  const c = (chiave: unknown, elenco: Record<string, Logo>): chiave is string => typeof chiave === 'string' && Object.hasOwn(elenco, chiave);
  if (!c(marchio, marchi) || !c(principale, principali) || !Array.isArray(altri)) return undefined;
  const buoni = [...new Set(altri)].filter((a) => c(a, generici));
  return buoni.length === 3 ? { marchio, principale, altri: buoni } : undefined;
}

/**
 * Un marchio di freccette, uno sponsor grande e tre piccoli, a caso. Finché
 * ce n'è, si evitano quelli che hanno già gli altri giocatori del telefono.
 */
export function sorteggiaSponsor(presi: Sponsor[], caso: () => number = Math.random): Sponsor {
  const pesca = (elenco: Record<string, Logo>, usati: string[], quanti: number) => {
    const mischia = (l: string[]) => l.map((k) => [caso(), k] as const).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
    const [liberi, gia] = [false, true].map((si) => mischia(Object.keys(elenco).filter((k) => usati.includes(k) === si)));
    return [...liberi, ...gia].slice(0, quanti);
  };
  return {
    marchio: pesca(marchi, presi.map((s) => s.marchio), 1)[0],
    principale: pesca(principali, presi.map((s) => s.principale), 1)[0],
    altri: pesca(generici, presi.flatMap((s) => s.altri), 3),
  };
}
