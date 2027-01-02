# app/ — L'app (schermate)

**Responsabili:** Claude (Gioco, Fine partita) · Amico (tutto il resto)

## Cosa fa
L'app Expo (SDK 58, Expo Router, TypeScript) che si installa su Android, iPhone e iPad.

| Schermata | Rotta | Cartella | Compito | Chi |
|---|---|---|---|---|
| Home | `/` | `src/screens/Home` | M3 | Amico |
| Copia di sicurezza | `/copie` | `src/screens/Copie` | 4.8 | Claude |
| Profilo | `/profilo` | `src/screens/Profilo` | M4, 4.1 | Claude |
| Trofei, uno solo | `/trofei`, `/trofeo` | `src/screens/Trofei` | – | Claude |
| Profilo di un altro | `/giocatore` | `src/screens/Profilo/Giocatore.tsx` | – | Claude |
| Sfida locale | `/sfida-locale` | `src/screens/SfidaLocale` | 2.8 | Claude |
| Contro uno sfidante | `/nuova-partita` | `src/screens/NuovaPartita` | M5 | Amico |
| Contro un bot | `/sfida-bot` | `src/screens/SfidaBot` | 2.8 | Claude |
| Partita | `/gioco` | `src/screens/Gioco` | C3 | Claude |
| Fine partita | `/fine-partita` | `src/screens/FinePartita` | C4 | Claude |
| Allenamento | `/allenamento`, `/allenamento-prepara`, `-gioco`, `-fine` | `src/screens/Allenamento` | – | Claude |
| Storico | `/storico` | `src/screens/Storico` | M6 | Amico |
| Partita già giocata | `/partita` | `src/screens/Storico/Partita.tsx` | M6 | Claude |
| Statistiche | `/statistiche` | `src/screens/Statistiche` | M7 | Amico |
| Classifica | `/classifica` | `src/screens/Statistiche/ClassificaGruppo.tsx` | 4.6 | Claude |
| Numeri di un giocatore | `/statistiche-giocatore` | `src/screens/Statistiche/Giocatore.tsx` | 4.5 | Claude |
| Sfida online | `/online` | `src/screens/Online` | Fase 2 | Amico |
| Partita online | `/online-partita` | `src/screens/OnlinePartita` | 3.5–3.8 | Claude |

Altre cartelle: `src/ui/` tema e componenti (M1, Amico), `src/storage/` salvataggio (M2, Amico).

## ✅ Fatto
- Progetto Expo creato, navigazione tra tutte le schermate
- **M1** Tema La Caverna e componenti riutilizzabili.
- **M3** Home con accesso alle partite in corso, ultimo riepilogo e barra di navigazione inferiore.
- M2: giocatori e partite persistenti con `expo-sqlite` in `dart-cave.db`. Le sei funzioni pubbliche restano invariate.

- **C3** Schermata di gioco: schede giocatori con punti rimasti, media e chiusura suggerita; inserimento per **totale** o **freccetta per freccetta**; annulla; domanda "freccette al doppio" vicino alla chiusura
- **C4** Fine partita: vincitore, tabella con leg/set, media, % chiusura, chiusura e turno migliore, 180; bottoni Rivincita e Home

