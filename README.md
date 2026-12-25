# 🎯 Dart Cave

App segnapunti per freccette, **solo double out**, ispirata a Target Dart Counter.
Gira su Android, iPhone e iPad (React Native + Expo SDK 58, TypeScript).

**Per farla partire:** vedi [`docs/COLLABORARE.md`](docs/COLLABORARE.md#far-partire-lapp).

- Partite **501 / 301 / 170**, al meglio di set e leg personalizzabili
- Multiplayer **in locale** (stesso telefono) e **online** con gli amici
- Statistiche **globali** e **per anno**
- **Wrapped** di fine anno: traguardi, punti forti e deboli, paragoni con i professionisti

## Struttura del progetto

Ogni cartella è una parte separata con un responsabile e un file `STATO.md` che spiega cosa fa, cosa è fatto e cosa manca.

| Cartella | Cosa contiene | Responsabile |
|---|---|---|
| [`core/`](core/STATO.md) | Motore di gioco: regole X01 double out, bust, set e leg, suggerimenti di chiusura | Claude |
| [`app/`](app/STATO.md) | L'app Expo: schermate, inserimento punteggi, salvataggio | Claude + Amico |
| [`stats/`](stats/STATO.md) | Calcolo delle statistiche (globali e per anno) | Claude |
| [`online/`](online/STATO.md) | Account, amici, partite a distanza (Supabase), fase 2 | Amico di Fra |
| [`wrapped/`](wrapped/STATO.md) | Riepilogo di fine anno | Claude |
| [`docs/`](docs/) | Guida alla collaborazione e formato dei dati condiviso | Tutti |

Prima di lavorare leggi [`docs/COLLABORARE.md`](docs/COLLABORARE.md).
Chi fa cosa e in che ordine: [`docs/PIANO-DI-LAVORO.md`](docs/PIANO-DI-LAVORO.md).

## Stato generale

_Ultimo aggiornamento: 23 dicembre 2026_

### ✅ Fatto
- Repository creato con la struttura delle cartelle
- File `STATO.md` per ogni parte
- Guida alla collaborazione
- Piano di lavoro con i compiti divisi tra Claude, l'amico e Fra
- **A1** Progetto Expo con navigazione tra le schermate
- **A2** Formato dati condiviso (`core/src/types.ts`)
- **C1** Motore di gioco 501/301/170 double out con set e leg
- **C2** Suggerimenti di chiusura
- **C3** Schermata di gioco (totale o freccetta per freccetta)
- **C4** Riepilogo di fine partita
- **C5** Statistiche globali, per anno e contro ogni avversario (calcolo)
- **M1** Componenti grafici riutilizzabili con il tema provvisorio La Caverna (F2 da confermare)
- **M2** Salvataggio locale di giocatori e partite con SQLite (`app/src/storage/`)
- **M3** Home con ripresa delle partite locali, ultimo riepilogo e navigazione
- **M4** Profili locali
- **M5** Configurazione delle partite locali
- **M6** Storico con filtri e riepiloghi
- **M7** Statistiche e classifica locale
- **Fase 2** [Multiplayer privato](online/STATO.md) con account, amici, partite e statistiche online su Supabase Free.
- **Testa a testa online** Confronto tra amici per 501, 301 e 170, con gli ultimi cinque risultati.
- **Storico online** Tutte le sfide giocate, con filtri per risultato e riepiloghi.
- **Rivincita online** Nuovo invito con lo stesso formato dal riepilogo o dallo storico.
- **iPhone** [Generazione IPA per prove su dispositivo](app/STATO.md#ipa-per-iphone) tramite GitHub Actions.

### 🔨 In corso
- (niente per ora)

### 📋 Da fare
Dettaglio dei compiti in [`docs/PIANO-DI-LAVORO.md`](docs/PIANO-DI-LAVORO.md).

- 🤖 Claude: andamento nel tempo per i grafici, poi Wrapped
- 🧑‍💻 Amico: prova della conferma e-mail e partita online su due dispositivi
- 🎯 Fra: screenshot di Target (F1), stile (F2), lista statistiche (F3), test con Expo Go (F4)
- Dopo: Wrapped
