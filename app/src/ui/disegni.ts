/**
 * I disegni delle maglie, su un quadrato 100 × 100 che riempie la scheda.
 * Il fondo è il primo colore, le forme sono nel secondo. Solo forme e numeri:
 * chi le mostra è `Maglia.tsx`.
 */
export interface Forma {
  d: string;
  /** Se c'è, la forma è una linea di questo spessore; altrimenti è piena. */
  tratto?: number;
}

const passi = (da: number, a: number, ogni: number) => Array.from({ length: Math.floor((a - da) / ogni) + 1 }, (_, i) => da + i * ogni);
const n = (v: number) => String(Math.round(v * 10) / 10);
const rett = (x: number, y: number, l: number, a: number) => `M${n(x)} ${n(y)}h${n(l)}v${n(a)}h${n(-l)}z`;
const cerchio = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;
const poligono = (punti: [number, number][]) => 'M' + punti.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'z';
const raggiera = (x: number, y: number, r: number, gradi: number): [number, number] => [x + r * Math.cos((gradi * Math.PI) / 180), y + r * Math.sin((gradi * Math.PI) / 180)];
const stella = (x: number, y: number, r: number) => poligono(passi(0, 9, 1).map((i) => raggiera(x, y, i % 2 ? r * 0.42 : r, i * 36 - 90)));
const esagono = (x: number, y: number, r: number) => poligono(passi(0, 5, 1).map((i) => raggiera(x, y, r, i * 60)));
const spezzata = (y: number, ampia: number, lunga: number) => 'M' + passi(-lunga, 100 + lunga, lunga).map((x, i) => `${n(x)} ${n(y + (i % 2 ? ampia : 0))}`).join('L');
const onda = (y: number) => `M-20 ${n(y)}q10 -9 20 0` + 't20 0'.repeat(6);
const piena = (...d: string[]): Forma[] => [{ d: d.join('') }];
const linea = (tratto: number, ...d: string[]): Forma[] => [{ d: d.join(''), tratto }];
/** Sfalsati di mezza casella una riga sì e una no. */
const sparsi = (ogni: number, f: (x: number, y: number) => string) =>
  piena(...passi(0, 100, ogni).flatMap((y, i) => passi(i % 2 ? ogni / 2 : 0, 100 + ogni, ogni).map((x) => f(x, y))));

export const disegni = {
  unita: { nome: 'Tinta unita', forme: [] },
  strisce: { nome: 'A strisce', forme: piena(...passi(5, 95, 20).map((x) => rett(x, 0, 10, 100))) },
  gessato: { nome: 'Gessato', forme: linea(1.6, ...passi(5, 95, 10).map((x) => `M${x} 0v100`)) },
  cerchi: { nome: 'A cerchi', forme: piena(...passi(5, 95, 20).map((y) => rett(0, y, 100, 10))) },
  fascia: { nome: 'Fascia', forme: piena(rett(0, 34, 100, 32)) },
  colonna: { nome: 'Colonna', forme: piena(rett(34, 0, 32, 100)) },
  fianchi: { nome: 'Fianchi', forme: piena(rett(0, 0, 22, 100), rett(78, 0, 22, 100)) },
  banda: { nome: 'Banda', forme: linea(24, 'M-10 -10L110 110') },
  diagonali: { nome: 'Diagonali', forme: linea(7, ...passi(-100, 100, 20).map((x) => `M${x} 100L${x + 100} 0`)) },
  meta: { nome: 'Metà e metà', forme: piena(rett(50, 0, 50, 100)) },
  taglio: { nome: 'Taglio', forme: piena('M100 0V100H0z') },
  quarti: { nome: 'A quarti', forme: piena(rett(50, 0, 50, 50), rett(0, 50, 50, 50)) },
  croce: { nome: 'Croce', forme: piena(rett(26, 0, 14, 100), rett(0, 40, 100, 14)) },
  freccia: { nome: 'Punta', forme: linea(12, 'M-5 18L50 62L105 18', 'M-5 44L50 88L105 44') },
  saette: { nome: 'Zig zag', forme: linea(6, ...passi(0, 100, 20).map((y) => spezzata(y - 5, 10, 10))) },
  onde: { nome: 'Onde', forme: linea(6, ...passi(5, 105, 18).map(onda)) },
  scacchi: { nome: 'Scacchi', forme: piena(...passi(0, 90, 10).flatMap((y, i) => passi(i % 2 ? 10 : 0, 90, 20).map((x) => rett(x, y, 10, 10)))) },
  rombi: { nome: 'Rombi', forme: sparsi(20, (x, y) => poligono([[x, y - 9], [x + 7, y], [x, y + 9], [x - 7, y]])) },
  pois: { nome: 'A pois', forme: sparsi(16, (x, y) => cerchio(x, y, 4)) },
  stelle: { nome: 'Stelle', forme: sparsi(22, (x, y) => stella(x, y, 7)) },
  alveare: {
    nome: 'Alveare',
    forme: linea(2, ...passi(0, 7, 1).flatMap((c) => passi(0, 7, 1).map((r) => esagono(c * 15, r * 17.3 + (c % 2 ? 8.65 : 0), 10)))),
  },
  raggi: { nome: 'Raggi', forme: piena(...passi(0, 345, 30).map((g) => poligono([[50, 50], raggiera(50, 50, 110, g), raggiera(50, 50, 110, g + 15)]))) },
  bersaglio: { nome: 'Bersaglio', forme: [...linea(8, cerchio(50, 50, 44), cerchio(50, 50, 26)), ...piena(cerchio(50, 50, 9))] },
  fiamme: {
    nome: 'Fiamme',
    forme: piena('M0 100V62C6 66 8 58 6 46C16 54 16 66 20 70C26 62 24 48 20 36C34 46 36 60 38 68C46 58 48 40 42 22C60 38 62 56 60 70C68 64 70 52 68 40C80 50 80 62 82 70C88 64 90 56 88 46C98 54 98 60 100 64V100z'),
  },
  fulmine: { nome: 'Fulmine', forme: piena('M62 -4L22 56H46L34 104L80 40H55L74 -4z') },
  schizzi: {
    nome: 'Schizzi',
    forme: piena(...[[16, 20, 11], [34, 12, 4], [8, 40, 3], [30, 34, 3], [72, 30, 15], [92, 14, 5], [54, 16, 3], [94, 46, 4], [50, 44, 4], [26, 70, 14], [8, 88, 6], [46, 84, 5], [48, 62, 3], [80, 74, 11], [64, 92, 6], [96, 92, 7], [66, 58, 3], [6, 62, 3]].map(([x, y, r]) => cerchio(x, y, r))),
  },
  mimetica: {
    nome: 'Mimetica',
    forme: piena('M-4 10C12 2 22 14 36 8S52 22 40 28S16 24 10 32S-6 24 -4 10z', 'M58 -4C74 -2 72 12 88 10S108 22 98 32S76 26 68 34S50 20 58 -4z', 'M22 44C38 36 46 50 60 46S78 60 64 68S42 60 34 70S12 58 22 44z', 'M84 48C96 42 108 52 104 66S88 72 82 64S76 54 84 48z', 'M-4 66C8 60 14 74 22 80S20 100 8 98S-10 78 -4 66z', 'M48 82C62 76 70 88 84 84S96 104 76 104S36 96 48 82z'),
  },
} satisfies Record<string, { nome: string; forme: Forma[] }>;

export type Disegno = keyof typeof disegni;
export const elencoDisegni = Object.keys(disegni) as Disegno[];
