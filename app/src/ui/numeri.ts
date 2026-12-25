/** Numeri scritti all'italiana, con la virgola. */
export const decimali = (v: number, cifre = 1) => v.toFixed(cifre).replace('.', ',');
/** `v` va da 0 a 1. */
export const percentuale = (v?: number, cifre = 0) => (v === undefined ? '–' : decimali(v * 100, cifre) + '%');
