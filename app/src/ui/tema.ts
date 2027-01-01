import type { TextStyle } from 'react-native';

/** Tutto lo stile dell'app parte da qui. Le regole sono in docs/STILE.md. */

/** La palette Brace, scelta da Fra. Per cambiarla basta toccare questi valori. */
export const colori = {
  sfondo: '#0F0C0A',
  superficie: '#1D1916',
  superficieAlta: '#2D2722',
  linea: '#3F3730',
  testo: '#F7F3EC',
  testoTenue: '#B3ABA4',
  /** Andare avanti: una sola azione principale per schermata. */
  primario: '#CC4400',
  suPrimario: '#FFFFFF',
  /** Il principale più chiaro, per testi e icone sullo sfondo scuro. */
  primarioVivo: '#FF6A1F',
  /** Scelta attiva, statistiche e, in Home, la seconda azione: «Sfida online». */
  secondario: '#0B7A88',
  suSecondario: '#FFFFFF',
  secondarioVivo: '#35BFD0',
  /** Vittorie e chi è collegato. Mai per i tasti: il verde lì è solo degli anelli del bersaglio. */
  verde: '#35C978',
  /** Il giocatore tirato dal telefono: acciaio, così non si confonde con le persone. */
  bot: '#5F6B78',
  /** Il contorno delle maglie: stacca quelle nere dal fondo. */
  bordoMaglia: '#6B6159',
  /** Sconfitte e bust. */
  rosso: '#D3122F',
  /** Cancellare, errori. */
  pericolo: '#FF7A7A',
};

/** Il bersaglio vero: uguale con qualsiasi palette. */
export const bersaglio = { nero: '#17171A', crema: '#EFE3C6', rosso: '#D3122F', verde: '#0B8A43', bordo: '#0A0A0B' };

/** I trofei, dal più facile al più difficile: bronzo, argento, oro e cristallo. Solo per loro. */
export const metalli = [
  { pieno: '#B9733F', ombra: '#84492A', luce: '#E3A878' },
  { pieno: '#AAB4BF', ombra: '#737E8B', luce: '#E6ECF2' },
  { pieno: '#E0A526', ombra: '#A26E10', luce: '#FFDF82' },
  { pieno: '#35BFD0', ombra: '#0B7A88', luce: '#BDF3F8' },
];
/** La gemma sui traguardi fatti contro una persona. */
export const gemma = { pieno: '#E8256B', ombra: '#9C0F45', luce: '#FF9DBF' };
/** Un trofeo ancora da vincere. */
export const daVincere = { pieno: '#3F3730', ombra: '#2D2722', luce: '#5A5048' };

/** Un colore per giocatore, nell'ordine di lancio. */
export const nomiColori: Record<string, string> = {
  '#E0480B': 'Arancio', '#2F6BFF': 'Blu', '#F2B705': 'Oro', '#0B8A94': 'Turchese',
  '#7A35E8': 'Viola', '#0E8A45': 'Verde', '#D6248A': 'Fucsia',
  '#D3122F': 'Rosso', '#8A1538': 'Bordeaux', '#FF7A66': 'Corallo', '#FFD93B': 'Giallo', '#9CCB19': 'Lime', '#2FC79A': 'Menta', '#1F5B3A': 'Bosco',
  '#45B5F5': 'Celeste', '#23307A': 'Blu notte', '#4A3FC4': 'Indaco', '#B48CF2': 'Lilla', '#F58BB5': 'Rosa', '#7A4A24': 'Cuoio', '#CDB487': 'Sabbia',
  '#F7F3EC': 'Bianco', '#17171A': 'Nero',
  '#3DFF3A': 'Verde fluo', '#E4FF1A': 'Giallo fluo', '#00E5FF': 'Elettrico', '#FF1F8F': 'Rosa shock', '#A100FF': 'Ultravioletto', '#B4BEC9': 'Argento', '#CDEFFF': 'Ghiaccio',
};
export const coloriGiocatori = Object.keys(nomiColori);

