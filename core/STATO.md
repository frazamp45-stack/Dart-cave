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
- Funzioni base sulle freccette: valore, doppio, validità, etichetta (`src/freccetta.ts`)
- **C1** Motore X01 (`src/motore.ts`): `creaPartita`, `registraTurno` (per freccetta o per totale), `statoPartita`, `annullaUltimoTurno`, bust, set e leg, rotazione di chi inizia, % al doppio
- **C2** Suggerimenti di chiusura (`src/chiusure.ts`): `suggerisciChiusura(rimanente, freccetteRimaste)`
- `correggiTurno`: riscrive un turno vecchio del leg in corso, quelli dopo tengono i loro punti. Rifiuta una correzione che chiude il leg o che non ci sta con i turni dopo
- Test automatici per tutto

## 📋 Da fare
- Niente per la fase 1. Eventuali regole nuove (es. abbandono partita) quando servono.

## Come si usa
```ts
import { creaPartita, registraTurno, statoPartita, suggerisciChiusura } from '@dartcave/core';

let p = creaPartita({ id, impostazioni, giocatori });
p = registraTurno(p, { tipo: 'totale', punteggio: 100 });
p = registraTurno(p, { tipo: 'freccette', freccette: [{ settore: 20, moltiplicatore: 3 }, ...] });
statoPartita(p); // chi tira, punti rimasti, leg e set vinti
suggerisciChiusura(170); // T20 T20 BULL
```

## Minigiochi (Claude)

`src/allenamento.ts`: regole degli otto minigiochi di allenamento. Si salvano solo le freccette; `andamentoDi` le rigioca e dice chi tira, a cosa e com'è andata. `VARIANTI` elenca le versioni: le chiavi sono salvate e non si cambiano.
