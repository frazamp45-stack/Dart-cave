# Come collaboriamo

Al progetto lavorano tre "persone":
- **Fra**: idee, decisioni e test sui telefoni
- **Claude** (Claude Code): `core/`, `app/`, `stats/`, `wrapped/`
- **Amico di Fra** (con ChatGPT): `online/`

## Regole d'oro

1. **Ognuno lavora nella sua cartella.** Se serve toccare la cartella di un altro, lo si chiede prima (con una issue o un messaggio).
2. **Mai lavorare direttamente su `main`.** Si crea un branch (es. `online/login`), si apre una Pull Request, Fra la prova e la approva.
3. **Il formato dei dati è un contratto.** È scritto in [`FORMATO-DATI.md`](FORMATO-DATI.md). Chi vuole cambiarlo apre una Pull Request solo per quel file, così tutti se ne accorgono.
4. **Aggiorna sempre il tuo `STATO.md`** quando finisci qualcosa, e la sezione "Stato generale" del README principale.

## Consigli per chi usa ChatGPT

- All'inizio di ogni chat incolla: questo file, `FORMATO-DATI.md` e `online/STATO.md`. Così ChatGPT conosce le regole e i dati.
- Chiedi codice **TypeScript**, compatibile con **Expo / React Native**.
- Il codice di `core/` e `stats/` va **usato**, non copiato o riscritto: si importa.
