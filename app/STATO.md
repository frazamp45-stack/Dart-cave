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
- Salvataggio provvisorio in memoria, con le funzioni definitive (`salvaPartita`, `elencoPartite`, ...)

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

- **Nuova grafica partita**: schede giocatore colorate (piena per chi tira), numeri grandi in Barlow Condensed, "TOCCA A …!", chiusura suggerita, barra di inserimento con INVIA, tastierino Singolo/Doppio/Triplo/Bull/25/Mancato, punteggi rapidi
- **Feste** sui punteggi (`screens/Gioco/Festa.tsx`): 90+, 120+, 140+, 160+, checkout 100+, Big Fish (170 = T20 T20 BULL con freccette animate), 180 (tre freccette sul T20). Non bloccano i tocchi
- Jingle originali (`assets/suoni/`) e vibrazione

## 📋 Da fare
- Compiti M1, M3–M7 dell'amico
- Suoni scelti dal telefono, canzoni di ingresso per giocatore, prematch saltabile (Claude)