- **Nuova grafica partita**: schede giocatore colorate (piena per chi tira), numeri grandi condensati, "TOCCA A …!", chiusura suggerita, barra di inserimento con INVIA, tastierino Singolo/Doppio/Triplo/Bull/25/Mancato, punteggi rapidi
- **Feste** sui punteggi (`screens/Gioco/Festa.tsx`): 90+, 120+, 140+, 160+, checkout 100+, Big Fish (170 = T20 T20 BULL con freccette animate), 180 (tre freccette sul T20). Non bloccano i tocchi
- Jingle originali (`assets/suoni/`) e vibrazione
- **M4** Creazione, modifica e cancellazione con conferma, colore e soprannome. Le modifiche conservano ID e audio. Lo storico mantiene i nomi originali.
- **M5** Selezione dei profili in ordine, 501/301/170, leg e set nei due formati. La scelta iniziale avviene in Gioco dopo il salvataggio.
- **M6** Storico unico di partite online, locali e contro i bot (`Storico/elenco.ts`), per giorno, con filtri per provenienza e avversario. Le partite in corso stanno in alto. Le sfide online abbandonate non ci sono: il server dà solo quelle concluse.
- **M7, 4.5, 4.6, 4.7** Statistiche si apre sui numeri di chi usa l'app, con le schede Online, Locale e Bot (`Numeri`): quattro schede di dati, Riepilogo, Sfide, Tiro, Extra. Si può scegliere un altro giocatore. La Classifica è a parte e solo online: sette voci, settimane in testa, si entra con 5 partite nel periodo (`MINIMO_PARTITE`); toccando un nome si aprono i suoi numeri. Il periodo scelto resta memorizzato (`usePeriodo`).

- **Fase 2** Sala privata, duello, riepiloghi e statistiche online. [Configurazione e collaudo](../online/STATO.md).
- **Statistiche online** Le sfide di tutto il gruppo, lette da `online/gruppo.ts`. I numeri si aprono da Home → Statistiche → Online; la classifica da Home → Classifica e dalla scheda Classifica di Online.
- **Storico online** È lo Storico dell'app, aperto sul filtro Online.
- **Rivincita online** Dopo una vittoria o una sconfitta si può invitare lo stesso amico, gestire un invito già presente o entrare nella sfida attiva.

- **Correzioni dopo la prova del 25 dicembre**: si parte da Singolo/Doppio/Triplo/Bull/25; ANNULLA toglie una freccetta alla volta, anche dal turno appena finito e dalla chiusura finale (tasto in Fine partita); tasto ESCI in partita; cancellazione delle partite in corso da partita, Home e Storico (`eliminaPartita`); niente zeri all'avversario col doppio tocco; freccette al doppio chieste solo quando servono e con le sole risposte possibili; avviso per bust e leg vinto
- **Resa**: dal menu ESCI la partita finisce subito con il vincitore scelto e solo i tiri veri (`terminaPerResa` in core); da Fine partita si può riaprire
- **Azzera statistiche**: in fondo a Statistiche → Locale, cancella tutte le partite del telefono scrivendo AZZERA (`eliminaTutteLePartite`). Giocatori e audio restano. Le sfide online stanno su Supabase e non vengono toccate
- `src/storage/ripresa.ts`: ultima partita aperta e freccette del turno a metà, fuori dal formato dati (`expo-sqlite/kv-store`)

- **1.1.0** Sfida online con il tavolo della partita locale (`Gioco/Tavolo.tsx`, condiviso), prematch e fine partita uguali; Online in due schede; numero di versione in Home, Aggiornamenti e accanto a ogni amico (`src/versione.ts`); avviso in Home quando l'aggiornamento è pronto

- **1.2.0** Stesso stile su tutte le schermate: forma Morbida, palette Brace, caratteri dentro l'app, tasti dei numeri in rilievo, animazioni con gli stessi colori, suono della freccetta sui tasti. Regole in [`docs/STILE.md`](../docs/STILE.md)

- **1.3.0** Nelle schede Med, Ult e Chk% grandi; toccandole si apre `DettaglioPartita`. Online, mentre tira l'altro: turni del leg con i puntini per chi deve tirare (`StoricoTurni`), cosa gli serve per chiudere, due vibrazioni quando torna il proprio turno e schermo sempre acceso
- **1.5.0** Online, dalla prima freccetta segnata dall'avversario compare il bersaglio con i suoi tiri in diretta: la stessa schermata del bot (`TiriBot`), con le freccette nella zona colpita (`puntiDi`).
- **1.6.0** Animazione di fine partita con i complimenti al vincitore (`Gioco/Vittoria.tsx`), in locale e online. Online: scelta di chi inizia, intro sempre, correzione dell'ultimo tiro, tiri fuori disegnati accanto al doppio di chiusura, inviti in Home (`Home/SfideOnline.tsx`).

