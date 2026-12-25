import app from '../app.json';

/**
 * Il numero di versione dell'app. Si cambia in un posto solo, `version` in
 * app.json, a ogni modifica che arriva sui telefoni: lo controlla la CI.
 * Non entra nell'impronta delle build, quindi non serve un APK nuovo.
 */
export const VERSIONE: string = app.expo.version;

/** Negativo se `a` è più vecchia di `b`, 0 se sono uguali. */
export function confrontaVersioni(a: string, b: string): number {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
}

/** Cosa dire della versione di un amico. */
export function statoVersione(sua: string | undefined, mia = VERSIONE): { testo: string; allarme: boolean } {
  if (!sua) return { testo: 'Versione non ancora rilevata', allarme: false };
  const d = confrontaVersioni(sua, mia);
  if (d < 0) return { testo: `v${sua} · deve aggiornare`, allarme: true };
  if (d > 0) return { testo: `v${sua} · più nuova della tua: aggiorna`, allarme: true };
  return { testo: `v${sua} · come la tua`, allarme: false };
}
