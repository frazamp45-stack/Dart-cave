# Piano di lavoro

Obiettivo della prima fase: **un'app che funziona in locale** (stesso telefono, più giocatori) con partite 501/301/170 double out e le prime statistiche. L'online parte in parallelo, così quando l'app è pronta lo si collega subito.

Legenda: 🤖 Claude · 🧑‍💻 Amico (online) · 🎯 Fra · ⛓️ dipende da

## Fase 1 — L'app in locale

| # | Compito | Chi | ⛓️ | Cartella |
|---|---|---|---|---|
| A1 | Progetto Expo + TypeScript, navigazione, test automatici | 🤖 | — | `app/` |
| A2 | Formato dati definitivo (giocatore, partita, leg, turno, freccetta) | 🤖 | — | `docs/`, `core/` |
| A3 | Motore X01 double out: punteggio, bust, set e leg, chi inizia | 🤖 | A2 | `core/` |
| A4 | Tabella dei suggerimenti di chiusura (170 → 2) | 🤖 | A2 | `core/` |
| A5 | Schermate: Home, Giocatori, Nuova partita (501/301/170, set e leg) | 🤖 | A1 | `app/` |
| A6 | Schermata di gioco: tastierino, inserimento per turno o per freccetta, annulla, suggerimento chiusura | 🤖 | A3, A4, A5 | `app/` |
| A7 | Fine partita + storico partite, salvataggio sul telefono | 🤖 | A6 | `app/` |
| A8 | Statistiche base: media 3 freccette, prime 9, % doppi, 180/140+/100+, chiusura più alta, per anno | 🤖 | A7 | `stats/` |

## In parallelo — Preparazione online

| # | Compito | Chi | ⛓️ | Cartella |
|---|---|---|---|---|
| O1 | Creare il progetto Supabase, studiare login e "Realtime" | 🧑‍💻 | — | `online/` |
| O2 | Tabelle del database che rispecchiano il formato dati | 🧑‍💻 | A2 | `online/` |
| O3 | Login e registrazione (codice, senza grafica finale) | 🧑‍💻 | O1 | `online/` |
| O4 | Lista amici e inviti | 🧑‍💻 | O3 | `online/` |
| O5 | Partita online in tempo reale: inviare e ricevere i turni | 🧑‍💻 | A3, O2 | `online/` |
| O6 | Collegare le schermate online dentro l'app (insieme a Claude) | 🧑‍💻 🤖 | A6, O5 | `app/`, `online/` |

## In parallelo — Fra

| # | Compito | Chi | ⛓️ |
|---|---|---|---|
| F1 | Screenshot delle schermate di Target che ti piacciono di più (gioco, statistiche) | 🎯 | — |
| F2 | Nome, colori e stile dell'app (anche solo esempi) | 🎯 | — |
| F3 | Lista delle statistiche che vuoi vedere, in ordine di importanza | 🎯 | — |
| F4 | Installare **Expo Go** sui telefoni e provare ogni versione | 🎯 | A1 |

## Fase 2 e 3 (dopo)

- Statistiche avanzate e confronto contro ogni amico (`stats/`) 🤖
- Wrapped di fine anno (`wrapped/`) 🤖, con la lista delle card scelta da 🎯
- Pubblicazione su App Store e Play Store

## Ordine consigliato

1. **Subito**: 🤖 A1 + A2 · 🧑‍💻 O1 · 🎯 F1, F2, F3
2. Appena A2 è pronto: 🤖 A3, A4, A5 · 🧑‍💻 O2, O3
3. Poi: 🤖 A6, A7 · 🧑‍💻 O4, O5 · 🎯 F4 (test)
4. Infine: 🤖 A8 · 🧑‍💻 🤖 O6

**A2 (formato dati) è il punto d'incontro**: appena è pronto lo segnalo, e da lì la parte online e l'app parlano la stessa lingua.

Quando un compito è finito: segnalo con ✅ in questa tabella e aggiorna lo `STATO.md` della cartella e il README.
