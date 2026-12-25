# Piano di lavoro

Obiettivo della prima fase: **un'app che funziona in locale** (stesso telefono, più giocatori) con partite 501/301/170 double out e le prime statistiche.
Ci lavorano **Claude e l'amico in contemporanea**, su parti separate. La fase 2 è in collaudo.

Legenda: 🤖 Claude · 🧑‍💻 Amico · 🎯 Fra · ⛓️ dipende da

## Passo 0 — Fondamenta comuni (🤖, prima di tutto)

Servono a entrambi, quindi le fa Claude subito:

| # | Compito | ⛓️ | Dove |
|---|---|---|---|
| ✅ A1 | Progetto Expo + TypeScript, navigazione tra schermate, test automatici | — | `app/` |
| ✅ A2 | Formato dati in codice (giocatore, impostazioni, partita, leg, turno, freccetta) | — | `core/src/types.ts` |

Appena sono su `main`, si parte in due.

## Passo 1 — In parallelo

### 🤖 Claude: il "motore" e la partita

| # | Compito | ⛓️ | Dove |
|---|---|---|---|
| ✅ C1 | Motore X01 double out: punteggio, bust, set e leg, chi inizia | A2 | `core/` |
| ✅ C2 | Suggerimenti di chiusura (170 → 2) | A2 | `core/` |
| ✅ C3 | Schermata di gioco: tastierino, per turno o per freccetta, annulla, chiusura suggerita | C1, C2 | `app/src/screens/Gioco/` |
| ✅ C4 | Schermata fine partita (riepilogo) | C3 | `app/src/screens/FinePartita/` |
| ✅ C5 | Statistiche base: media 3 freccette, prime 9, % doppi, 180/140+/100+, chiusura più alta, per anno | A2 | `stats/` |

### 🧑‍💻 Amico: tutto quello che sta intorno alla partita

| # | Compito | ⛓️ | Dove |
|---|---|---|---|
| ✅ M1 | Tema grafico (stile provvisorio fino a F2): caratteri, card e bottoni riutilizzabili, seguendo [`STILE.md`](STILE.md) | A1 | `app/src/ui/` |
| ✅ M2 | Salvataggio sul telefono con SQLite: giocatori e partite (funzioni `salvaPartita`, `elencoPartite`, `salvaGiocatore`, ...) | A2 | `app/src/storage/` |
| ✅ M3 | Home e ripresa delle partite locali | M1, M2, C1, C3, C4 | `app/src/screens/Home/` |
| ✅ M4 | Schermata Giocatori: crea, rinomina, elimina, scegli il colore e il soprannome (campi `colore` e `soprannome` del giocatore: partita e prematch li usano già) | M1, M2 | `app/src/screens/Giocatori/` |
| ✅ M5 | Schermata Nuova partita: scegli giocatori, 501/301/170, set e leg, chi inizia | M1, M2 | `app/src/screens/NuovaPartita/` |
| ✅ M6 | Schermata Storico partite | M2 | `app/src/screens/Storico/` |
| ✅ M7 | Schermata Statistiche (grafica, usa le funzioni di `stats/`) | M1, C5 | `app/src/screens/Statistiche/` |

### 🎯 Fra

| # | Compito |
|---|---|
| ✅ F1 | Screenshot delle schermate di Target che ti piacciono (gioco, statistiche) |
| F2 | Confermare colori e stile proposti in [`STILE.md`](STILE.md) |
| F3 | Lista delle statistiche che vuoi vedere, in ordine di importanza |
| F4 | Installare **Expo Go** sui telefoni e provare ogni Pull Request |

## Come si incastrano le due parti

- **Nuova partita → Gioco**: la schermata di M5 crea la partita con `creaPartita(...)` (da `@dartcave/core`, id con `nuovoId()`), la salva con `salvaPartita(partita)` e poi apre `router.push({ pathname: '/gioco', params: { id: partita.id } })`. Senza `id` la schermata di gioco crea una partita di prova.
- **Gioco → Salvataggio**: la schermata di gioco chiama `salvaPartita(partita)` dopo **ogni turno** (così una partita interrotta si può riprendere) e a fine partita apre `/fine-partita?id=...`.
- **Statistiche**: M7 legge le partite con `elencoPartite()` e le passa alle funzioni di `stats/`.

Finché una parte non è pronta, si usa una versione finta (dati di esempio) per non bloccarsi.

## Fasi 2 e 3

- ✅ [Online con Supabase](../online/STATO.md) 🧑‍💻 Account, amici, partite 1 contro 1 e sincronizzazione. Conferma e-mail in app. Resta la prova su due telefoni.
- ✅ Testa a testa nella sala online 🧑‍💻 Interfaccia e filtri sulle funzioni già disponibili in stats/.
- ✅ Storico online 🧑‍💻 Riepiloghi senza limite di 30 partite, filtri per esito e caricamento su richiesta.
- ✅ Rivincita online 🧑‍💻 Invito dal riepilogo e dallo storico, con riuso delle stanze attive.
- ✅ [Pipeline IPA/APK e OTA](BUILD-E-OTA.md). Resta il collaudo con firma personale su dispositivi fisici.
- ✅ Animazioni in scala unica, audio del prematch, partita adattata all'altezza dello schermo 🤖

## Prossimi passi (25 dicembre 2026, approvati da Fra)

### Tappa 1: l'app sui telefoni

| 🤖 Claude e Fra | 🧑‍💻 Alessio |
|---|---|
| Prova dell'APK sui Samsung | ✅ Build IPA e APK, aggiornamenti OTA ([guida](BUILD-E-OTA.md)). Firma dell'APK con la chiave del gruppo e prova su iPhone |
| Controlli automatici a ogni PR (`.github/workflows/controlli.yml`) | Sfida online vera tra due telefoni |
| Correzioni dalla prova dell'app: Gioco, FinePartita, Suoni, Wrapped | Correzioni dalla prova dell'app: le altre schermate |

### Tappa 2: online come in locale

| 🤖 Claude e Fra | 🧑‍💻 Alessio |
|---|---|
| Schermata di gioco (tastierino, colori, animazioni, audio) anche nelle sfide online | Il server accetta anche le freccette una per una, non solo il totale |
| Chi tira per primo e prematch anche online | Il server decide chi inizia (oggi sempre chi invita) |
| Wrapped con le partite online | Classifica tra amici: mese, anno, sempre, settimane in testa (`classifica` e `settimaneInTesta` in `stats/`) |

Punto di contatto: il formato del turno online. Lo fissa Alessio in una PR a parte; intanto Claude parte con il totale.

### Tappa 3: rifinitura

| 🤖 Claude e Fra | 🧑‍💻 Alessio |
|---|---|
| Stile definitivo di partita e fine partita | Stesso stile nelle altre schermate, icona dell'app |
| Wrapped: confronti con i professionisti | Copia di sicurezza delle partite locali |

### Da decidere (🎯 e 🧑‍💻)

- In classifica contano solo le sfide online o anche le partite sullo stesso telefono? Proposta: prima quelle online, poi le locali confermate dall'avversario.
- Minimo di partite per entrare in classifica. Proposta: 5 nel periodo.

Quando un compito è finito: segnalo con ✅ in questa tabella e aggiorna lo `STATO.md` della cartella e il README.
