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
/** Un foro: gira al contrario, così resta vuoto dentro a una forma fatta con `cerchio` o `rett`. */
const foro = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0z`;
const poligono = (punti: [number, number][]) => 'M' + punti.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'z';
const raggiera = (x: number, y: number, r: number, gradi: number): [number, number] => [x + r * Math.cos((gradi * Math.PI) / 180), y + r * Math.sin((gradi * Math.PI) / 180)];
const stella = (x: number, y: number, r: number) => poligono(passi(0, 9, 1).map((i) => raggiera(x, y, i % 2 ? r * 0.42 : r, i * 36 - 90)));
const esagono = (x: number, y: number, r: number) => poligono(passi(0, 5, 1).map((i) => raggiera(x, y, r, i * 60)));
const spezzata = (y: number, ampia: number, lunga: number) => 'M' + passi(-lunga, 100 + lunga, lunga).map((x, i) => `${n(x)} ${n(y + (i % 2 ? ampia : 0))}`).join('L');
const onda = (y: number) => `M-20 ${n(y)}q10 -9 20 0` + 't20 0'.repeat(6);
const cuore = (x: number, y: number) => `M${n(x)} ${n(y + 7)}c-10 -7 -9 -13 -4.5 -13q3.5 0 4.5 3.5q1 -3.5 4.5 -3.5c4.5 0 5.5 6 -4.5 13z`;
const picca = (x: number, y: number) => `M${n(x)} ${n(y - 8)}c8 7 9 13 4.5 13q-2.5 0 -3.5 -2l2 5h-6l2 -5q-1 2 -3.5 2c-4.5 0 -3.5 -6 4.5 -13z`;
const freccetta = (x: number, y: number) => `M${n(x - 13)} ${n(y + 13)}l8 -10l2 2zM${n(x - 5)} ${n(y + 2)}l8 -8l3 3l-8 8zM${n(x + 3)} ${n(y - 5)}l1 -8l7 -5l-1 6l6 -1l-5 7l-8 1z`;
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
  spalle: { nome: 'Spalle', forme: [...piena('M-10 -10H110V26L50 40L-10 26z'), ...linea(2.5, 'M-10 33L50 47L110 33')] },
  griglia: { nome: 'Griglia', forme: linea(2, ...passi(2, 98, 12).flatMap((v) => [`M${v} 0v100`, `M0 ${v}h100`])) },
  scozzese: {
    nome: 'Scozzese',
    forme: [...linea(7, ...passi(17, 83, 33).flatMap((v) => [`M${v} 0v100`, `M0 ${v}h100`])), ...linea(1.5, ...passi(7, 93, 33).flatMap((v) => [`M${v} 0v100`, `M0 ${v}h100`, `M${v + 20} 0v100`, `M0 ${v + 20}h100`]))],
  },
  mattoni: { nome: 'Mattoni', forme: linea(2, ...passi(0, 100, 12).flatMap((y, i) => [`M0 ${y}h100`, ...passi(i % 2 ? 2 : 14, 100, 24).map((x) => `M${x} ${y}v12`)])) },
  squame: { nome: 'Squame', forme: linea(2, ...passi(0, 96, 8).flatMap((y, i) => passi(i % 2 ? -8 : 0, 100, 16).map((x) => `M${x} ${y}a8 8 0 0 0 16 0`))) },
  triangoli: { nome: 'Triangoli', forme: piena(...passi(0, 90, 15).flatMap((y, i) => passi(i % 2 ? -8 : 0, 100, 16).map((x) => poligono([[x, y + 14], [x + 8, y], [x + 16, y + 14]])))) },
  pioggia: { nome: 'Pioggia', forme: [{ d: passi(0, 100, 14).flatMap((y, i) => passi(i % 2 ? 7 : 0, 105, 14).map((x) => `M${x} ${y}l-4 9`)).join(''), tratto: 2.5 }] },
  coriandoli: {
    nome: 'Coriandoli',
    forme: piena(...passi(0, 99, 11).flatMap((y, r) => passi(0, 99, 11).map((x, c) => {
      const giro = (r * 47 + c * 71) % 180;
      const [cx, cy] = [x + ((r * 5 + c * 3) % 7), y + ((r * 3 + c * 5) % 7)];
      return poligono([25, 155, 205, 335].map((g) => raggiera(cx, cy, 3.4, g + giro)));
    }))),
  },
  tigre: {
    nome: 'Tigre',
    forme: piena(...passi(4, 100, 16).flatMap((y, i) => [
      `M-4 ${y - 5}C14 ${y - 6} 28 ${y - 2} ${i % 2 ? 46 : 38} ${y + 8}C26 ${y + 4} 12 ${y + 4} -4 ${y + 5}z`,
      `M104 ${y + 3}C86 ${y + 2} 72 ${y + 6} ${i % 2 ? 62 : 54} ${y + 16}C74 ${y + 12} 88 ${y + 12} 104 ${y + 13}z`,
    ])),
  },
  leopardo: {
    nome: 'Leopardo',
    forme: linea(3.2, ...passi(4, 100, 13).flatMap((y, r) => passi(r % 2 ? 11 : 3, 104, 16).flatMap((x, c) => {
      const giro = (r * 83 + c * 131) % 360;
      return [[0, 110], [150, 300]].map(([a, b]) => {
        const [p, q] = [raggiera(x, y, 4.4, a + giro), raggiera(x, y, 4.4, b + giro)];
        return `M${n(p[0])} ${n(p[1])}A4.4 4.4 0 0 1 ${n(q[0])} ${n(q[1])}`;
      });
    }))),
  },
  pixel: { nome: 'Pixel', forme: piena(...passi(0, 95, 5).flatMap((y, r) => passi(0, 95, 5).filter((_, c) => (r * 37 + c * 53 + r * c * 7) % 19 < r - 3).map((x) => rett(x, y, 5.1, 5.1)))) },
  schegge: {
    nome: 'Schegge',
    forme: piena('M-5 6L30 22L12 38L-5 30z', 'M38 -5L62 -5L52 26L34 18z', 'M72 -5L105 -5L105 20L80 30L64 18z', 'M58 32L78 38L94 34L84 58L62 52z', 'M20 42L46 32L50 56L28 66L6 54z', 'M-5 66L18 74L10 105L-5 105z', 'M28 76L54 64L60 84L40 105L22 100z', 'M68 64L105 62L105 82L76 92z', 'M64 98L100 92L105 105L62 105z'),
  },
  circuito: {
    nome: 'Circuito',
    forme: [
      ...linea(2.4, 'M8 100V62L24 46V18', 'M24 100V74L40 58V34', 'M40 100V82L50 72V6', 'M60 0V24L74 38V62', 'M76 0V16L90 30V78', 'M62 100V78L76 74', 'M0 34H10', 'M90 100V92'),
      ...piena(cerchio(24, 15, 4), cerchio(40, 31, 4), cerchio(74, 65, 4), cerchio(90, 81, 4), cerchio(79, 73, 4), cerchio(13, 34, 4), cerchio(62, 50, 4)),
    ],
  },
  colata: { nome: 'Colata', forme: piena('M-10 -10H110V34Q104 44 98 34V30Q93 24 88 32V58Q82 68 76 58V36Q71 28 66 38V76Q59 87 52 76V40Q47 32 42 40V52Q36 62 30 52V34Q25 26 20 36V66Q14 76 8 66V38Q2 30 -10 40z') },
  grotta: { nome: 'Grotta', forme: piena('M-10 -10H110V24L98 30L92 48L86 26L76 22L68 60L60 24L50 20L42 40L36 22L28 26L20 56L13 24L4 28L-10 20z', 'M-10 110V84L4 80L10 64L17 84L30 88L38 70L46 90L58 88L66 78L72 90L82 84L89 66L96 84L110 80V110z') },
  montagne: { nome: 'Montagne', forme: piena('M56 26L69 44L62 41L57 47L51 41L44 45z', 'M41 49L51 46L57 52L62 46L72 49L86 68L94 60L110 80V110H-10V82L16 56L27 68z') },
  tramonto: {
    nome: 'Tramonto',
    forme: piena('M18 50A32 32 0 0 1 82 50z', ...[[53, 5, 32], [61, 4.4, 30.5], [68.5, 3.6, 26.5], [75, 2.6, 20]].map(([y, a, l]) => rett(50 - l, y, 2 * l, a))),
  },
  ragnatela: {
    nome: 'Ragnatela',
    forme: linea(1.8, ...passi(0, 330, 30).map((g) => { const [x, y] = raggiera(26, 22, 130, g); return `M26 22L${n(x)} ${n(y)}`; }),
      ...[10, 22, 36, 52, 70, 90].map((r) => {
        const giro = passi(0, 360, 30);
        return giro.slice(1).reduce((d, g) => {
          const [[a, b], [x, y]] = [raggiera(26, 22, r * 0.84, g - 15), raggiera(26, 22, r, g)];
          return `${d}Q${n(a)} ${n(b)} ${n(x)} ${n(y)}`;
        }, `M${26 + r} 22`);
      })),
  },
  spirale: { nome: 'Spirale', forme: linea(7, 'M' + passi(0, 1800, 15).map((g) => raggiera(50, 50, g / 21, g)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L')) },
  artigli: { nome: 'Artigli', forme: piena(...[0, 20, 40].map((x) => `M${34 + x} ${10 + x / 4}C${38 + x} 40 ${28 + x} 66 ${8 + x} ${84 + x / 5}C${18 + x} 62 ${26 + x} 38 ${34 + x} ${10 + x / 4}z`)) },
  ali: {
    nome: 'Ali',
    // Cinque piume per parte, a ventaglio.
    forme: piena(...[1, -1].flatMap((v) => [[-46, 58], [-28, 54], [-9, 48], [12, 40], [36, 30]].map(([g, l]) => {
      const punto = (r: number, gradi: number) => { const [x, y] = raggiera(50, 56, r, gradi); return `${n(v > 0 ? x : 100 - x)} ${n(y)}`; };
      return `M${punto(6, g)}Q${punto(l * 0.55, g - 17)} ${punto(l, g - 4)}Q${punto(l * 0.8, g + 11)} ${punto(6, g)}z`;
    }))),
  },
  corona: { nome: 'Corona', forme: piena('M30 64L25 36L38 49L50 28L62 49L75 36L70 64z', 'M30 68H70V74H30z', cerchio(25, 33, 3), cerchio(50, 24, 3.5), cerchio(75, 33, 3)) },
  teschio: {
    nome: 'Teschio',
    forme: piena('M50 16C28 16 20 32 22 48C23 56 27 60 32 62V76H40V70H45V78H55V70H60V76H68V62C73 60 77 56 78 48C80 32 72 16 50 16z', foro(38.5, 46, 7), foro(61.5, 46, 7), 'M50 52L55 61H45z'),
  },
  freccette: { nome: 'Freccette', forme: sparsi(34, freccetta) },
  cuori: { nome: 'Cuori', forme: sparsi(22, cuore) },
  picche: { nome: 'Picche', forme: sparsi(22, picca) },
  quadrifogli: { nome: 'Quadrifogli', forme: sparsi(24, (x, y) => [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]].map(([a, b]) => cerchio(x + a, y + b, 3.6)).join('') + `M${n(x - 0.8)} ${n(y)}h1.6l3 10h-2z`) },
} satisfies Record<string, { nome: string; forme: Forma[] }>;

export type Disegno = keyof typeof disegni;

/** Come si sfogliano nella scelta: dal più semplice al più vistoso. */
export const famiglieDisegni: { nome: string; disegni: Disegno[] }[] = [
  { nome: 'Classici', disegni: ['unita', 'strisce', 'gessato', 'cerchi', 'fascia', 'colonna', 'fianchi', 'spalle', 'banda', 'diagonali', 'meta', 'taglio', 'quarti', 'croce', 'freccia', 'griglia', 'scozzese', 'scacchi'] },
  { nome: 'Fantasie', disegni: ['saette', 'onde', 'rombi', 'pois', 'triangoli', 'alveare', 'squame', 'mattoni', 'pioggia', 'coriandoli', 'schizzi', 'mimetica', 'tigre', 'leopardo', 'pixel', 'schegge', 'circuito', 'spirale'] },
  { nome: 'Figure', disegni: ['bersaglio', 'freccette', 'grotta', 'fiamme', 'fulmine', 'raggi', 'colata', 'artigli', 'ragnatela', 'teschio', 'ali', 'corona', 'montagne', 'tramonto', 'stelle', 'cuori', 'picche', 'quadrifogli'] },
];
