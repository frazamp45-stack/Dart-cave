/**
 * I disegni delle maglie, su un quadrato 100 × 100 che riempie la scheda.
 * Il fondo è il primo colore, le forme sono nel secondo. Solo forme e numeri:
 * chi le mostra è `Maglia.tsx`.
 */
export interface Forma {
  d: string;
  /** Se c'è, la forma è una linea di questo spessore; altrimenti è piena. */
  tratto?: number;
  /** Le parti una dentro l'altra si alternano: piena, vuota, piena. */
  alterna?: true;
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
const incisa = (...d: string[]): Forma[] => [{ d: d.join(''), alterna: true }];
/** Un punto a destra dell'asse: distanza, altezza e, se ci si arriva in curva, il punto che la tira. */
type Mezzo = [x: number, y: number, tiraX?: number, tiraY?: number];
const passo = ([x, y, a, b]: Mezzo, verso = 1) => (a === undefined ? 'L' : `Q${n(50 + verso * a)} ${n(b!)} `) + `${n(50 + verso * x)} ${n(y)}`;
/** Una figura simmetrica, dalla metà destra: parte e finisce sull'asse. */
const simmetrica = (punti: Mezzo[]) => {
  const ritorno = punti.slice(0, -1).map(([x, y], i): Mezzo => [x, y, punti[i + 1][2], punti[i + 1][3]]).reverse();
  return `M${n(50 + punti[0][0])} ${n(punti[0][1])}${punti.slice(1).map((q) => passo(q)).join('')}${ritorno.map((q) => passo(q, -1)).join('')}z`;
};
/** Lo stesso pezzo a destra e a sinistra dell'asse. */
const coppia = (punti: Mezzo[]) => [1, -1].map((v) => `M${n(50 + v * punti[0][0])} ${n(punti[0][1])}${punti.slice(1).map((q) => passo(q, v)).join('')}z`).join('');
const occhi = (x: number, y: number, r: number) => cerchio(50 - x, y, r) + cerchio(50 + x, y, r);
/** Un rettangolo con gli angoli tondi, girato intorno al suo centro. */
const tondo = (x: number, y: number, l: number, a: number, r: number, gradi = 0) => {
  const [c, s] = [Math.cos((gradi * Math.PI) / 180), Math.sin((gradi * Math.PI) / 180)];
  const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  const [w, h] = [l / 2, a / 2];
  return `M${p(-w + r, -h)}L${p(w - r, -h)}Q${p(w, -h)} ${p(w, -h + r)}L${p(w, h - r)}Q${p(w, h)} ${p(w - r, h)}L${p(-w + r, h)}Q${p(-w, h)} ${p(-w, h - r)}L${p(-w, -h + r)}Q${p(-w, -h)} ${p(-w + r, -h)}z`;
};
/** Sfalsati di mezza casella una riga sì e una no. */
const sparsi = (ogni: number, f: (x: number, y: number) => string) =>
  piena(...passi(0, 100, ogni).flatMap((y, i) => passi(i % 2 ? ogni / 2 : 0, 100 + ogni, ogni).map((x) => f(x, y))));
const dado = (x: number, y: number, lato: number, gradi: number, punti: [number, number][]) =>
  tondo(x, y, lato, lato, lato * 0.18, gradi) + punti.map(([a, b]) => cerchio(...raggiera(x, y, Math.hypot(a, b) * lato * 0.27, (Math.atan2(b, a) * 180) / Math.PI + gradi), lato * 0.085)).join('');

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
  drago: {
    nome: 'Drago',
    forme: incisa(
      simmetrica([[0, 27], [5, 20], [9, 29], [13, 24], [15, 14, 17, 20], [24, 3, 16, 7], [25, 24, 21, 14], [22, 35], [37, 29], [30, 42], [39, 48], [29, 52], [34, 63], [23, 60], [17, 68], [15, 80], [8, 88], [0, 85]]),
      coppia([[6, 48], [21, 39], [17, 49], [10, 51]]), coppia([[3, 74], [9, 69], [8, 77]]), simmetrica([[0, 31], [3.5, 37], [0, 45]]), simmetrica([[0, 50], [3, 55], [0, 62]]),
    ),
  },
  lupo: {
    nome: 'Lupo',
    forme: incisa(
      simmetrica([[0, 31], [9, 27], [20, 7], [28, 30], [30, 45], [37, 54], [28, 56], [30, 66], [20, 65], [10, 80], [0, 86]]),
      coppia([[14, 28], [19, 16], [23, 31]]), coppia([[7, 49], [21, 41], [17, 51]]), coppia([[4, 53], [7, 55], [8, 67]]), simmetrica([[0, 71], [6, 71], [4, 76], [0, 79]]),
    ),
  },
  toro: {
    nome: 'Toro',
    forme: [...incisa(
      simmetrica([[0, 32], [10, 29], [20, 32], [35, 8, 36, 28], [27, 41, 50, 34], [38, 43, 33, 39], [24, 50, 34, 51], [15, 70], [15, 79, 18, 75], [0, 85, 11, 86]]),
      coppia([[8, 47], [19, 43], [15, 51]]), coppia([[3.5, 76], [9, 73, 8, 72], [6, 79, 10, 78]]), simmetrica([[0, 38], [4, 44], [0, 56]]),
    ), ...linea(3, 'M44 84a6.5 7 0 1 0 12 0')],
  },
  squalo: {
    nome: 'Squalo',
    forme: incisa(
      simmetrica([[0, 3], [24, 46, 18, 18], [45, 74, 38, 54], [26, 72, 34, 70], [21, 95, 26, 86], [0, 95]]), occhi(12, 28, 2.6), coppia([[23, 52], [21, 50], [22, 68], [24, 68]]),
      // La bocca: ogni dente entra verso il centro, agli angoli resta liscia.
      poligono(passi(0, 345, 15).flatMap((g) => {
        const punto = (verso: number, r: number): [number, number] => { const [x, y] = raggiera(0, 0, r, verso); return [50 + x, 60 + y * 1.3]; };
        return g % 180 < 25 || g % 180 > 155 || g % 30 === 0 ? [punto(g, 18)] : [punto(g - 13, 18), punto(g, 10), punto(g + 13, 18)];
      })),
    ),
  },
  serpente: {
    nome: 'Serpente',
    forme: [...incisa(
      simmetrica([[0, 11], [11, 20, 10, 11], [9, 29, 12, 25], [27, 46, 26, 32], [9, 69, 27, 60], [9, 72], [0, 72]]),
      coppia([[3, 19], [8, 17], [7, 22]]), coppia([[13, 40], [20, 48, 20, 42], [14, 56, 19, 54]]), ...[38, 45, 52, 59].map((y) => simmetrica([[0, y], [6, y - 1], [6, y + 2], [0, y + 3]])),
    ), ...piena(tondo(50, 78, 54, 8, 4), tondo(50, 88, 66, 8, 4)), ...linea(1.8, 'M50 28V33')],
  },
  scorpione: {
    nome: 'Scorpione',
    forme: [
      ...linea(3, ...[[41, -9], [48, -2], [55, 5], [62, 11]].flatMap(([y, g]) => [1, -1].map((v) => `M50 ${y}L${50 + v * 17} ${y + g / 2 - 3}L${50 + v * 26} ${y + g + 5}`))),
      ...linea(5, ...[1, -1].map((v) => `M${50 + v * 5} 38Q${50 + v * 18} 38 ${50 + v * 20} 26`)),
      ...piena(coppia([[15, 27], [18, 6, 9, 12], [21, 19, 17, 14], [28, 8, 27, 14], [25, 27, 32, 22]]), tondo(50, 50, 18, 30, 8), cerchio(50, 69, 5.5), cerchio(53, 77, 5), cerchio(60, 83, 4.6), cerchio(69, 84, 4.2), cerchio(76, 78, 3.8), 'M72 74Q70 62 79 58Q76 66 81 74z'),
    ],
  },
  corvo: {
    nome: 'Corvo',
    forme: [...incisa('M14 36L31 27Q38 15 50 20Q58 24 60 34Q76 48 88 78L74 73L72 84L62 72Q42 76 34 58Q29 46 32 38z', cerchio(41, 28, 2.6), 'M50 42Q66 52 74 66Q58 64 50 42z'), ...linea(2.6, 'M48 70L46 86M38 88L46 86L52 89M57 72L57 86M49 88L57 86L64 89')],
  },
  pipistrello: {
    nome: 'Pipistrello',
    forme: incisa(simmetrica([[0, 33], [3, 33], [7, 23], [9, 38], [15, 41, 12, 41], [26, 24, 20, 34], [46, 46, 42, 28], [34, 53, 39, 44], [22, 59, 27, 48], [10, 64, 15, 54], [0, 80, 4, 66]]), coppia([[2, 40], [6, 37], [5.5, 42]])),
  },
  gorilla: {
    nome: 'Gorilla',
    forme: incisa(
      simmetrica([[0, 9], [20, 26, 17, 10], [24, 38], [33, 42, 33, 36], [26, 56, 33, 55], [27, 68], [18, 84, 27, 80], [0, 90, 9, 90]]),
      simmetrica([[0, 42], [10, 37, 4, 37], [20, 45, 20, 37], [13, 55, 19, 52], [21, 68, 20, 60], [0, 81, 20, 80]]),
      coppia([[5, 47], [15, 43], [12, 50]]), coppia([[2, 62], [8, 58, 5, 57], [7, 64, 10, 63]]), simmetrica([[0, 70], [13, 68], [12, 73], [0, 75]]),
    ),
  },
  birra: {
    nome: 'Boccale di birra',
    forme: [...piena(cerchio(31, 29, 8), cerchio(42, 23, 9), cerchio(54, 24, 9), cerchio(62, 30, 8), cerchio(38, 31, 6.5), cerchio(49, 30, 7.5), 'M57 32V45a4.5 4.5 0 0 0 9 0V32z'), ...incisa('M26 40H54V46a7.5 7.5 0 0 0 15 0V40V82Q69 87 64 87H31Q26 87 26 82z', tondo(36, 65, 5, 30, 2.5), tondo(47.5, 67, 5, 26, 2.5), tondo(59, 69, 5, 22, 2.5)), ...linea(6, 'M69 48H76Q82 48 82 54V68Q82 74 76 74H69')],
  },
  bomba: {
    nome: 'Bomba',
    forme: [...incisa(cerchio(45, 61, 26), 'M26 60A20 20 0 0 1 41 42L42.5 47A15 15 0 0 0 31.5 60z'), ...piena(tondo(61.5, 36, 18, 8, 2, 40), poligono(passi(0, 15, 1).map((i) => raggiera(82, 17, i % 2 ? 4.5 : 11, i * 22.5)))), ...linea(3.5, 'M64 33Q68 22 76 21')],
  },
  pugno: {
    nome: 'Pugno',
    forme: piena(...[[30, 38, 27], [42.5, 35, 33], [55, 36, 31], [67, 39, 25]].map(([x, y, a]) => tondo(x, y, 11, a, 5)), 'M24 55L36 55Q38 50 44 54L58 54Q64 54 64 59T58 64H46V67H66Q72 67 72 54V62Q72 72 65 77H34Q24 70 24 55z', tondo(49.5, 86, 33, 13, 3)),
  },
  dadi: {
    nome: 'Dadi',
    forme: incisa(dado(38, 38, 38, -14, [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]), dado(63, 72, 32, 18, [[-1, -1], [0, 0], [1, 1]])),
  },
  ancora: {
    nome: 'Ancora',
    forme: [...linea(5, cerchio(50, 18, 7)), ...linea(7, 'M50 25V82', 'M36 36H64', 'M22 60Q26 82 50 84Q74 82 78 60'), ...piena('M14 66L20 50L32 62z', 'M86 66L80 50L68 62z')],
  },
  rosa: {
    nome: 'Rosa',
    forme: [...incisa('M50 10Q62 8 66 17Q78 20 75 32Q77 44 65 49Q58 57 50 54Q42 57 35 49Q23 44 25 32Q22 20 34 17Q38 8 50 10z', 'M33 21Q29 30 35 38Q42 46 54 44Q62 42 64 35Q60 47 48 48Q30 47 29 32Q29 25 33 21z', 'M41 17Q35 24 39 32Q45 40 55 37Q61 33 59 25Q57 20 51 20Q58 24 55 31Q50 36 44 31Q39 25 41 17z', 'M64 20Q71 24 70 33Q69 40 65 43Q68 32 64 20z'), ...linea(4, 'M50 53Q53 70 48 94'), ...piena('M51 74Q56 58 76 60Q72 76 51 77z', 'M49 86Q44 70 25 70Q28 86 49 89z')],
  },
  occhio: {
    nome: 'Occhio',
    forme: incisa('M12 50Q50 12 88 50Q50 88 12 50z', 'M21 50Q50 22 79 50Q50 78 21 50z', cerchio(50, 50, 14.5), cerchio(50, 50, 6.5), ...[60, 90, 120, 240, 270, 300].map((g) => poligono([raggiera(50, 50, 28, g - 6), raggiera(50, 50, 42, g), raggiera(50, 50, 28, g + 6)]))),
  },
  fantasma: {
    nome: 'Fantasma',
    forme: incisa('M24 84V44Q24 14 50 14Q76 14 76 44V84L67.3 76L58.7 86L50 76L41.3 86L32.7 76z', 'M34 42a6 8 0 1 0 12 0a6 8 0 1 0 -12 0z', 'M54 42a6 8 0 1 0 12 0a6 8 0 1 0 -12 0z', 'M44 61a6 7 0 1 0 12 0a6 7 0 1 0 -12 0z'),
  },
  alieno: {
    nome: 'Alieno',
    forme: incisa(simmetrica([[0, 11], [29, 36, 28, 11], [0, 89, 27, 66]]), coppia([[4, 56], [23, 38, 8, 40], [4, 56, 21, 57]]), coppia([[1.5, 65], [3, 65], [2.5, 68]]), simmetrica([[0, 75], [6, 74], [0, 78, 3, 78]])),
  },
} satisfies Record<string, { nome: string; forme: Forma[] }>;

