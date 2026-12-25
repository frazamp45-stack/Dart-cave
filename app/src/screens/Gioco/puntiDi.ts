import type { Freccetta } from '@dartcave/core';
import { puntoDi, type Punto } from '../../bot/motore';

/** Di quanto si scosta la seconda e la terza freccetta nella stessa zona, in radianti: restano dentro lo spicchio. */
const SCARTI = [0, -0.11, 0.11];

/** Dove disegnare freccette di cui si sa solo la zona: al centro, e affiancate se la zona si ripete. */
export function puntiDi(freccette: Freccetta[]): Punto[] {
  return freccette.map((f, i) => {
    const p = puntoDi(f);
    const uguali = freccette.slice(0, i).filter((g) => g.settore === f.settore && g.moltiplicatore === f.moltiplicatore).length;
    if (!uguali) return p;
    // Sul bull lo spicchio non c'è: ci si sposta di lato.
    if (f.settore === 25) return f.moltiplicatore === 2 ? { x: uguali === 1 ? -3 : 3, y: 0 } : { x: uguali === 1 ? -6 : 6, y: 3 };
    const [cos, sin] = [Math.cos(SCARTI[uguali]), Math.sin(SCARTI[uguali])];
    return { x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos };
  });
}