- **1.6.1** Turni del leg con correzione di uno vecchio (`Gioco/TurniDelLeg.tsx`, `correggiTurno` in core): quelli dopo tengono i loro punti, cambia solo il rimanente. Copia di sicurezza (vedi sotto). Nel Wrapped chi non ha un colore nel profilo ne ha uno solo suo.
- **1.6.2** Scheda Profilo e maglie (vedi sotto).
- **1.6.3** I disegni delle maglie riempiono le schede anche sui telefoni (`FondoMaglia`) e il filo di luce dei tasti segue gli angoli. Sui telefoni la larghezza al 100% di un elemento assoluto non conta i margini interni del riquadro, nel browser sì: lì il difetto non si vede.
- **1.6.5** Diciotto figure nuove per le maglie (`ui/disegni.ts`), sempre intere nelle schede.
- **1.6.6** Le maglie in tutto il prepartita, in locale e online: moneta con una faccia per giocatore (disegno e colori veri), righe di chi inizia, schermata «Inizia» e presentazione, con soprannome e sponsor. Se gli sponsor non ci stanno sotto le statistiche passano su una riga (`Cartellone basso`).
- **1.6.7** Statistiche e Classifica separate; schede Online, Locale e Bot; il periodo scelto resta memorizzato.
- **1.6.8** La presentazione non diventa più muta dopo qualche partita: i lettori audio si chiudono davvero (`chiudi` in `suoni/index.ts`). Online il turno parte da solo all'ultima freccetta; mentre tira l'altro si cambia il proprio tiro toccandolo nell'elenco, e il server tiene quello vecchio finché il nuovo non è completo. Invia resta solo nelle sfide accettate da un server prima della 1.6.0, che non sa correggere. Nel sorteggio contro un bot si vede la sua faccia.
- **1.6.9** Dopo l'analisi critica delle schermate: Storico unico, Classifica che parte dalle vittorie e non è mai vuota a inizio mese, Statistiche con un tasto solo per i filtri, quattro schede e il totale online più locale contro ogni avversario.

- **1.6.10** Trofei e profili degli amici da visitare (vedi sotto).
- **1.6.11** In Contro un bot resta scelto l'ultimo bot sfidato e, per ognuno, l'ultimo livello (`ultimeSfide`, dalle partite salvate).
- **1.6.12** In Home «Ultima partita» conta anche le sfide online (`ultimaSfida`).
- **1.6.13** Un trofeo appena vinto si annuncia con una tendina che scende dall'alto.
- **1.6.14** Un punteggio scritto male non lascia trofei: se ne può togliere la partita anche dopo. Una gemma sui traguardi fatti contro una persona, e contro chi.
- **1.6.15** Allenamento: otto minigiochi e quattro routine, con record e trofei. Si entra toccando cinque volte il logo in Home (vedi sotto).
- **1.6.16** Bot speciali, per primo il Fungaiolo. Un trofeo speciale per ogni bot. Via la barra di scorrimento a destra.

## 📋 Da fare
- Provare conferma con codice, rientro dai link e Realtime su due telefoni.
- Verifiche su iOS e Android della fase locale M1–M7
- Suoni scelti dal telefono, canzoni di ingresso, prematch: fatti (Claude), vedi sotto

## M1 — Componenti in `src/ui/`

