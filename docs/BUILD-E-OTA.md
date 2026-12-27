# Build e aggiornamenti di Dart Cave

## Tempi misurati

Il [job iOS riuscito](https://github.com/frazamp45-stack/Dart-cave/actions/runs/51579275829) ha impiegato circa 38 minuti. L’installazione npm ha richiesto 1 minuto, Prebuild e CocoaPods insieme 5 minuti e 2 secondi, Xcode 31 minuti e 26 secondi. Il log mostra già React Native, Hermes e diversi moduli Expo precompilati. Il vecchio job nasconde il profilo dei singoli target Xcode. Il nuovo job stampa il riepilogo dei tempi. Lo storico non contiene una build APK o tempi Gradle confrontabili.

Il workflow parte su richiesta e compila in parallelo se scegli `both`. Usa le cache npm, dei download CocoaPods/React Native e di Gradle. La cache iOS dei download è legata a Xcode, CocoaPods, lockfile e configurazione. Il progetto nativo viene rigenerato da Expo, mentre DerivedData e Pods installati non vengono ripristinati. Questo evita di riutilizzare binari o percorsi del runner precedente. I runner standard sono gratuiti per il repository pubblico. Il workflow salta i repository privati.

## 1. Anteprima rapida

Dalla radice del repository, con le variabili pubbliche di Supabase in `app/.env.local`:

```powershell
npm ci
npm start
# Alternativa per il browser
npm run web -w @dartcave/app
```

Per Expo Go inquadrare il QR sulla stessa rete. Gli aggiornamenti OTA si provano con una build Release.

## 2. Aggiornamento OTA

Il progetto Expo [Dart Cave](https://expo.dev/accounts/muybaratos-team/projects/dart-cave) appartiene all’organizzazione muybaratos-team. Le build eseguono il bundle iniziale quando sono offline. A ogni avvio a freddo l’app controlla il canale configurato e scarica eventuali aggiornamenti in background. Dalla Home, **Aggiornamenti** mostra versione, canale e ID dell’aggiornamento. **Verifica aggiornamenti** scarica il pacchetto per un avvio successivo. Termina la partita prima di chiudere e riaprire l’app.

| Canale | Ambiente Expo | Uso |
|---|---|---|
| `test` | `preview` | Predefinito per voi due |
| `stable` | `production` | Distribuzione dopo il collaudo |

Il piano [Expo Free](https://expo.dev/pricing) include fino a 1.000 utenti attivi mensili per gli aggiornamenti. L’organizzazione ha 100 GiB di traffico mensile, verificabili con `eas account:usage muybaratos-team`. Nessun piano a pagamento è necessario. Monitorare le quote prima di distribuire fuori dal gruppo di prova.

Sul canale `test` pubblica da solo il workflow **Aggiornamento OTA** a ogni modifica dell'app unita a `main`. Serve il secret `EXPO_TOKEN` del repository. Senza, il workflow avvisa e non pubblica. Il riepilogo del job riporta le impronte: se non sono quelle delle build installate, serve una build nuova.

A mano, dalla cartella `app/`, con il proprio account Expo abilitato sul progetto:

```powershell
npx eas-cli@latest login
$env:DART_UPDATE_CHANNEL = 'test'
npx eas-cli@latest fingerprint:generate --platform ios --environment preview
npx eas-cli@latest fingerprint:generate --platform android --environment preview
# Se le impronte corrispondono ai file runtime pubblicati con le build
npx eas-cli@latest update --channel test --environment preview --message "Descrizione della modifica"
```

Per lo stabile sostituisci `test` con `stable` nella variabile e nel canale, e `preview` con `production`. Pubblica soltanto dopo aver provato la stessa modifica sul canale test. Il fingerprint di Expo impedisce a una build di scaricare aggiornamenti incompatibili. Se cambia l’impronta, lancia il workflow per quel canale e reinstalla aggiornando l’app esistente. È normale che iOS e Android abbiano impronte diverse.

Per tornare a un aggiornamento valido, esegui `npx eas-cli@latest update:rollback` e scegli il canale corretto e una versione compatibile. Puoi scegliere anche il ripristino del bundle incluso. Su ogni telefono il ripristino richiede un controllo online e un nuovo avvio. Evita modifiche distruttive allo schema dei dati anche quando pubblichi via OTA.

**Numero di versione** (`version` in `app/app.json`): il terzo numero sale per correzioni e piccole aggiunte (1.6.1, 1.6.2), il secondo solo per una novità grossa.

## 3. Nuovo IPA o APK

Dalla radice:

```powershell
gh workflow run ipa.yml --ref main -f platform=both -f channel=test
```

Da Actions si può scegliere anche solo `ios` o `android`. Compila quando cambia il fingerprint, ad esempio dopo aggiornamenti di Expo SDK, moduli nativi, plugin o configurazione nativa. Le modifiche a TypeScript e ai normali asset del bundle si possono distribuire via OTA se il fingerprint resta uguale. L’icona e l’immagine di avvio arrivano solo con una build nuova, ma non cambiano l’impronta: chi ha l’app vecchia continua a ricevere gli OTA (vedi [`app/impronta/LEGGIMI.md`](../app/impronta/LEGGIMI.md)).

- **iOS**. Scarica l’IPA e firma/installalo in SideStore. Per aggiornare, usa la stessa identità di firma e mantieni la stessa installazione. Il controllo finale va fatto sul dispositivo.
- **Android**. Scarica `Dart-Cave-da-firmare.apk` e installalo così com'è, sopra l'app che c'è già. Nonostante il nome non va firmato di nuovo: vedi [Firma dell'APK](#firma-dellapk-si-tiene-quella-attuale).
- I file runtime accanto agli artefatti riportano le impronte effettivamente incluse nelle build. Gli artefatti sono pubblici e scadono dopo sette giorni.

### Firma dell'APK: si tiene quella attuale

Decisione di Fra, 27 dicembre 2026. **Non firmare l'APK con una chiave nuova.** Android accetta un aggiornamento solo se ha la stessa firma dell'app installata: con un'altra chiave bisognerebbe disinstallare, e le partite salvate sul telefono si perderebbero.

- L'APK del workflow è firmato con la chiave di sviluppo inclusa nel modello di Expo (`expo/template.tgz`, `android/app/debug.keystore`). È un file fisso, uguale a ogni build, quindi un APK nuovo si installa sopra il precedente e i dati restano.
- Verificato sull'APK del 25 dicembre, quello installato: il suo certificato è lo stesso del modello. SHA-256 `FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C`.
- Prima di distribuire un APK nuovo, soprattutto dopo un aggiornamento di Expo, controlla che l'impronta sia ancora quella: `apksigner verify --print-certs Dart-Cave-da-firmare.apk`. Se è diversa non installarlo.
- **Limite:** la chiave è pubblica. Chiunque potrebbe preparare un APK che si installa sopra il nostro, se qualcuno lo installasse a mano. Quindi l'APK si prende solo da noi. Con questa firma l'app non si pubblica su uno store.
- Se un giorno servisse una chiave del gruppo, la strada da studiare è la rotazione della firma (`apksigner rotate`, Android 9 e successivi), che dovrebbe permettere il passaggio senza disinstallare. Non è stata provata: prima si prova su un telefono senza dati da salvare, e si fa una copia delle partite.

## Prova su due telefoni

Prima dell’OTA, crea un giocatore locale, salva una partita e accedi a Supabase. Prendi nota del canale e dell’ID mostrati in Aggiornamenti. Scarica l’OTA di prova. Gioca un turno prima di chiudere l’app e verifica che la UI resti attiva. Dopo che hai concluso o messo in pausa la partita, chiudi e riapri. Controlla l’ID nuovo, i giocatori, la partita salvata e la sessione. Ripeti in modalità aereo dopo avere scaricato l’aggiornamento. Su iPhone fai la prova con l’IPA firmato da SideStore, compreso un avvio senza PC. Firma e sandbox del dispositivo, SQLite e portachiavi richiedono questa prova fisica.
