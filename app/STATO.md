# app/ — L'app (schermate)

**Responsabili:** Claude (Gioco, Fine partita) · Amico (tutto il resto)

## Cosa fa
L'app Expo (SDK 58, Expo Router, TypeScript) che si installa su Android, iPhone e iPad.

| Schermata | Rotta | Cartella | Compito | Chi |
|---|---|---|---|---|
| Home | `/` | `src/screens/Home` | M3 | Amico |
| Giocatori | `/giocatori` | `src/screens/Giocatori` | M4 | Amico |
| Nuova partita | `/nuova-partita` | `src/screens/NuovaPartita` | M5 | Amico |
| Partita | `/gioco` | `src/screens/Gioco` | C3 | Claude |
| Fine partita | `/fine-partita` | `src/screens/FinePartita` | C4 | Claude |
| Storico | `/storico` | `src/screens/Storico` | M6 | Amico |
| Statistiche | `/statistiche` | `src/screens/Statistiche` | M7 | Amico |

Altre cartelle: `src/ui/` tema e componenti (M1, Amico), `src/storage/` salvataggio (M2, Amico).

## ✅ Fatto
- Progetto Expo creato, navigazione tra tutte le schermate (per ora segnaposto)
- Tema provvisorio scuro
- M2: giocatori e partite persistenti con `expo-sqlite` in `dart-cave.db`. Le sei funzioni pubbliche restano invariate.

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

## 📋 Da fare
- Compiti M1, M3–M7 dell'amico

## M2 — Salvataggio locale

- Ogni salvataggio inserisce o aggiorna per ID. Le partite conservano il JSON completo, inclusi i nomi originali, anche se il profilo cambia o viene eliminato.
- Le operazioni sono eseguite in ordine. Per riprendere una partita si usa `caricaPartita(id)`. Un ID assente restituisce `undefined`, mentre un errore SQLite va gestito dalla schermata.
- Lo schema SQLite usa `PRAGMA user_version` (1), indipendente da `versioneFormato` della partita. I dati precedenti erano solo in memoria.
- `npm test` usa file SQLite temporanei tramite `node:sqlite` e simula il ponte Expo. Test eseguiti con Node 24.
- Prova su dispositivo da completare con le schermate integrate: salvare un turno, chiudere e riaprire l'app, ricaricare lo stesso ID e verificare punteggio e storico su iOS e Android.
