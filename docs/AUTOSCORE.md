# Autoscore: far segnare i punti a una fotocamera

_Ultimo aggiornamento: 26 dicembre 2026_

**Stato: in valutazione, niente di deciso.** Fra sta capendo se ha senso investirci tempo. Nell'app non c'è ancora niente, non si è comprato niente e nessuno ha provato nulla sul nostro bersaglio.

## In breve

- **Con un telefono solo si può fare**, come aiuto da correggere con un tocco. Non è un arbitro infallibile.
- **Tre fotocamere sull'anello LED sono la strada più precisa**, ma servono cavi USB e un piccolo computer.
- **Una sola fotocamera Bluetooth sull'anello è la scelta peggiore**: ha i limiti di una sola inquadratura e il collegamento è troppo lento per il video.
- **Proposta:** fuori dalla prima versione. Prima si prova il telefono, che non costa niente. Le tre fotocamere si valutano solo se non basta.

## Come funziona

1. **Allineamento.** A inizio partita si segnano alcuni punti noti del bersaglio. Da lì si calcola la griglia dei settori, anche se l'inquadratura è di lato. Se la fotocamera si sposta, si rifà.
2. **Ricerca della punta.** È la parte difficile. Fusto e aletta sporgono e, visti di lato, coprono un settore diverso da quello colpito. Conta solo il punto in cui la punta entra nel bersaglio.
3. **Punteggio.** La posizione della punta sulla griglia dà settore e anello.
4. **Conferma.** L'app mostra le tre freccette e chi gioca può correggerle.

Gli errori vengono soprattutto da freccette che si coprono, poi da quelle sul bordo di un settore.

## Le strade a confronto

| | Telefono su treppiede | Una fotocamera sull'anello | Tre fotocamere sull'anello |
|---|---|---|---|
| Precisione | Buona, con correzioni | Da misurare; stesso problema delle freccette coperte | La migliore |
| Cosa serve | Telefono e treppiede | Fotocamera, supporto, qualcosa che elabori | Tre fotocamere USB, supporti, mini computer |
| Cavi | Nessuno | Dipende dalla fotocamera | Sì |
| Costo minimo | Treppiede | Non stimato | Circa 80 € con un PC già in casa, 215 € con Raspberry |
| Lavoro per noi | Medio | Alto | Alto; minore con Autodarts, se dà il permesso |

### Telefono

