# Multiplayer a distanza

Responsabile · Amico di Fra

## ✅ Implementato

- Supabase Free a Francoforte. Accesso con e-mail e password, profilo, codice amico, richieste e inviti privati.
- Due giocatori, 501, 301 o 170 double out. La partita usa lo stesso tavolo di quella locale (`app/src/screens/Gioco/Tavolo.tsx`, aperto da `OnlinePartita`): tastiera per freccetta o a totale, animazioni e suoni anche per i tiri dell'altro. Dalla 1.6.8 il turno parte da solo all'ultima freccetta; se l'invio non riesce compare Riprova.
- `comandoTurno` manda il totale equivalente insieme alle singole freccette. Il server pubblicato prima della 1.1.0 ignora le freccette; quello in `online/gioco.ts` le registra. **Va ripubblicata la funzione** per averle nello storico e nelle statistiche per doppio. L'app funziona con entrambi.
- La funzione `partita` verifica la sessione, la partecipazione, il turno e la revisione. Calcola il risultato usando `core/`. Un secondo invio con la stessa revisione viene respinto.
- Realtime avvisa i partecipanti. La sala rilegge il database quando torna in primo piano, su richiesta e ogni 10 secondi in caso di errore o canale disconnesso. Se un tiro resta senza conferma, aggiornare prima di reinviarlo.
- Le sfide online sono salvate nel formato condiviso. La sala carica solo le stanze attive e la sfida aperta. In Storico online le sfide giocate sono ordinate per data di fine e ID, con dieci risultati per pagina e filtri per vittorie, sconfitte e abbandoni. Gli inviti rifiutati sono esclusi. I dati locali di SQLite restano sul telefono.
- Dal riepilogo di una sfida finita, anche nello storico, scegli Invita alla rivincita. Il punteggio iniziale, i leg e i set restano gli stessi. La sfida precedente rimane nello storico. Se esiste già una stanza per la coppia, ne vengono mostrati formato e comandi. Per un nuovo invito serve ancora essere amici.
- Statistiche: classifica del gruppo per mese, anno o sempre, e i numeri di ognuno. Contano solo le sfide online concluse. Le partite arrivano dalla funzione `dc_sfide_gruppo`; senza, l'app mostra solo le proprie e lo scrive.

- Online ha tre schede: **Gioca** (sfide aperte, amici, chi è collegato e con quale versione, storico), **Classifica** (tutto il gruppo) e **Amici** (codice, richieste, amici, account). Nome, colore e maglia si cambiano dalla scheda Profilo dell'app.
- Le versioni degli amici passano da un canale Realtime Presence per ogni amicizia (`app/src/online/presenza.ts`), senza tabelle nuove. Serve che in Realtime sia permesso l'accesso pubblico ai canali, com'è di norma. Dalla 1.6.2 con la versione passano anche colore, soprannome, maglia e sponsor: si vedono quando i due sono stati collegati insieme almeno una volta. Gli ultimi visti restano salvati sul telefono.
- Le freccette dell'altro si vedono mentre le segna, annulla compreso: passano da un canale Realtime Broadcast per ogni sfida (`app/src/online/useTiriInDiretta.ts`), da telefono a telefono. Il server non cambia e non le salva: il turno vale solo quando arriva al server. Finché non segna niente, se inserisce il totale o ha una versione prima della 1.5.0, si vede lo storico dei turni.

- **Chi inizia** (1.6.0): accettata la sfida, il primo dei due che tocca sceglie tiro al bull o sorteggio (`OnlinePartita/ChiIniziaOnline.tsx`). Al bull ognuno segna dove è caduta la sua freccetta e la funzione confronta le distanze; col pari si ritira. La scelta sta in `partita.avvio`, che c'è solo se la sfida è stata accettata dalla funzione nuova: con quella vecchia inizia chi invita, come prima. Chi ha un'app vecchia trova la partita già sorteggiata.
- **Correzione dell'ultimo tiro** (1.6.0): azione `annulla`. Può farla solo chi ha tirato per ultimo, finché l'altro non invia il suo, anche dopo la chiusura finale. Dalla 1.6.8 si riscrive il tiro sul telefono e poi partono insieme `annulla` e `turno`: nel frattempo vale quello vecchio. Le freccette che l'altro ha già segnato restano.
- **Intro** (1.6.0): parte sempre, dopo la scelta di chi inizia. Le voci si sentono se sono caricate su quel telefono; il nome online può essere anche un'abbreviazione o il soprannome (`cercaPerNome`).
- **Home** (1.6.0): inviti ricevuti e sfide aperte compaiono anche lì, finché l'app è aperta. Ad app chiusa non arriva nessuna notifica.
- **Sfide del gruppo**: `dc_sfide_gruppo(dopo)` restituisce, 50 alla volta, le sfide concluse tra me, i miei amici e gli amici dei miei amici. Serve a statistiche e classifica condivise.

