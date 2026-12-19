# 🎯 Dart Cave

App segnapunti per freccette, **solo double out**, ispirata a Target Dart Counter.
Gira su Android, iPhone e iPad (React Native + Expo, TypeScript).

- Partite **501 / 301 / 170**, al meglio di set e leg personalizzabili
- Multiplayer **in locale** (stesso telefono) e **online** con gli amici
- Statistiche **globali** e **per anno**
- **Wrapped** di fine anno: traguardi, punti forti e deboli, paragoni con i professionisti

## Struttura del progetto

Ogni cartella è una parte separata con un responsabile e un file `STATO.md` che spiega cosa fa, cosa è fatto e cosa manca.

| Cartella | Cosa contiene | Responsabile |
|---|---|---|
| [`core/`](core/STATO.md) | Motore di gioco: regole X01 double out, bust, set e leg, suggerimenti di chiusura | Claude |
| [`app/`](app/STATO.md) | L'app Expo: schermate, inserimento punteggi, navigazione | Claude |
| [`stats/`](stats/STATO.md) | Calcolo delle statistiche (globali e per anno) | Claude |
| [`online/`](online/STATO.md) | Account, amici, partite a distanza in tempo reale (Supabase) | Amico di Fra |
| [`wrapped/`](wrapped/STATO.md) | Riepilogo di fine anno | Claude |
| [`docs/`](docs/) | Guida alla collaborazione e formato dei dati condiviso | Tutti |

Prima di lavorare leggi [`docs/COLLABORARE.md`](docs/COLLABORARE.md).
Chi fa cosa e in che ordine: [`docs/PIANO-DI-LAVORO.md`](docs/PIANO-DI-LAVORO.md).

## Stato generale

_Ultimo aggiornamento: 19 dicembre 2026_

### ✅ Fatto
- Repository creato con la struttura delle cartelle
- File `STATO.md` per ogni parte
- Guida alla collaborazione
- Piano di lavoro con i compiti divisi tra Claude, l'amico e Fra

### 🔨 In corso
- (niente per ora)

### 📋 Da fare
Dettaglio dei compiti in [`docs/PIANO-DI-LAVORO.md`](docs/PIANO-DI-LAVORO.md).

1. **Fondamenta e motore di gioco** (`core/`): regole 501/301/170 double out, set e leg, registro di ogni freccetta, test automatici
2. **Partita in locale e statistiche** (`app/`, `stats/`): schermate di gioco multiplayer, suggerimenti di chiusura, statistiche globali e per anno
3. **Online** (`online/`): account, amici, partite a distanza su Supabase
4. **Wrapped di fine anno** (`wrapped/`): riepilogo annuale con traguardi e paragoni con i pro
