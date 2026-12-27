# Piano di lavoro

**Obiettivo finale: l'app completa di tutte le funzioni**, installata sui telefoni del gruppo.
Questa scaletta elenca tutto quello che manca, confrontando l'app su `main` (25 dicembre 2026) con le richieste di Fra e con le promesse scritte nei file del progetto.

🤖 Claude e Fra · 🧑‍💻 Alessio · 🔨 in corso · ✅ fatto

## In breve

| Tappa | Risultato | Compiti 🤖 | Compiti 🧑‍💻 |
|---|---|---|---|
| 1. App sui telefoni | Si installa e si aggiorna senza rifare la build | 2 | 4 |
| 2. Partita locale completa | Nessun errore noto, ogni partita si gestisce dall'app | 6 | 2 |
| 3. Online come in locale | Stessa schermata, stesse animazioni e audio | 5 | 4 |
| 4. Statistiche e classifica | Un solo profilo per locale e online, classifica tra amici | 3 | 5 |
| 5. Wrapped completo | Traguardi, punti forti e deboli, professionisti | 4 | 1 |
| 6. Stile e versione 1.0 | Grafica definitiva, icona, prova di tutto il gruppo | 3 | 4 |

Si lavora in parallelo: dentro ogni tappa le due colonne non toccano gli stessi file. Chi finisce passa alla tappa dopo, tranne dove c'è scritto «dopo».

Le schermate «In costruzione» viste nell'anteprima del 23 dicembre (Nuova partita, Giocatori, Storico, Statistiche) su `main` sono già sostituite da quelle vere. Quello che resta è qui sotto.

## Tappa 1: l'app sui telefoni

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 1.1 | 🤖 🔨 | APK di prova per i Samsung: installato e si apre, resta una partita intera con gli audio | si installa su S26 e S26 Ultra e una partita arriva alla fine con gli audio |
| 1.2 | 🧑‍💻 | Secret `EXPO_TOKEN` su GitHub ([guida](BUILD-E-OTA.md)) | un'unione su `main` arriva sul telefono senza una nuova build |
| 1.3 | ✅ | Firma dell'APK: **si tiene quella attuale**, non serve la chiave del gruppo. [Perché](BUILD-E-OTA.md#firma-dellapk-si-tiene-quella-attuale) | gli APK successivi si installano sopra senza perdere i dati |
| 1.4 | 🧑‍💻 | IPA firmata e provata su iPhone 15 | una partita arriva alla fine con gli audio |
| 1.5 | 🧑‍💻 | Sfida online vera tra due telefoni: provata da Fra, funziona. Resta la prova senza rete | partita finita, vista uguale da entrambi, anche dopo aver perso la rete |
| 1.6 | 🤖 ✅ | Numero di versione che cambia a ogni aggiornamento, visibile nell'app | tutti leggono lo stesso numero sull'ultima versione |

**Attenzione alla firma (1.3):** non firmare gli APK con una chiave nuova. Android rifiuterebbe l'aggiornamento, l'app andrebbe disinstallata e le partite sul telefono si perderebbero.

