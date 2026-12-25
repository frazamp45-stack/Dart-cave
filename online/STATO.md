# Multiplayer a distanza

Responsabile · Amico di Fra

## ✅ Implementato

- Supabase Free a Francoforte. Accesso con e-mail e password, profilo, codice amico, richieste e inviti privati.
- Due giocatori, 501, 301 o 170 double out. Inizia chi invita. La partita usa lo stesso tavolo di quella locale (`app/src/screens/Gioco/Tavolo.tsx`, aperto da `OnlinePartita`): tastiera per freccetta o a totale, animazioni e suoni anche per i tiri dell'altro. Ogni turno si conferma con INVIA, perché online non c'è ancora l'annulla.
- `comandoTurno` manda il totale equivalente insieme alle singole freccette. Il server pubblicato prima della 1.1.0 ignora le freccette; quello in `online/gioco.ts` le registra. **Va ripubblicata la funzione** per averle nello storico e nelle statistiche per doppio. L'app funziona con entrambi.
- La funzione `partita` verifica la sessione, la partecipazione, il turno e la revisione. Calcola il risultato usando `core/`. Un secondo invio con la stessa revisione viene respinto.
- Realtime avvisa i partecipanti. La sala rilegge il database quando torna in primo piano, su richiesta e ogni 10 secondi in caso di errore o canale disconnesso. Se un tiro resta senza conferma, aggiornare prima di reinviarlo.
- Le sfide online sono salvate nel formato condiviso. La sala carica solo le stanze attive e la sfida aperta. In Storico online le sfide giocate sono ordinate per data di fine e ID, con dieci risultati per pagina e filtri per vittorie, sconfitte e abbandoni. Gli inviti rifiutati sono esclusi. Le statistiche su richiesta includono tutte le sfide finite dell’account. I dati locali di SQLite restano sul telefono.
- Dal riepilogo di una sfida finita, anche nello storico, scegli Invita alla rivincita. Inizia chi invita. Il punteggio iniziale, i leg e i set restano gli stessi. La sfida precedente rimane nello storico. Se esiste già una stanza per la coppia, ne vengono mostrati formato e comandi. Per un nuovo invito serve ancora essere amici.
- In Sfida online → Statistiche online scegli il punteggio e un avversario. Il riepilogo personale include tutti i rivali del formato selezionato. Il confronto usa solo le sfide concluse tra voi. I risultati sono ordinati dal più recente, dal tuo punto di vista. Aggiorna statistiche rilegge lo storico senza perdere la selezione.

- Online ha due schede: **Amici** (sfide aperte, amici, chi è collegato e con quale versione) e **Profilo e inviti** (codice, richieste, statistiche, storico, nome, account).
- Le versioni degli amici passano da un canale Realtime Presence per ogni amicizia (`app/src/online/presenza.ts`), senza tabelle nuove. Serve che in Realtime sia permesso l'accesso pubblico ai canali, com'è di norma. L'ultima versione vista resta salvata sul telefono.
- Le freccette dell'altro si vedono mentre le segna, annulla compreso: passano da un canale Realtime Broadcast per ogni sfida (`app/src/online/useTiriInDiretta.ts`), da telefono a telefono. Il server non cambia e non le salva: il turno vale solo con Invia. Finché non segna niente, se inserisce il totale o ha una versione prima della 1.5.0, si vede lo storico dei turni.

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

## Manutenzione

- Migrazione in `supabase/migrations/` già applicata. RLS limita profili, contatti e stanze. Le scritture passano dalle funzioni autorizzate. Non esporre lo schema dc_privato.
- `npm test` comprende i controlli di turno, accesso, chiusura, bust e revisione.
- Dopo modifiche a `core/`, `online/gioco.ts` o `online/edge.ts`, eseguire `node online/build.mjs` dalla radice. Dopo i test distribuire con `supabase functions deploy partita --project-ref fbvmtmkxvwccykoyzveu`. Mantenere la verifica JWT attiva. Non modificare il file generato.
