# core/ — Motore di gioco

**Responsabile:** Claude

## Cosa fa
Il "cervello" che conosce le regole, senza grafica:
- partite X01 da 501, 301 e 170, **solo double out**
- bust (punteggio sotto zero, a 1, o a zero senza doppio)
- set e leg personalizzabili (al meglio di N)
- alternanza di chi inizia ogni leg
- suggerimenti di chiusura (es. 170 = T20 T20 Bull)
- registro di ogni freccetta

Usato da `app/`, `stats/` e `online/`.

## ✅ Fatto
- (niente ancora)

## 📋 Da fare
- Definire i tipi di dati (vedi `docs/FORMATO-DATI.md`)
- Regole X01 double out e bust
- Set e leg
- Suggerimenti di chiusura
- Test automatici
