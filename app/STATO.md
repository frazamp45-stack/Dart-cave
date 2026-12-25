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
| Sfida online | `/online` | `src/screens/Online` | Fase 2 | Amico |

Altre cartelle: `src/ui/` tema e componenti (M1, Amico), `src/storage/` salvataggio (M2, Amico).

## ✅ Fatto
- Progetto Expo creato, navigazione tra tutte le schermate
- **M1** Tema La Caverna e componenti riutilizzabili. Colori e caratteri restano provvisori fino alla conferma di Fra (F2).
- **M3** Home con accesso alle partite in corso, ultimo riepilogo e barra di navigazione inferiore.
- M2: giocatori e partite persistenti con `expo-sqlite` in `dart-cave.db`. Le sei funzioni pubbliche restano invariate.

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

- **Nuova grafica partita**: schede giocatore colorate (piena per chi tira), numeri grandi in Barlow Condensed, "TOCCA A …!", chiusura suggerita, barra di inserimento con INVIA, tastierino Singolo/Doppio/Triplo/Bull/25/Mancato, punteggi rapidi
- **Feste** sui punteggi (`screens/Gioco/Festa.tsx`): 90+, 120+, 140+, 160+, checkout 100+, Big Fish (170 = T20 T20 BULL con freccette animate), 180 (tre freccette sul T20). Non bloccano i tocchi
- Jingle originali (`assets/suoni/`) e vibrazione
- **M4** Creazione, modifica e cancellazione con conferma, colore e soprannome. Le modifiche conservano ID e audio. Lo storico mantiene i nomi originali.
- **M5** Selezione dei profili in ordine, 501/301/170, leg e set nei due formati. La scelta iniziale avviene in Gioco dopo il salvataggio.
- **M6** Storico ordinato per data di creazione, ricerca per nome storico, filtro per stato, ripresa locale e accesso ai riepiloghi.
- **M7** Statistiche personali per mese, anno e punteggio. Andamento degli ultimi sei periodi giocati, bilancio per avversario, doppi e classifica locale per categoria.

- **Fase 2** Sala privata, duello, riepiloghi e statistiche online. [Configurazione e collaudo](../online/STATO.md).
- **Statistiche online** Confronto con ogni avversario affrontato, selezione del formato e aggiornamento manuale nella sala.
- **Storico online** Dalla sala si possono consultare le sfide in pagine da dieci. Il ritorno dal riepilogo conserva pagina e filtro.
- **Rivincita online** Dopo una vittoria o una sconfitta si può invitare lo stesso amico, gestire un invito già presente o entrare nella sfida attiva.

## 📋 Da fare
- Provare conferma con codice, rientro dai link e Realtime su due telefoni.
- Verifiche su iOS e Android della fase locale M1–M7
- Suoni scelti dal telefono, canzoni di ingresso, prematch: fatti (Claude), vedi sotto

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
- La barra è nella Home. Il bersaglio è un’illustrazione della Home, il logo definitivo resta da scegliere.
- Verificato su web con un turno da 60 punti e riapertura a 441–501. Ripetere su Expo Go per iOS e Android. Per servire l’export web statico occorrono gli stessi header COOP e COEP configurati per Metro in `app/metro.config.js`.

## Suoni, prematch e animazioni (Claude)

- `src/suoni/`: scelta di file audio dal telefono (expo-document-picker), copia nella memoria dell'app (expo-file-system, cartella `suoni/`), impostazioni in `suoni.json`. I file restano solo sul telefono, mai nel repo né nel cloud. Sul web l'audio vale solo finché la pagina è aperta.
- Schermata `/suoni`: presentazione del prematch, canzone di ingresso per ogni giocatore (campo `canzoneIngresso` del giocatore), suoni personali per 180, Big Fish, checkout 70+ e punteggi 140+. Senza file personali suonano i jingle originali in `assets/suoni`.
- Prematch (`screens/Gioco/Prematch.tsx`): parte solo a partita nuova e solo se c'è almeno un audio scelto. Benvenuto → ogni giocatore (pezzo comune + voce del nome + canzone, mentre scorrono le sue statistiche) → testa a testa (solo 2 giocatori, `testaATesta` in stats) → «Inizia X» + «Game on». Pezzi comuni in `suoni.json`, voce del giocatore nel campo `voce` del profilo. SALTA e AVANTI sempre disponibili.
- Animazioni (`screens/Gioco/Festa.tsx`): 90+ festoni, 120+/140+ stelle, 160+ freccetta nel bersaglio, 180, chiusure 70/90/100/120+ (le freccette vere se inserite una per una), Big Fish con la canna da pesca. Prova: schermata `/anteprima-feste`.
- Chi tira per primo (`screens/Gioco/ChiInizia.tsx`): a partita nuova, prima del prematch. Tiro al bull (si tocca il più vicino), moneta (2 giocatori) o sorteggio (3+), oppure scelta. Usa `scegliChiInizia` del core: chi inizia poi ruota a ogni leg partendo da lui.
- Per Alessio: nella Home definitiva servono i link a `/suoni` (e `/anteprima-feste` finché serve); nella schermata Giocatori si può mostrare la canzone di ingresso.

## IPA per iPhone

Dal pannello Actions di GitHub scegliere **Dart Cave IPA → Run workflow** sul ramo da provare. Serve la variabile pubblica EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY del progetto indicato nel workflow. Il job è limitato ai repository pubblici e usa un Mac standard. Non inserire chiavi private né credenziali Apple.

Scaricare Dart-Cave-iOS dagli artefatti entro un giorno, estrarre Dart-Cave.ipa e trasferirlo in File su iPhone. Firmare e installare con SideStore. La build Release include il codice e le risorse per avviarsi senza Metro o Expo Go. Il gioco locale funziona anche senza rete. Per le sfide online serve Internet.

Per gli aggiornamenti mantenere la stessa identità di firma e lo stesso identificativo dell’app. Non disinstallare prima di aggiornare per evitare la perdita dei dati locali.