- **Profili condivisi** (1.6.2): `dc_profili.dati` tiene nome vero, soprannome, colori, maglia e sponsor. Li scrive solo il proprietario con `dc_aspetto`; `dc_persone` dà quelli del gruppo (amici e amici degli amici), senza e-mail né codici. `sincronizza` in `app/src/online/nome.ts` li allinea all'apertura di Home, Profilo, Online e scelta dei giocatori. Senza queste funzioni usa `dc_contatti` e gli ultimi aspetti visti dalle presenze.

- **Trofei** (1.6.9): passano da `dc_profili.dati`, campo `trofei`, e dalle presenze. Niente di nuovo sul server oltre al passaggio della 1.6.2: senza, si vedono solo dopo essere stati in Online insieme.
- Nessun conto alla rovescia e nessuna chiusura automatica: una sfida resta aperta finché non si gioca o si abbandona. È una scelta di Fra.

## Collegare una nuova copia

Dalla radice eseguire `npm ci`. In `app/.env.local` inserire i due valori pubblici da Connect nel [progetto Dart Cave](https://supabase.com/dashboard/project/fbvmtmkxvwccykoyzveu). Riavviare Expo con `npm start`.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://fbvmtmkxvwccykoyzveu.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Non usare chiavi segrete o service_role nell’app. Senza configurazione la modalità locale continua a funzionare.

## 📋 Attivazione per gli amici e collaudo

SMTP configurato. In Supabase, Site URL è dartcave://online e il modello Confirm sign up usa {{ .Token }}. Inserire il codice direttamente nella sala. Se arriva un link, aprirlo e poi accedere con la password. In Expo Go riaprire manualmente il progetto. Per riprendere la conferma, accedere e richiedere un nuovo messaggio.

Su due telefoni con account distinti aprire Home → Sfida online. Creare i profili, scambiare un codice, accettare l’amicizia e avviare una 170. Provare 60, 45, 110. Controllare che entrambi vedano il primo giocatore vincere anche dopo il rientro dall’offline. Verificare riepilogo, statistiche e uscita dall’account.

## Da pubblicare sul server per la 1.6.0 e la 1.6.2

Un passaggio solo. L'app funziona anche prima: mancano la scelta di chi inizia, la correzione del tiro, le statistiche del gruppo, e le maglie degli amici si aggiornano solo quando si è in Online insieme.

1. In Supabase → SQL Editor eseguire tutto `supabase/migrations/20261227140000_dart_cave_statistiche_gruppo.sql`, poi tutto `supabase/migrations/20261227190000_dart_cave_profili_condivisi.sql`. Si possono rieseguire.
2. Da `main` aggiornato: `npm ci`, `node online/build.mjs`, poi `supabase functions deploy partita --project-ref fbvmtmkxvwccykoyzveu`.

## Manutenzione

- Prima migrazione in `supabase/migrations/` già applicata. RLS limita profili, contatti e stanze. Le scritture passano dalle funzioni autorizzate. Non esporre lo schema dc_privato.
- `npm test` comprende i controlli di turno, accesso, chiusura, bust e revisione.
- Dopo modifiche a `core/`, `online/gioco.ts` o `online/edge.ts`, eseguire `node online/build.mjs` dalla radice. Dopo i test distribuire con `supabase functions deploy partita --project-ref fbvmtmkxvwccykoyzveu`. Mantenere la verifica JWT attiva. Non modificare il file generato.
