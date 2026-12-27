import { suggerisciChiusura, valoreFreccetta, type Freccetta } from '@dartcave/core';
import { puntoDi, type Punto } from '../../bot/motore';

/** Di quanto si scosta la seconda e la terza freccetta nella stessa zona, in radianti: restano dentro lo spicchio. */
const SCARTI = [0, -0.11, 0.11];

/** Appena oltre il filo esterno del doppio, che è a 100. */
const FUORI = 106;

/** Una freccetta fuori mentre si può chiudere cade accanto al doppio di chiusura consigliato. */
function puntoFuori(resto: number, inMano: 1 | 2 | 3): Punto {
  const doppio = suggerisciChiusura(resto, inMano)?.at(-1);
  // Il bull è al centro: accanto non c'è un «fuori».
  if (!doppio || doppio.settore === 25) return puntoDi({ settore: 0, moltiplicatore: 1 });
  const p = puntoDi(doppio);
  const k = FUORI / Math.hypot(p.x, p.y);
  return { x: p.x * k, y: p.y * k };
}

/**
 * Dove disegnare freccette di cui si sa solo la zona: al centro, e affiancate se
 * la zona si ripete. `rimanente` è il punteggio prima del turno.
 */
export function puntiDi(freccette: Freccetta[], rimanente: number): Punto[] {
  return freccette.map((f, i) => {
    const resto = freccette.slice(0, i).reduce((r, g) => r - valoreFreccetta(g), rimanente);
    const p = f.settore === 0 ? puntoFuori(resto, (3 - i) as 1 | 2 | 3) : puntoDi(f);
    const uguali = freccette.slice(0, i).filter((g) => g.settore === f.settore && g.moltiplicatore === f.moltiplicatore).length;
    if (!uguali) return p;
    // Sul bull lo spicchio non c'è: ci si sposta di lato.
    if (f.settore === 25) return f.moltiplicatore === 2 ? { x: uguali === 1 ? -3 : 3, y: 0 } : { x: uguali === 1 ? -6 : 6, y: 3 };
    const [cos, sin] = [Math.cos(SCARTI[uguali]), Math.sin(SCARTI[uguali])];
    return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos };
  });
}
