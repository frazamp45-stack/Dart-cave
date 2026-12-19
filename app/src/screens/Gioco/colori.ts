/**
 * Colore di ogni giocatore in partita: quello scelto nel profilo, se c'è.
 * Se manca, o se due giocatori hanno scelto lo stesso, si prende il primo
 * colore libero della tavolozza, così in partita non si confondono mai.
 */
export function assegnaColori(scelti: (string | undefined)[], tavolozza: string[]): string[] {
  const usati = new Set<string>();
  const risultato: (string | undefined)[] = scelti.map((c) => {
    const chiave = c?.toLowerCase();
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
