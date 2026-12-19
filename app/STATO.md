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
- **M1** Tema La Caverna e componenti riutilizzabili. Colori e caratteri restano provvisori fino alla conferma di Fra (F2).
- Salvataggio provvisorio in memoria, con le funzioni definitive (`salvaPartita`, `elencoPartite`, ...)

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

## 📋 Da fare
- Compiti M2–M7 dell'amico

## M1 — Componenti in `src/ui/`

- In `tema.ts` si modificano colori, spazi, raggi, misure e tipografia. Gli identificatori esistenti restano compatibili con Gioco e Fine partita.
- `Schermata` contiene una colonna scorrevole con gradiente e margini per tablet. Sotto l'intestazione dello Stack carica Barlow Condensed Bold dal pacchetto locale. `Testo` usa il font di sistema per il corpo e come riserva per titoli e numeri.
- `Card` raggruppa contenuti. `CardAzione` e `Bottone` accettano `onPress` o possono essere figli di `Link asChild`. Le card con accento primario o secondario si affiancano in una riga con ritorno a capo.
- `Segnaposto.tsx` mostra gli esempi sulle rotte esistenti. Home definitiva, navigazione inferiore, logo e icona restano fuori da M1.