- [DartsOn](https://dartson.app/blog/introducing-camera-auto-scoring/), [DartsKEY](https://www.dartskey.com/) e [Autodarts](https://apps.apple.com/us/app/autodarts-darts-scorer/id6759263107) (funzione Lens) lo fanno già con un telefono solo.
- Lo studio [DeepDarts](https://ar5iv.arxiv.org/html/2105.09880), con una sola fotocamera, ha dato il totale giusto nel **94,7%** delle foto frontali e nell'**84%** di quelle da angolazioni diverse.
- Il telefono resta lontano da chi tira: servono numeri grandi e voce, o un secondo telefono per vedere e correggere.

### Fotocamera artigianale sull'anello LED

**Collegamento**

- **Bluetooth: sconsigliato.** Il Bluetooth a basso consumo porta [da decine a poche centinaia di kilobit al secondo](https://docs.openmv.io/openmvcam/tutorial/bluetooth/basics/why-bluetooth.html), troppo poco per il video. Una foto per freccetta passerebbe, ma lentamente: circa 4 secondi per 100 KB a 200 kbit/s (calcolo nostro). Esiste una [versione nuova più veloce](https://www.cnx-software.com/2026/12/17/bluetooth-hdt-live-video-streaming/?amp=1), per ora vista in una dimostrazione.
- **Wi-Fi: possibile.** Con un modulo economico come ESP32-CAM sono stati misurati circa [14 fotogrammi al secondo a 640x480 e 2 a 1280x720](https://arxiv.org/html/2505.24081v1). Può bastare per una foto dopo ogni tiro. La qualità per trovare la punta è da provare.
- **USB: la più affidabile.** È quella usata dai sistemi fai da te. Richiede un cavo per fotocamera.

**Perché tre e non una.** A [circa 120° l'una dall'altra](https://darts4all.net/en/blog/autodarts-setup-guide) danno tre viste indipendenti: se una freccetta è coperta in una, di solito si vede in un'altra.

**Un riferimento già pronto.** [Autodarts](https://autodarts.diy/) usa tre fotocamere USB senza distorsione, un anello LED a 360° e un computer come Raspberry Pi 5 o Intel NUC. Una [guida della comunità](https://github.com/axel-h/autodarts-docs/blob/main/README.md) monta le fotocamere sull'anello, a circa 30 cm dal muro, con un angolo di 35-55° rispetto al bersaglio e immagini a 1280x720. Il kit [Autodarts Vantage](https://www.reddragondarts.com/products/autodarts-vantage), tre fotocamere senza luce né computer, è a listino a £249,99 (visto il 26 dicembre, esaurito). I sistemi in commercio [dichiarano circa il 99%](https://www.dartshopper.com/blog/how-does-an-auto-scoring-system-work/): sono numeri dei produttori.

**Chi elabora le immagini.** Fotocamere semplici mandano solo immagini. Serve un computer vicino al bersaglio che calcoli i punti e li passi all'app.

### Quanto costano le tre fotocamere

Spesa minima, senza il bersaglio. Prezzi indicativi di novembre 2026 da [questa guida tedesca](https://3d-druck-archiv.de/blog/autodarts-mit-3d-gedruckten-teilen-diy/); non sono stati controllati in Italia.

| Pezzo | Costo |
|---|---|
| Tre fotocamere USB (per esempio OV9732) | 33 € |
| Hub USB e prolunghe | 20 € |
| Supporti stampati in 3D e viti (stampante già disponibile) | 13 € |
| Striscia LED fai da te (**stima nostra, senza fonte**) | 15 € |
| **Totale con un PC già in casa** | **circa 80 €** |
| Raspberry Pi 5 da 4 GB, alimentatore e scheda | 135 € |
| **Totale con il Raspberry** | **circa 215 €** |

Con un anello già pronto come il Winmau Plasma (75 €) al posto della striscia, i totali salgono a circa 140 € e 275 €.

### Autodarts può passare i punti alla nostra app?

**Tecnicamente sì, ma non in modo ufficiale, e le condizioni d'uso sono un ostacolo.**

- Il programma di Autodarts che gestisce le fotocamere (Board Manager) risponde sulla rete di casa. Progetti amatoriali come [open-darts](https://github.com/Muskoxen-Studios/opendarts) e [HomeDarts](https://dennis-otto.github.io/homedarts-for-autodarts/) ne leggono le freccette e calcolano i punti da soli.
- HomeDarts avverte che quell'accesso non è più supportato dalla versione 2: funziona ancora su diverse versioni, ma un aggiornamento può romperlo.
- Le [condizioni di Autodarts](https://autodarts.com/terms) (punti 3.2 e 6.1) ammettono solo l'uso privato e non commerciale e vietano l'uso automatico o indiretto tramite programmi di terzi **non autorizzato per iscritto**. Non parlano in modo esplicito dell'accesso sulla rete di casa.
- **Quindi:** prima di collegare Dart Cave va chiesto il permesso scritto ad Autodarts. Senza, resta il riconoscimento scritto da noi, che è molto più lavoro. Le fotocamere e il computer andrebbero bene in entrambi i casi.

Per ora **non si scrive ad Autodarts** (scelta di Fra, 26 dicembre): prima si decide se il progetto vale il tempo.

### Quanto è grande il lavoro, se lo scriviamo noi

È probabilmente **il pezzo più difficile di tutta l'app**. È una stima nostra, non ancora provata.

Con tre fotocamere fisse è più semplice che col telefono: si confronta l'immagine prima e dopo ogni tiro, e quello che è cambiato è la freccetta nuova.

| Parte | Cosa comprende | Dimensione |
|---|---|---|
| 1. Punti all'app | Invio delle freccette e correzione a mano | Piccola |
| 2. Allineamento | Griglia dei settori per ogni fotocamera | Media |
| 3. Punta | Trovarla e incrociare le tre immagini | Grande |
| 4. Affidabilità | Freccette coperte o cadute, tiri vicino al filo, mani che le tolgono | La più lunga |

- **Il codice** lo scrive Claude.
- **Il tempo del gruppo** va nel montaggio e nelle prove: centinaia di freccette con il punteggio vero segnato, da rifare a ogni correzione.
- **Durata:** non stimabile adesso, dipende da quante prove servono. All'inizio sbaglierà spesso.
- **Per rischiare poco** si può partire da una sola fotocamera USB, circa 11 €, collegata a un PC già in casa. Se la punta si trova bene, si compra il resto.

### Accensione senza PC

Accendere un PC a ogni partita è scomodo (osservazione di Fra). Se si va avanti, la versione adatta è quella con il **Raspberry**, circa 215 €.

- **Sempre acceso:** un Raspberry Pi 5 a riposo consuma [circa 3 W](https://raspberry.tips/en/faq/raspberry-pi-power-consumption-update-2026-all-models-compared), cioè circa 26 kWh all'anno (calcolo nostro). Si accende solo la luce. Durante il gioco consuma di più.
- **Con una ciabatta:** Raspberry e luce sullo stesso interruttore, con il programma impostato per partire da solo. Da provare.
- **Spegnimento:** meglio dal [pulsante del Raspberry](https://community.element14.com/products/raspberry-pi/f/raspberry-pi-5-faq/53770/does-the-raspberry-pi-5-have-a-power-button-and-how-does-it-function) o dall'app, poi dalla ciabatta. Togliere corrente di colpo può rovinare i dati sulla scheda.

Il telefono sul treppiede va invece piazzato e allineato ogni volta: serve soprattutto a capire se l'autoscore piace.

## Luce

- Serve luce **uniforme da tutti i lati**. Una ring light vicino al telefono illumina da un punto solo e può lasciare le ombre delle freccette.
- Meglio un anello LED **attorno al bersaglio**, utile anche solo per giocare. Esempio: [Target Corona Vision](https://www.currys.co.uk/products/target-corona-vision-dartboard-lighting-system-10305305.html), £62,95, 360°, 12 V e 31 W, con cavo da 3 m.
- **A batteria:** non abbiamo trovato un anello da bersaglio che lo sia di sicuro. A 31 W, tre ore di gioco consumano circa 93 Wh (calcolo nostro): servirebbe una batteria grande con uscita a 12 V.

## Cosa cambierebbe nell'app

- **Telefono:** modulo per la fotocamera e modello di riconoscimento. Sono parti native, quindi serve una build nuova e non basta un aggiornamento OTA.
- **Fotocamere esterne:** un programma sul computer e un collegamento per ricevere i punti.
- **In entrambi i casi** le freccette riconosciute entrano come se fossero toccate sulla tastiera, con annulla e correzione. Il motore in `core/` non cambia.

## Prossimi passi

Nessuno è in programma finché Fra non decide se andare avanti. L'ordine proposto, dal meno costoso:

1. Provare Autodarts Lens con un telefono sul nostro bersaglio, con la luce che c'è già. Non costa niente e dice se l'autoscore piace.
2. Se piace, scegliere la strada: telefono, tre fotocamere con Autodarts (serve il permesso scritto) o tre fotocamere con riconoscimento nostro.
3. Prima di comprare tutto, fare una prova piccola fuori dall'app:
   - **telefono:** circa 50 foto con il punteggio vero, comprese freccette vicine e sui bordi;
   - **riconoscimento nostro:** una sola fotocamera USB collegata a un PC.
4. Misurare quante volte il totale è giusto e decidere se continuare.

## Da verificare

- Se Autodarts ci dà il permesso scritto di leggere le freccette dalla nostra app. In sospeso, vedi sopra.
- La licenza delle foto e del codice di DeepDarts, prima di usarli.
- Prezzi e disponibilità in Italia: quelli qui sopra vengono da negozi britannici e da una guida tedesca.
