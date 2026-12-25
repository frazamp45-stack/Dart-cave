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

## 3. Nuovo IPA o APK

Dalla radice:

```powershell
gh workflow run ipa.yml --ref main -f platform=both -f channel=test
```

Da Actions si può scegliere anche solo `ios` o `android`. Compila quando cambia il fingerprint, ad esempio dopo aggiornamenti di Expo SDK, moduli nativi, plugin o configurazione nativa. Le modifiche a TypeScript e ai normali asset del bundle si possono distribuire via OTA se il fingerprint resta uguale. Icone, splash screen e asset inclusi nella configurazione nativa possono richiedere una build.

- **iOS**. Scarica l’IPA e firma/installalo in SideStore. Per aggiornare, usa la stessa identità di firma e mantieni la stessa installazione. Il controllo finale va fatto sul dispositivo.
- **Android**. Scarica `Dart-Cave-da-firmare.apk` e firmalo con `apksigner` e una chiave locale dedicata. Usa sempre quella chiave per aggiornare in loco. Il file prodotto in CI usa la firma di sviluppo di Gradle e serve da input ad `apksigner`.
- I file runtime accanto agli artefatti riportano le impronte effettivamente incluse nelle build. Gli artefatti sono pubblici e scadono dopo sette giorni.

```powershell
apksigner sign --ks dart-cave.p12 --ks-type PKCS12 --ks-key-alias dartcave --out Dart-Cave.apk Dart-Cave-da-firmare.apk
apksigner verify --print-certs Dart-Cave.apk
```

Crea il keystore una volta con `keytool -genkeypair -storetype PKCS12 -keystore dart-cave.p12 -alias dartcave -keyalg RSA -keysize 2048 -validity 10000`. Conserva chiave e password fuori da Git. La firma locale evita di affidare la chiave al repository pubblico.

## Prova su due telefoni

Prima dell’OTA, crea un giocatore locale, salva una partita e accedi a Supabase. Prendi nota del canale e dell’ID mostrati in Aggiornamenti. Scarica l’OTA di prova. Gioca un turno prima di chiudere l’app e verifica che la UI resti attiva. Dopo che hai concluso o messo in pausa la partita, chiudi e riapri. Controlla l’ID nuovo, i giocatori, la partita salvata e la sessione. Ripeti in modalità aereo dopo avere scaricato l’aggiornamento. Su iPhone fai la prova con l’IPA firmato da SideStore, compreso un avvio senza PC. Firma e sandbox del dispositivo, SQLite e portachiavi richiedono questa prova fisica.