export type Disegno = keyof typeof disegni;

export const formeDi = (disegno?: string): Forma[] => (disegno && Object.hasOwn(disegni, disegno) ? disegni[disegno as Disegno].forme : []);

/** Disegnate grandi quanto il quadrato: sulla maglia si rimpiccioliscono, così stanno tra le maniche e sotto il collo. */
const GRANDI: string[] = ['drago', 'lupo', 'toro', 'squalo', 'serpente', 'scorpione', 'corvo', 'pipistrello', 'gorilla', 'fantasma', 'alieno', 'occhio', 'birra', 'dadi', 'bomba', 'pugno', 'ancora', 'rosa'];
export const misuraDi = (disegno?: string) => (disegno && GRANDI.includes(disegno) ? 'translate(11 13) scale(0.78)' : undefined);

/** Come si sfogliano nella scelta: dal più semplice al più vistoso. */
export const famiglieDisegni: { nome: string; disegni: Disegno[] }[] = [
  { nome: 'Classici', disegni: ['unita', 'strisce', 'gessato', 'cerchi', 'fascia', 'colonna', 'fianchi', 'spalle', 'banda', 'diagonali', 'meta', 'taglio', 'quarti', 'croce', 'freccia', 'griglia', 'scozzese', 'scacchi'] },
  { nome: 'Fantasie', disegni: ['saette', 'onde', 'rombi', 'pois', 'triangoli', 'alveare', 'squame', 'mattoni', 'pioggia', 'coriandoli', 'schizzi', 'mimetica', 'tigre', 'leopardo', 'pixel', 'schegge', 'circuito', 'spirale'] },
  { nome: 'Figure', disegni: ['bersaglio', 'freccette', 'grotta', 'fiamme', 'fulmine', 'raggi', 'colata', 'artigli', 'ragnatela', 'teschio', 'ali', 'corona', 'montagne', 'tramonto', 'stelle', 'cuori', 'picche', 'quadrifogli',
    'drago', 'lupo', 'toro', 'squalo', 'serpente', 'scorpione', 'corvo', 'pipistrello', 'gorilla', 'fantasma', 'alieno', 'occhio', 'birra', 'dadi', 'bomba', 'pugno', 'ancora', 'rosa'] },
];