Regole ed elenco dei pezzi in [`docs/STILE.md`](../docs/STILE.md). Le schermate usano solo questi: niente colori, grandezze o caratteri scritti a mano.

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
- Schermata `/suoni`: presentazione del prematch, canzone di ingresso per ogni giocatore (campo `canzoneIngresso` del giocatore), suono della freccetta sui tasti (`preparaSuonoTasto`, senza file non suona niente), suoni personali per 180, Big Fish, checkout 70+ e punteggi 140+. Senza file personali suonano i jingle originali in `assets/suoni`.
- Prematch (`screens/Gioco/Prematch.tsx`): parte solo a partita nuova e solo se c'è almeno un audio del presentatore o di un giocatore. Benvenuto → ogni giocatore (pezzo comune + voce del nome + canzone, mentre scorrono le sue statistiche) → testa a testa (solo 2 giocatori, `testaATesta` in stats) → «Inizia X» + «Game on». Pezzi comuni in `suoni.json`, voce del giocatore nel campo `voce` del profilo. SALTA e AVANTI sempre disponibili.
- Caricamento in blocco: in `/suoni` «Carica tutti gli audio» prende più file insieme e li abbina dal nome (`suoni/abbina.ts`: `benvenuto`, `primo-sfidante`, `avversario`, `ancora`, `precedenti`, `game-on`, `freccetta`, `nome-<giocatore>`, `inizia-<giocatore>`). Le voci restano legate al nome (`voci` in `suoni.json`) e valgono per ogni giocatore che si chiama così, anche se creato dopo. «Prova il prematch» lo fa partire senza una partita. L'anteprima web può averli già dentro (`scripts/anteprima-web.py --audio`): mai nel repo.
- Animazioni (`screens/Gioco/Festa.tsx`): una scala unica (`SCALA`), dalla più piccola: 90+, 120+, chiusura 70+, 140+, chiusura 90+, 160+, chiusura 100+, chiusura 120+, 180, Big Fish. Tutte partono dalle freccette che arrivano sul bersaglio (le vere se inserite una per una, altrimenti `freccettePerTotale` o la chiusura consigliata), poi ogni gradino aggiunge anelli, stelle, festoni e lampo (`GRADINI`) e dura un po' di più (`DURATE`). Solo il Big Fish (canna da pesca) ha la sua scena. Le chiusure mostrano il totale esatto e, se inserite una per una, le freccette tirate con il doppio finale. Prova: schermata `/anteprima-feste`.
- Chi tira per primo (`screens/Gioco/ChiInizia.tsx`): a partita nuova, prima del prematch. Tiro al bull (si tocca il più vicino), moneta (2 giocatori) o sorteggio (3+), oppure scelta. Usa `scegliChiInizia` del core: chi inizia poi ruota a ogni leg partendo da lui. Partite nuove, rivincite e sfide ai bot nascono già con un giocatore a sorte (`sorteggiaChiInizia`), che inizia se si salta. Online c'è `OnlinePartita/ChiIniziaOnline.tsx`, con il risultato deciso dal server.
- Per Alessio: nella Home definitiva servono i link a `/suoni` (e `/anteprima-feste` finché serve); nella schermata Giocatori si può mostrare la canzone di ingresso.

## Copia di sicurezza (Claude)

- `src/copie/`: `formato.ts` è il file (JSON con giocatori e partite, senza audio), `index.ts` la cartella e le scritture. Schermata `/copie`, richiesta in alto nella Home solo finché non si sceglie la cartella, poi resta l'ultima voce in basso, che mostra la data o l'errore (`Home/AvvisoCopie.tsx`).
- Android: la cartella si sceglie una volta con il selettore di sistema e resta anche se si toglie l'app. All'apertura, passati sette giorni, si scrive una copia, si rilegge e poi si tolgono quelle oltre le ultime due. Senza partite non si copia. Gli altri file della cartella non si toccano.
- iPhone: il permesso su una cartella finisce chiudendo l'app, quindi la copia si salva a mano dalla condivisione.
- Il recupero aggiunge solo quello che manca (`recupera` in `storage`): le partite già sul telefono non cambiano. Se nella cartella scelta c'è già una copia con partite che mancano, viene proposta prima di scriverne una nuova.
- Usa moduli già presenti nelle build: non serve un APK nuovo. Da provare su un Samsung e un iPhone veri.

## Profilo e maglie (Claude)

