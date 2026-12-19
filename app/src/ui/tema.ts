import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';

// La Caverna, proposta in attesa di F2. Vedi docs/STILE.md.
export const colori = {
  sfondo: '#101114',
  sfondoAlto: '#1C1C20',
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

/** Nomi dei caratteri Barlow Condensed caricati in app/_layout.tsx (schermata di gioco). */
export const caratteri = {
  titolo: 'BarlowCondensed_800ExtraBold',
  numero: 'BarlowCondensed_700Bold',
  medio: 'BarlowCondensed_600SemiBold',
};

export const spazi = { xs: 4, s: 8, sm: 12, m: 16, l: 24, xl: 32, xxl: 48 };
export const raggio = { card: 20, bottone: 999, icona: 14 };
export const misure = { colonna: 640, tocco: 48, cardMinima: 156 };
export const font = { Titoli: BarlowCondensed_700Bold };
export const tipografia = {
  numero: { fontSize: 64, lineHeight: 72, fontVariant: ['tabular-nums'] },
  titolo: { fontSize: 48, lineHeight: 54 },
  sottotitolo: { fontSize: 26, lineHeight: 32 },
  corpo: { fontSize: 16, lineHeight: 24 },
  nota: { fontSize: 14, lineHeight: 20 },
  bottone: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  etichetta: { fontSize: 12, lineHeight: 18, fontWeight: '700', letterSpacing: 1.6, textTransform: 'uppercase' },
} satisfies Record<string, import('react-native').TextStyle>;
