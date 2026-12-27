/**
 * Colore di ogni giocatore in partita: quello scelto nel profilo, se c'è.
 * Se manca, o se due giocatori hanno scelto lo stesso, si prende il primo
 * colore libero della tavolozza, così in partita non si confondono mai.
 * Con lo stesso colore lo tiene chi usa il telefono: `io` è il suo posto.
 */
export function assegnaColori(scelti: (string | undefined)[], tavolozza: string[], io = -1): string[] {
  const mio = scelti[io]?.toLowerCase();
  const usati = new Set<string>(mio ? [mio] : []);
  const risultato: (string | undefined)[] = scelti.map((c, i) => {
    const chiave = c?.toLowerCase();
    if (i === io) return c;
    if (!c || !chiave || usati.has(chiave)) return undefined;
    usati.add(chiave);
    return c;
  });
  let i = 0;
  return risultato.map((c) => {
    if (c) return c;
    while (i < tavolozza.length - 1 && usati.has(tavolozza[i].toLowerCase())) i++;
    const libero = tavolozza[i % tavolozza.length];
    usati.add(libero.toLowerCase());
    i++;
    return libero;
  });
}