- `/profilo` ha preso il posto di Giocatori. Chi usa il telefono è il giocatore con `mio` (`mioGiocatore`, `scegliMio` in `storage`); gli altri stanno sotto. Senza `mio` la Home apre «Chi sei?»: si sceglie un giocatore che c'è già, con le sue partite, o se ne crea uno.
- `elencoGiocatori` lo mette per primo. In Sfida locale e contro i bot è già scelto e si può togliere, se giocano altri due. Nelle statistiche c'è «Le mie statistiche» e la sua riga è evidenziata.
- Regole del nome e del collegamento online in `src/profilo.ts`. Il nome in partita è il nome o il soprannome, a scelta; le partite salvate tengono quello di quel giorno.
- Maglie: `ui/disegni.ts` (forme), `ui/maglie.ts` (colori leggibili dietro ai punti), `ui/Maglia.tsx` (come si disegnano). Un disegno o un colore che non si conosce, per esempio da una versione più nuova, si ignora.
- Sponsor inventati (`src/sponsor.ts`: 10 marchi di freccette, 14 principali, 20 generici, scelti con Fra). Ogni giocatore ne ha cinque, sorteggiati da `elencoGiocatori` la prima volta che lo legge senza `sponsor` e poi salvati: vale per i nuovi, per chi c'era già e per le copie vecchie. Sullo stesso telefono si evitano i doppioni finché si può. Si vedono in «Hai firmato!» (la prima volta), nel Profilo, alla fine del prematch e nella festa di chi vince (`Vittoria`), non sulle schede della partita. Le chiavi salvate non si cambiano, i nomi sì. Su un telefono nuovo restano solo recuperando la copia di sicurezza.
- Profilo uguale su ogni telefono (`online/profili.ts`, `online/nome.ts`): il mio va sull'account e un telefono nuovo lo riprende da «Ho già un account online». Vince chi è cambiato dall'ultima volta (`mio.online.aspetto`); gli sponsor sono sempre quelli dell'account.
- Le persone del gruppo diventano giocatori da sole (`amico` nel giocatore). Con lo stesso nome o soprannome si collegano a chi c'era già, che tiene id, partite e audio; con un nome simile si chiede «È la stessa persona?»; altrimenti da Modifica giocatore, «È un amico con l'account» (`unisciGiocatori`, che rifiuta se i due si sono sfidati). Un amico non si modifica qui. Chi non ha l'account resta solo sul telefono.
- [Parte del server](../online/STATO.md).
- Provato nel browser. Da provare sui telefoni e con due account veri.

## Trofei (Claude)

- Le regole sono in `stats/src/trofei.ts` e si ricalcolano dalle partite finite, del telefono e online: valgono anche per quelle già giocate. I tiri contano anche contro i bot, le vittorie solo contro persone. Una resa non batte un bot.
- Nomi, difficoltà e icone in `src/trofei/catalogo.ts`. Le chiavi non si cambiano: sono salvate.
- `trofei` nel giocatore è un testo corto con quelli già vinti. Serve a tenerli dopo «Azzera statistiche» e a mandarli agli amici nel campo `dati` del profilo online, con lo stesso passaggio sul server della 1.6.2. `raccogliTrofei` in `online/nome.ts` somma telefono, sfide online e server. Se un tiro corretto toglie un trofeo, sparisce anche da lì.
- `contro` dice contro chi è riuscito un traguardo, per nome, perché gli id cambiano da un telefono all'altro. Contro una persona lo `Stemma` ha la gemma. Non c'è nelle coppe dei bot né nei traguardi che si riempiono un po' alla volta (`OBIETTIVI`). Nel testo è un pezzo per avversario, `=Michele.1k`, e resta fuori se lo spazio sul server non basta.
- Errore visto a partita chiusa: «Punteggio scritto male?» nella partita o nella pagina del proprio trofeo (`TogliTrofei`). Quella partita non conta più per i trofei di quella persona; storico e statistiche restano, e dalla partita si può rimettere. Nel testo dei trofei resta un segno `x` (`segnaPartita`), così un altro telefono non li riporta. Vale anche per una partita riaperta e poi cancellata. Dei trofei di un amico con account si tolgono solo quelli di partite giocate su questo telefono.
- Finita la partita, dopo la festa di chi vince, `annunciaTrofei` (`trofei/annunci.ts`) mette in coda gli avvisi e `AvvisoTrofeo`, che sta nel layout, li fa scendere uno alla volta. Online solo i propri.
- A fine partita, in locale e online, `NuoviTrofei` mostra quelli vinti per la prima volta.

