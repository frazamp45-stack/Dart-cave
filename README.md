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
Idea in studio, punti segnati da una fotocamera: [`docs/AUTOSCORE.md`](docs/AUTOSCORE.md).

## Stato generale

_Ultimo aggiornamento: 1 gennaio 2027_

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
- **M1** Componenti grafici riutilizzabili con il tema scelto da Fra (`docs/STILE.md`)
- **M2** Salvataggio locale di giocatori e partite con SQLite (`app/src/storage/`)
- **M3** Home con ripresa delle partite locali, ultimo riepilogo e navigazione
- **M4** Profili locali
- **M5** Configurazione delle partite locali
- **M6** Storico con filtri e riepiloghi
- **M7** Statistiche e classifica locale
- **Bot** Partite di allenamento in locale: 20 livelli, il Gemello e i bot speciali, con statistiche a parte
- **Fase 2** [Multiplayer privato](online/STATO.md) con account, amici, partite e statistiche online su Supabase Free.
- **Testa a testa online** Confronto tra amici per 501, 301 e 170, con gli ultimi cinque risultati.
- **Storico online** Tutte le sfide giocate, con filtri per risultato e riepiloghi.
- **Rivincita online** Nuovo invito con lo stesso formato dal riepilogo o dallo storico.
- **iPhone** [Build IPA/APK e aggiornamenti OTA](docs/BUILD-E-OTA.md).

- **1.6.1** Correzione di un turno vecchio del leg e [copia di sicurezza](app/STATO.md#copia-di-sicurezza-claude) delle partite
- **1.6.2** [Scheda Profilo](app/STATO.md#profilo-e-maglie-claude): un profilo solo per tutto, con la maglia che si vede in partita
- **1.6.15** [Allenamento](app/STATO.md#allenamento-claude): minigiochi e routine con record e trofei

### 🔨 In corso
- 🤖 Prova della 1.6.1, della 1.6.2 e della 1.6.3 sui telefoni

### 📋 Da fare
Scaletta completa, con chi fa cosa: [`docs/PIANO-DI-LAVORO.md`](docs/PIANO-DI-LAVORO.md).

1. App sui telefoni, con aggiornamenti senza rifare la build
2. Partita locale completa e senza errori noti
3. Online con la stessa schermata di gioco, animazioni e audio
4. Statistiche locali e online unite, classifica tra amici
5. Wrapped completo, con i paragoni con i professionisti
6. Stile definitivo, icona e versione 1.0
