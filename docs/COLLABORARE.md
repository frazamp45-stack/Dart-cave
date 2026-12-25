# Come collaboriamo

Al progetto lavorano:
- **Fra**: idee, decisioni e test sui telefoni
- **Claude** (Claude Code): motore di gioco, schermata di gioco, statistiche
- **Amico di Fra** (con ChatGPT): schermate intorno alla partita e salvataggio

Chi fa cosa: [`PIANO-DI-LAVORO.md`](PIANO-DI-LAVORO.md). Colori e stile: [`STILE.md`](STILE.md).

## Far partire l'app

Serve [Node.js](https://nodejs.org) 22 o più recente.

```bash
npm install        # la prima volta, dalla cartella principale
npm start          # avvia l'app: compare un QR code
npm test           # test automatici di core/ e stats/
npm run typecheck  # controllo errori TypeScript
```

Sul telefono installa **Expo Go** (App Store / Play Store) e inquadra il QR code. Telefono e computer devono essere sulla stessa rete Wi-Fi.

## Come è organizzato il codice

```
app/            l'app Expo (React Native)
  src/app/      le "rotte": un file = una schermata, solo una riga che importa da src/screens
  src/screens/  le schermate vere, una cartella ciascuna
  src/ui/       tema e componenti grafici riutilizzabili
  src/storage/  salvataggio sul telefono
core/           regole del gioco, senza grafica (pacchetto @dartcave/core)
stats/          calcolo statistiche (pacchetto @dartcave/stats)
```

Si importa così: `import { valoreFreccetta, type Partita } from '@dartcave/core';`

## Regole d'oro

1. **Ognuno lavora nelle sue cartelle** (vedi il piano). Se serve toccare quella di un altro, lo si chiede prima.
2. **Mai lavorare direttamente su `main`.** Si crea un branch (es. `amico/giocatori`), si apre una Pull Request, Fra la prova e la approva.
3. **Il formato dei dati è un contratto** ([`FORMATO-DATI.md`](FORMATO-DATI.md) e `core/src/types.ts`). Chi vuole cambiarlo apre una Pull Request solo per quello.
4. **Le funzioni di `app/src/storage/` non cambiano nome né parametri**: le usano anche le schermate di Claude. Si può cambiare come salvano, non come si chiamano.
5. Per aggiungere librerie usa `npx expo install nome-libreria` dentro `app/`, non `npm install`, così la versione è compatibile.
6. **Aggiorna sempre lo `STATO.md`** della cartella e la sezione "Stato generale" del README quando finisci qualcosa.

7. **Ogni PR che cambia l'app alza la versione**: `version` in `app/app.json`, in un posto solo. L'ultimo numero per le correzioni (1.1.1), quello in mezzo per le novità (1.2.0). I controlli automatici bloccano la PR se manca. Non cambia l'impronta delle build, quindi basta l'aggiornamento OTA.

## Consigli per chi usa ChatGPT

- All'inizio di ogni chat incolla: questo file, `PIANO-DI-LAVORO.md`, `core/src/types.ts`, `app/src/storage/index.ts` e `app/AGENTS.md`.
- Digli che il progetto usa **Expo SDK 58, Expo Router, TypeScript**: Expo cambia spesso, quindi chiedigli di seguire la documentazione di quella versione (docs.expo.dev).
- Il codice di `core/` e `stats/` va **usato**, non copiato o riscritto: si importa.
- Prima di aprire la Pull Request lancia `npm run typecheck`.
