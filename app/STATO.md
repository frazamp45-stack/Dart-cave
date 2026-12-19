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
- M2: giocatori e partite persistenti con `expo-sqlite` in `dart-cave.db`. Le sei funzioni pubbliche restano invariate.

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

- **Nuova grafica partita**: schede giocatore colorate (piena per chi tira), numeri grandi in Barlow Condensed, "TOCCA A …!", chiusura suggerita, barra di inserimento con INVIA, tastierino Singolo/Doppio/Triplo/Bull/25/Mancato, punteggi rapidi
- **Feste** sui punteggi (`screens/Gioco/Festa.tsx`): 90+, 120+, 140+, 160+, checkout 100+, Big Fish (170 = T20 T20 BULL con freccette animate), 180 (tre freccette sul T20). Non bloccano i tocchi
- Jingle originali (`assets/suoni/`) e vibrazione

## 📋 Da fare
- Compiti M3–M7 dell'amico
- Suoni scelti dal telefono, canzoni di ingresso per giocatore, prematch saltabile (Claude)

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