/** I colori dei profili salvati prima della 1.2.0: stessa tinta, più intensa. */
const DI_PRIMA: Record<string, string> = {
  '#FF6B3D': '#E0480B', '#FFB020': '#F2B705', '#2EC4B6': '#0B8A94', '#9B7BFF': '#7A35E8', '#3DDC84': '#0E8A45', '#F472B6': '#D6248A',
};
export const coloreAttuale = (colore?: string) => (colore ? DI_PRIMA[colore.toUpperCase()] ?? colore : undefined);

const canali = (colore: string) => [1, 3, 5].map((i) => parseInt(colore.slice(i, i + 2), 16));
const luce = ([r, g, b]: number[]) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Testo leggibile sopra un colore di giocatore. */
export function testoSu(colore: string): string {
  return luce(canali(colore)) > 150 ? '#17171A' : '#FFFFFF';
}

/** Il secondo colore della maglia. Se manca o è uguale al primo, il disegno sparirebbe: allora bianco o nero. */
export const secondoPer = (colore: string, secondo?: string) => (secondo && secondo !== colore ? secondo : testoSu(colore) === '#FFFFFF' ? '#F7F3EC' : '#17171A');

const lineare = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminanza = (colore: string) => canali(colore).map(lineare).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Contrasto tra due colori, da 1 a 21: da 4,5 in su si legge anche il testo piccolo. */
export function contrasto(a: string, b: string): number {
  const [x, y] = [luminanza(a), luminanza(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** `quanto` va da 0 (tutto `a`) a 1 (tutto `b`). */
export function mescola(a: string, b: string, quanto: number): string {
  const [x, y] = [canali(a), canali(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * quanto).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Un bordo solo per i colori quasi neri, che sullo sfondo dell'app sparirebbero. */
export const contorno = (colore: string) => (luce(canali(colore)) < 40 ? { borderWidth: 1.5, borderColor: colori.bordoMaglia } : undefined);

/** Il colore di un giocatore schiarito quanto basta per leggerlo sullo sfondo scuro. */
export function suScuro(colore: string): string {
  const c0 = canali(colore);
  // Prima più intenso, poi verso il bianco: così resta vivo.
  const forza = Math.min(1.25, 255 / Math.max(1, ...c0));
  let c = c0.map((x) => x * forza);
  while (luce(c) < 125) c = c.map((x) => x + (255 - x) * 0.1);
  return '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
}

/** I caratteri caricati in app/_layout.tsx. Il peso sta nel nome: niente fontWeight. */
export const caratteri = {
  testo: 'Archivo_400Regular',
  etichetta: 'Archivo_600SemiBold',
  tasto: 'Archivo_700Bold',
  titolo: 'Anton_400Regular',
  /** Punteggio, tasti dei numeri e feste. */
  punteggio: 'Anton_400Regular',
};

/** s dentro un gruppo, m tra le card, l tra le sezioni. */
export const spazi = { xs: 4, s: 8, sm: 12, m: 16, l: 24, xl: 32, xxl: 48 };
export const raggio = { card: 20, bottone: 26, tasto: 18, icona: 14 };
export const misure = { colonna: 640, tocco: 48, bottone: 52, testata: 64, cardMinima: 156,
  /** I tasti della partita non si allungano oltre. */
  tastiera: 480 };

/** Le sole grandezze di testo dell'app. */
export const tipografia = {
  punteggio: { fontFamily: caratteri.punteggio, fontSize: 78, lineHeight: 92 },
  enorme: { fontFamily: caratteri.titolo, fontSize: 54, lineHeight: 64 },
  titolo: { fontFamily: caratteri.titolo, fontSize: 25, lineHeight: 32 },
  sottotitolo: { fontFamily: caratteri.titolo, fontSize: 20, lineHeight: 28 },
  corpo: { fontFamily: caratteri.testo, fontSize: 16, lineHeight: 24 },
  bottone: { fontFamily: caratteri.tasto, fontSize: 16, lineHeight: 22 },
  nota: { fontFamily: caratteri.testo, fontSize: 14, lineHeight: 20 },
  etichetta: { fontFamily: caratteri.etichetta, fontSize: 14, lineHeight: 20 },
} satisfies Record<string, TextStyle>;
