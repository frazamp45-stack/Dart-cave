# core/ — Motore di gioco

**Responsabile:** Claude · pacchetto `@dartcave/core`

## Cosa fa
Il "cervello" che conosce le regole, senza grafica:
- partite X01 da 501, 301 e 170, **solo double out**
- bust (punteggio sotto zero, a 1, o a zero senza doppio)
- set e leg personalizzabili
- alternanza di chi inizia ogni leg
- suggerimenti di chiusura (es. 170 = T20 T20 BULL)

Usato da `app/`, `stats/` e in futuro `online/`.

## ✅ Fatto
- Formato dati (`src/types.ts`), spiegato in `docs/FORMATO-DATI.md`
- Funzioni base sulle freccette: valore, doppio, validità, etichetta (`src/freccetta.ts`) con test

## 📋 Da fare
- C1: regole X01 double out, bust, set e leg
- C2: suggerimenti di chiusura