## Tappa 2: partita locale completa

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 2.1 | 🤖 ✅ | Errori in partita: doppio tocco su INVIA, 200 letto come 20, freccette al doppio non chieste o impossibili | ogni caso ha un test |
| 2.2 | 🤖 ✅ | Tastiera singolo / doppio / triplo come pagina principale, correzione di un tiro sbagliato, uscita dalla partita | si fa tutto senza il tasto indietro del telefono |
| 2.3 | 🤖 ✅ | Cancellare una partita in corso | sparisce da Home e Storico, dopo una conferma |
| 2.4 | 🤖 ✅ | Elenco dei turni del leg con correzione di un turno vecchio (1.6.1, partite sullo stesso telefono). Online si corregge solo l'ultimo tiro | si corregge un turno senza annullare quelli dopo |
| 2.5 | 🧑‍💻 | Storico: risultato in leg e set («3-1»), richiesto nella [issue 7](https://github.com/frazamp45-stack/Dart-cave/issues/7), e cancellazione di una partita finita, con `eliminaPartita` già pronta in `storage` | il risultato si legge nella lista |
| 2.6 | 🤖 ✅ | Home: la partita ripresa è l'ultima giocata, non l'ultima creata | con due partite aperte «Riprendi» apre quella giusta |
| 2.8 | 🤖 ✅ | Home con «Sfida locale» e «Sfida online», scelta tra sfidante e bot, 20 livelli di bot e il Gemello, statistiche contro i bot a parte. Tocca Home, Nuova partita, Statistiche e Storico: per Alessio niente da fare | ci si allena da soli e le statistiche vere non cambiano |
| 2.7 | 🧑‍💻 | Prova e adattamento delle schermate su iPad | niente tagliato o fuori posto |

## Tappa 3: online come in locale

Oggi il turno online si scrive in un campo di testo, solo come totale, e inizia sempre chi invita.

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 3.1 | 🤖 ✅ codice, 🧑‍💻 ripubblica la funzione | Il server accetta le freccette una per una, oltre al totale. **Prima PR della tappa: fissa il formato** | test su chiusura, sballo e turno non valido |
| 3.2 | 🤖 ✅ codice, 🧑‍💻 ripubblica la funzione | Il server registra chi inizia (bull, moneta o scelta) | i due telefoni vedono lo stesso risultato |
| 3.3 | 🤖 ✅ codice, 🧑‍💻 ripubblica la funzione | Correzione dell'ultimo turno online | si annulla il proprio turno finché l'altro non ha tirato |
| 3.4 | 🧑‍💻 | Eseguire lo script dei profili condivisi: nome, colore, maglia, sponsor e soprannome sull'account ([guida](../online/STATO.md#da-pubblicare-sul-server-per-la-160-e-la-162)). L'app della 1.6.2 è già pronta | l'avversario li vede, anche su un telefono nuovo |
| 3.5 | 🤖 ✅ | Schermata di gioco usata anche nelle sfide online: tastiera, colori, chiusure suggerite. Parte dal totale, poi usa la 3.1 | sostituisce il campo di testo |
| 3.6 | 🤖 ✅ | Animazioni e suoni online, anche per i tiri dell'avversario | un 180 si vede su tutti e due i telefoni |
| 3.7 | 🤖 ✅ | Chi tira per primo online (il prematch c'è già, ognuno sul suo telefono). Dopo la 3.2 e la 3.4 | parte insieme sui due telefoni e si può saltare |
| 3.8 | 🤖 ✅ | Fine partita uguale a quella locale, con la rivincita che c'è già | stesse statistiche in locale e online |
| 3.9 | 🤖 ✅ | Schermata online in due schede: amici online da una parte, profilo e inviti dall'altra | si sfida un amico senza passare dalle impostazioni |

**Alessio:** 3.1, 3.5, 3.6, 3.8 e 3.9 sono nella versione 1.1.0. Sul server resta da ripubblicare la funzione `partita` ([guida](../online/STATO.md)), insieme a due script SQL, 1.6.0 e profili (3.4): [cosa fare, in un passaggio solo](../online/STATO.md#da-pubblicare-sul-server-per-la-160-e-la-162).

Queste modifiche escono insieme alle correzioni della PR 30 in un aggiornamento solo. Fino ad allora non si uniscono altre modifiche all'app su `main`, perché ogni unione viene pubblicata da sola quando c'è `EXPO_TOKEN`.

## Tappa 4: statistiche e classifica

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 4.1 | 🤖 ✅ | Collegare il giocatore locale all'account online (1.6.2, scheda Profilo) | un solo profilo per persona |
| 4.2 | 🤖 | Calcoli che uniscono partite locali e online senza contarle due volte. Dopo la 4.1 | test con partite miste |
| 4.3 | 🤖 ✅ | Percentuale per ogni doppio, doppio del cuore e doppio maledetto | `statisticheSimpatiche` in `stats/`, con test |
| 4.4 | 🤖 ✅ | Statistiche dei tornei e statistiche simpatiche (F3): [elenco](#statistiche-da-mostrare) | `statisticheTorneo` e `statisticheSimpatiche` in `stats/`, con test |
| 4.5 | 🤖 ✅ | Schermata Statistiche con partite locali, online o tutte, e i dati nuovi dell'[elenco](#statistiche-da-mostrare) | i filtri valgono per tutti i numeri |
| 4.6 | 🤖 ✅ | Classifica tra amici per categoria: mese, anno, sempre ([issue 6](https://github.com/frazamp45-stack/Dart-cave/issues/6)) | tutti gli amici vedono gli stessi numeri |
| 4.7 | 🤖 ✅ | Settimane in testa, con il calcolo `settimaneInTesta` già pronto in `stats/` | compare per ogni categoria |
| 4.8 | 🤖 ✅ | Copia di sicurezza delle partite locali e recupero su un telefono nuovo (1.6.1). Su Android una alla settimana in una cartella, su iPhone a mano. Per Alessio niente da fare | si disinstalla, si reinstalla e lo storico torna |

### Statistiche da mostrare

Punto di partenza scelto da Fra: quelle dei tornei ufficiali, come Mondiale e Premier League, più qualcuna simpatica.

**Già nella schermata Statistiche:** media a 3 freccette, prime 9, % di chiusura, 100+, 140+, 180, chiusura più alta, chiusure da 100 in su, leg vinti, leg più corto, vittorie e sconfitte.

| Da tornei, da aggiungere | Campo in `statisticheTorneo` |
|---|---|
| Leg vinti iniziando e break | `legIniziatiVinti` / `legIniziati`, `break` / `legIniziatiDaAltri` |
| Differenza leg | `differenzaLeg` |
| Cappotti: partite vinte senza perdere un leg | `cappotti` |
| Vittorie di fila, record e attuale | `serieVittorieMigliore`, `serieVittorieAttuale` |
| Media più alta in una partita | `mediaMigliorePartita` |
| Più 180 in una partita | `piu180InPartita` |
| Leg da 9 freccette | `legDa9Freccette` |

| Simpatiche, da aggiungere | Campo in `statisticheSimpatiche` | Solo freccetta per freccetta |
|---|---|---|
| Record di errori al doppio prima di chiudere | `piuErroriPrimaDiChiudere` | no |
| Leg buttati: persi dopo aver tirato per chiudere | `legButtati` | no |
| Rimonta più grande | `rimontaMigliore` | no |
| Volte rimasto a 2 | `volteRimastoA2` | no |
| Sballi | `sballi` | no |
| Numero di 26 | `ventisei` | no |
| Doppio del cuore e doppio maledetto (almeno 10 tiri) | `doppioDelCuore`, `doppioMaledetto`, `perDoppio` | sì |
| Freccette fuori dal bersaglio | `fuoriBersaglio` | sì |

Approvate da Fra il 27 dicembre, in `curiosita`: fantasma del 180, vicino di casa, ascensore, turno della vergogna, bestia nera, ladro di leg, sangue freddo, cecchino, diesel o centometrista, strada fatta. Sono tutte nella scheda Extra. Fantasma del 180 e vicino di casa contano solo i turni segnati freccetta per freccetta.

Con i totali, errori al doppio e leg buttati dipendono dalla risposta a «Quante freccette al doppio?».

## Tappa 5: Wrapped completo

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 5.1 | 🤖 | Wrapped con le partite online. Dopo la 4.2 | i numeri coincidono con Statistiche |
| 5.2 | 🤖 | Traguardi dell'anno, punti forti e deboli, doppio «maledetto» | ognuno ha la sua pagina |
| 5.3 | 🤖 | Paragoni con i professionisti, con la fonte dei dati | numeri veri e verificati |
| 5.4 | 🤖 | Correzione delle frasi sbagliate e revisione delle pagine con Fra | Fra approva l'esempio |
| 5.5 | 🧑‍💻 | Condivisione del riepilogo come immagine | si manda in chat dal telefono |

La 5.5 è una proposta: nessuno l'ha ancora chiesta. Se serve un modulo nativo nuovo, va in una build nuova e non in un aggiornamento OTA.

## Tappa 6: stile e versione 1.0

| # | Chi | Compito | Fatto quando |
|---|---|---|---|
| 6.1 | 🤖 | ✅ Stile definitivo deciso con Fra (F2), scritto in [`STILE.md`](STILE.md) | Fra approva una schermata di esempio |
| 6.2 | 🤖 | Stile applicato a Partita, Fine partita, Suoni, Wrapped. Fatto nella 1.2.0, manca l'ok di Fra sull'anteprima | tutte uguali tra loro |
| 6.3 | 🤖 | Stile applicato a Home, Giocatori, Nuova partita, Storico, Statistiche, Online. Fatto insieme alla 6.2: niente da fare per Alessio | tutte uguali tra loro |
| 6.4 | 🤖 | Icona «La caverna», scelta da Fra, e schermata di avvio. Fatte nella 1.6.4: arrivano con l'APK nuovo; su iPhone con il prossimo IPA | icona Dart Cave su Android e iPhone |
| 6.5 | 🧑‍💻 | Pulizia: via «Animazioni» dalla Home se Fra non la vuole (`ui/Segnaposto.tsx` è già tolto) | nessuna pagina di prova nell'app |
| 6.6 | 🤖 | Prova completa di ogni funzione da giocatore, in locale e online | nessun errore aperto |
| 6.7 | 🧑‍💻 | Versione 1.0 sul canale `stable` | installata da tutto il gruppo |

L'icona richiede una build nuova. L'APK esce con la firma di sempre, quindi si installa sopra.

## Da decidere

| Chi | Domanda | Proposta | Serve per |
|---|---|---|---|
| 🎯 🧑‍💻 | In classifica contano anche le partite sullo stesso telefono? | Prima le online, poi le locali confermate dall'avversario | 4.6 |
| 🎯 🧑‍💻 | Quante partite servono per entrare in classifica? | 5 nel periodo | 4.6 |
| 🎯 | Colori e stile di adesso vanno bene come base (F2)? | Sì, si rifinisce da qui | 6.1 |
| 🎯 🧑‍💻 | Online anche in più di due? | Dopo la 1.0 | — |
| 🎯 🧑‍💻 | Notifica sul telefono quando arriva una sfida? | Dopo la 1.0 | — |
| 🎯 🧑‍💻 | Autoscore con la fotocamera: telefono, tre fotocamere o niente? [Studio](AUTOSCORE.md) | Dopo la 1.0, prima una prova con il telefono | — |

## Come non pestarsi i piedi

- 🤖 `Gioco`, `FinePartita`, `Suoni`, `Wrapped`, `core/`, `stats/`.
- 🧑‍💻 `Online`, `Home`, `Giocatori`, `NuovaPartita`, `Storico`, `Statistiche`, `ui`, `storage`, `supabase/`, build e OTA.
- Ogni PR resta piccola e parte da `main` aggiornato. Si unisce quando i controlli automatici sono verdi.
- Se cambia il motore in `core/`, Alessio rigenera e ripubblica la funzione del server ([guida](../online/STATO.md)).
- Compito finito: ✅ in questa tabella, `STATO.md` della cartella e README aggiornati.

## Già fatto

- **Partita**: motore 501/301/170 double out con set e leg, chiusure suggerite, inserimento a totale o per freccetta, annulla, chi tira per primo, riepilogo.
- **Animazioni e audio**: scala unica fino a 180 e Big Fish, prematch con le voci, canzoni di ingresso, caricamento in blocco.
- **Schermate**: Home, Giocatori, Nuova partita, Storico, Statistiche con grafico e classifica locale, prima versione del Wrapped.
- **Online**: account, amici, sfide 1 contro 1, storico, testa a testa, rivincita.
- **Strumenti**: build IPA e APK, aggiornamenti OTA (manca il token), controlli automatici a ogni PR.

## Come si collegano le schermate

- **Nuova partita → Gioco**: crea con `creaPartita(...)` (`@dartcave/core`, id con `nuovoId()`), salva con `salvaPartita(partita)`, poi apre `/gioco` con `id`.
- **Gioco → Salvataggio**: `salvaPartita(partita)` dopo ogni turno; a fine partita apre `/fine-partita?id=...`.
- **Statistiche**: legge con `elencoPartite()` e passa le partite alle funzioni di `stats/`.
