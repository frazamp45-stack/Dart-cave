// Colori e caratteri di Dart Cave (docs/STILE.md).
export const colori = {
  sfondo: '#101114',
  superficie: '#1B1D22',
  superficieAlta: '#262931',
  linea: '#2F333C',
  testo: '#F5F2EB',
  testoTenue: '#9C9A94',
  testoSuChiaro: '#101114',
  primario: '#FFB020',
  secondario: '#2EC4B6',
  verde: '#3DDC84',
  rosso: '#EF4444',
};

/** Un colore per giocatore, nell'ordine di lancio. */
export const coloriGiocatori = ['#FF6B3D', '#FFB020', '#2EC4B6', '#9B7BFF', '#3DDC84', '#F472B6'];

/** Testo leggibile sopra un colore di giocatore. */
export function testoSu(colore: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colore.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? colori.testoSuChiaro : '#FFFFFF';
}

/** Caratteri caricati in app/_layout.tsx. */
export const font = {
  titolo: 'BarlowCondensed_800ExtraBold',
  numero: 'BarlowCondensed_700Bold',
  medio: 'BarlowCondensed_600SemiBold',
};

export const spazi = { s: 8, m: 16, l: 24 };

export const raggio = { card: 20, bottone: 999 };
