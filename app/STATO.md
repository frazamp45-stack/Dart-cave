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
- Progetto Expo creato, navigazione tra tutte le schermate
- **M1** Tema La Caverna e componenti riutilizzabili. Colori e caratteri restano provvisori fino alla conferma di Fra (F2).
- **M3** Home con accesso alle partite in corso, ultimo riepilogo e barra di navigazione inferiore.
- M2: giocatori e partite persistenti con `expo-sqlite` in `dart-cave.db`. Le sei funzioni pubbliche restano invariate.

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

## 📋 Da fare
- Compiti M4–M7 dell'amico

## M1 — Componenti in `src/ui/`

- In `tema.ts` si modificano colori, spazi, raggi, misure e tipografia. Gli identificatori esistenti restano compatibili con Gioco e Fine partita.
- `Schermata` contiene una colonna scorrevole con gradiente e margini per tablet. Sotto l'intestazione dello Stack carica Barlow Condensed Bold dal pacchetto locale. `Testo` usa il font di sistema per il corpo e come riserva per titoli e numeri.
- `Card` raggruppa contenuti. `CardAzione` e `Bottone` accettano `onPress` o possono essere figli di `Link asChild`. Le card con accento primario o secondario si affiancano in una riga con ritorno a capo.
- `Segnaposto.tsx` mostra gli esempi sulle rotte esistenti. Home definitiva, navigazione inferiore, logo e icona restano fuori da M1.

## M2 — Salvataggio locale

- Ogni salvataggio inserisce o aggiorna per ID. Le partite conservano il JSON completo, inclusi i nomi originali, anche se il profilo cambia o viene eliminato.
- Le operazioni sono eseguite in ordine. Per riprendere una partita si usa `caricaPartita(id)`. Un ID assente restituisce `undefined`, mentre un errore SQLite va gestito dalla schermata.
- Lo schema SQLite usa `PRAGMA user_version` (1), indipendente da `versioneFormato` della partita. I dati precedenti erano solo in memoria.
- `npm test` usa file SQLite temporanei tramite `node:sqlite` e simula il ponte Expo. Test eseguiti con Node 24.
- Prova su dispositivo da completare con le schermate integrate: salvare un turno, chiudere e riaprire l'app, ricaricare lo stesso ID e verificare punteggio e storico su iOS e Android.

## M3 — Home

- La Home aggiorna i dati da SQLite quando torna in primo piano nel navigatore. Mostra la partita locale in corso creata più di recente e permette di espandere le altre. Le partite abbandonate e quelle online sono escluse.
- I punti, il turno, il set e il leg arrivano da `statoPartita`. Riprendi apre `/gioco` con l’ID originale. L’ultima partita locale finita rimanda a `/fine-partita`.
- La barra è nella Home. Le rotte M4–M7 restano provvisorie. Il bersaglio è un’illustrazione della Home, il logo definitivo resta da scegliere.
- Verificato su web con un turno da 60 punti e riapertura a 441–501. Ripetere su Expo Go per iOS e Android. Per servire l’export web statico occorrono gli stessi header COOP e COEP configurati per Metro in `app/metro.config.js`.