## Allenamento (Claude)

- Regole in `core/src/allenamento.ts`, nomi, testi, durate e routine in `src/allenamento/catalogo.ts`. Le durate vengono da prove simulate con la mano dei bot da media 30, 40 e 50.
- In Home non c'è un tasto: si entra con cinque tocchi di fila sul logo (`screens/Home/Ingresso.tsx`), scelta di Fra. «Riscaldamento» sorteggia un minigioco (`aSorte`); la routine con id `riscaldamento` si chiama «Prima della partita».
- Si gioca da soli o a turno, fino a sei. Si salva a ogni freccetta nella tabella `allenamenti`, creata se manca senza alzare la versione del database: un'app più vecchia apre ancora lo stesso file.
- Solo sul telefono: niente online. Ai compagni arrivano i trofei, con quelli delle partite. Non entra in statistiche, classifica e Wrapped. «Azzera statistiche» non li tocca.
- Le regole che cambiano rispetto a quelle classiche: nel 27 facile non si scende sotto zero, e da soli lo Shanghai non finisce il gioco.
- La copia di sicurezza li comprende. Una copia di prima si legge lo stesso.

## Partite contro i bot (Claude)

- `src/bot/livelli.ts`: 20 livelli, cinque personaggi per quattro aggettivi. Le medie seguono la scala di DartCounter. Gli id `bot-1`…`bot-20` non si cambiano: il bilancio contro ogni bot si conta da lì.
- **Speciali**: i bot nuovi vanno tutti in fondo a `PERSONAGGI`, con `speciale: true`, così gli id e i 20 livelli della scala non si spostano (scelta di Fra). Il Fungaiolo (`bot-21`…`bot-24`) segna con i tripli 19 e 17 e chiude solo sui doppi 19, 17 e 3, anche allungando il giro (`tripli` e `doppiCari` in `DatiBot`, `miraDi` nel motore). Fanno eccezione i punteggi da 5 in giù, dove quei doppi non ci stanno.
- Ogni bot ha il suo trofeo speciale (`SPECIALE_DI` e `specialeRiuscito` in `stats/src/trofei.ts`): un bot nuovo ne vuole uno, e `b` più il suo numero in `nota`.
- `src/bot/motore.ts`: il bot mira come una persona (T20, poi la chiusura consigliata) e la freccetta cade intorno al punto mirato. `tremore` dice quanto sbaglia, `tremoreDoppi` vale quando mira a un doppio. I test controllano che ogni livello tenga la sua media.
- `src/bot/gemello.ts`: il Gemello copia prime 9, % sui doppi e doppio del cuore delle ultime 20 partite locali del giocatore, bot compresi. Con poche partite parte da un giocatore medio.
- `screens/Gioco/TavoloBot.tsx` fa tirare il bot sul tavolo normale, `TiriBot.tsx` mostra le sue freccette. Un tocco finisce subito il turno. Annulla toglie il turno del bot e l'ultima freccetta della persona.
- Niente prematch né tiro al bull contro un bot. `ui/FacciaBot.tsx` disegna i volti.
- Le partite hanno `bot` nel giocatore (`GiocatorePartita`) e restano fuori da statistiche, classifica e Wrapped. In Statistiche si vedono con «Contro i bot».
- Se si annulla e si corregge il proprio turno, il bot ripete le stesse freccette, anche dopo essere usciti e rientrati: il caso di ogni tiro dipende solo dalla partita e dal punto in cui si è (`tiroDelBot` in `app/src/bot/partita.ts`). Non si salva niente in più.

## IPA per iPhone e aggiornamenti

Vedi [Build e aggiornamenti](../docs/BUILD-E-OTA.md) per generazione IPA/APK, anteprima e OTA.
