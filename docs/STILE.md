# Guida di stile

È il foglio di riferimento per la grafica di Dart Cave: chi disegna o cambia una schermata parte da qui.
Raccoglie le scelte di Fra: forma **Morbida**, palette **Brace**, caratteri **Anton** e **Archivo**. Vale per ogni schermata, anche quelle nuove.

Colori, caratteri, spazi e misure stanno solo in [`app/src/ui/tema.ts`](../app/src/ui/tema.ts): nelle schermate non si scrivono numeri o colori a mano. Se questo foglio e il tema non coincidono, si corregge uno dei due nella stessa modifica.

## Prima di cambiare la grafica

1. **Si usano solo i colori della tabella qui sotto.** Se una richiesta sembra chiedere un colore nuovo, prima si guarda quale colore della palette ci somiglia; se resta il dubbio si chiede a Fra.
2. **Fra vede le immagini prima.** Le schermate nuove o rifatte si mostrano prima di pubblicarle, a risoluzione piena.
3. **Una scelta nuova di Fra si scrive qui** nella stessa modifica che la applica.

## Regole

1. **Una sola azione principale** per schermata, piena d'arancio e ferma in basso (`Schermata azioni={…}`). Le altre sono neutre, affiancate sotto.
2. **Niente parole tutte in maiuscolo.** Fa eccezione il marchio DART CAVE in Home.
3. **Stessa testata ovunque** (`Testata`, `Intestazione`): freccia a sinistra, titolo al centro, eventuale riga piccola sotto.
4. **Il colore di un giocatore è solo suo**: scheda, nome, turno, vittoria. Non si usa per i tasti dell'app. Unica eccezione «Mancato ×3», che appartiene a chi tira.
5. **Il verde non è un colore per i tasti.** Si vede solo sugli anelli del bersaglio, sui tasti dei numeri con Doppio o Triplo, e nei testi e segnali di vittoria e di amico collegato.
6. **Cancellare** è sempre scritto in rosso chiaro, chiede conferma in una finestra e lì il tasto pieno è quello che non cancella.
7. I numeri hanno la **virgola** (`ui/numeri.ts`). Un dato che manca è «–».

## Colori

| Nome | Uso | Colore |
|---|---|---|
| `sfondo` | sfondo, sempre piatto | `#0F0C0A` |
| `superficie` | card | `#1D1916` |
| `superficieAlta` | tasti neutri, campi, scelte | `#2D2722` |
| `linea` | separatori | `#3F3730` |
| `testo` · `testoTenue` | testo · etichette e note | `#F7F3EC` · `#B3ABA4` |
| `primario` | arancio bruciato: andare avanti, icone delle voci | `#CC4400` |
| `primarioVivo` | lo stesso, per testi e icone sullo sfondo | `#FF6A1F` |
| `secondario` | petrolio: scelta attiva, «Sfida online» in Home | `#0B7A88` |
| `secondarioVivo` | lo stesso, per testi, bordi, statistiche e grafici | `#35BFD0` |
| `verde` · `rosso` | vittoria e collegato · sconfitta e bust | `#35C978` · `#D3122F` |
| `pericolo` | cancellare, errori | `#FF7A7A` |
| `bot` | acciaio: il giocatore tirato dal telefono | `#5F6B78` |

- Sopra `primario` e `secondario` si scrive in bianco (`suPrimario`, `suSecondario`).
- **Giocatori** (`coloriGiocatori`, nomi in `nomiColori`): 30 colori, dall'arancio al ghiaccio. I primi sette sono quelli che si danno da soli a chi non sceglie, quindi l'ordine conta. Quelli quasi neri hanno un bordo sottile (`contorno`). In una partita non ce ne sono mai due uguali. Sullo sfondo scuro si schiariscono con `suScuro`, sopra il loro colore si scrive con `testoSu`. I profili creati prima della 1.2.0 passano da soli alla stessa tinta, più intensa (`coloreAttuale`).
- **Il bersaglio** ha sempre i colori veri (`bersaglio`): nero `#17171A`, crema `#EFE3C6`, rosso `#D3122F`, verde `#0B8A43`.
- I disegni possono avere colori propri: volti dei bot, canna da pesca del Big Fish, rilievo dei tasti. Restano dentro il loro file e non passano a tasti, testi o sfondi.

## Testi

Tutti con `Testo`. **Archivo** per leggere e per i tasti, **Anton** per titoli e numeri. Sono dentro l'app, quindi uguali su Samsung e iPhone. Il peso sta nel nome del carattere: niente `fontWeight`.

| Variante | Grandezza | Uso |
|---|---|---|
| `punteggio` | 78 | punti rimasti |
| `enorme` | 54 | marchio, vincitore |
| `titolo` | 25 | testata, numeri medi |
| `sottotitolo` | 20 | titoli delle card |
| `corpo` · `bottone` | 16 | testo · tasti |
| `nota` · `etichetta` | 14 | descrizioni · nome di un gruppo |

Cambiano grandezza da soli, per riempire lo spazio o non tagliare un nome, solo il punteggio nelle schede, «Tocca a…», i nomi nel prematch e i numeri del Wrapped e delle animazioni.

## Spazi e forme

- Margine dello schermo 16. Distanze: **8** dentro un gruppo (`Gruppo`), **16** tra le card, **24** tra le sezioni.
- Tasti, campi e scelte alti 52 con angoli 26 (pillole). Card con angoli 20 e senza bordo.
- Una scelta attiva è piena di petrolio; un riquadro scelto (giocatore, bot) ha il bordo petrolio chiaro.
- Su schermi larghi il contenuto si ferma a 640 e resta al centro.

## Home

- In alto il marchio e il bersaglio con i colori veri. Il bersaglio toccato cinque volte di fila è l'ingresso dell'allenamento (scelta di Fra: nessun tasto in Home). Poi l'eventuale partita in corso.
- Due riquadri grandi affiancati: **Sfida locale** in arancio e **Sfida online** in petrolio.
- Sotto, le altre voci su righe tutte uguali, con l'icona su fondo arancio. Statistiche e Classifica sono le prime, Copia di sicurezza l'ultima.
- La richiesta della cartella per le copie sta in alto solo la prima volta.

## Partita

- **Schede dei giocatori**: piena del suo colore quella di chi tira, scura con il nome e i punti colorati le altre. I dati (Med, Ult, Chk%) sono grandi, da leggere da lontano.
- **I tasti non si allungano**: sugli schermi alti lo spazio che avanza va alle schede dei giocatori.
- **Maglia**: chi ha scelto un disegno ce l'ha dietro ai punti (`FondoMaglia`), a luci spente quando non tira. Le scritte sono bianche o nere, senza bordo, e il secondo colore si avvicina al primo quanto serve per leggerle (`magliaInScheda`, scelta di Fra). Lo stesso nel prematch.
- **Tasti dei numeri** (`TastoRilievo`): in rilievo, crema e nero alternati partendo dall'1 crema. Con Doppio o Triplo prendono il colore degli anelli: verde i crema, rosso i neri. Si abbassano quando si premono.
- **La pagina principale** è l'inserimento freccetta per freccetta; il totale è dietro il tasto 123.
- **Animazioni** (`Gioco/Festa.tsx`): colore di chi tira e crema, niente oro, stessi caratteri dell'app. Tempi, scala e movimenti sono approvati da Fra: non si cambiano. A partita vinta segue `Gioco/Vittoria.tsx`: complimenti, nome del vincitore, risultato e chiusura, a tutto schermo sulla sua maglia con gli sponsor in basso, come la schermata finale del prematch. Un bot resta sullo sfondo scuro.
- **Turni del leg** (`Gioco/TurniDelLeg.tsx`): si aprono dall'icona in alto a destra. I turni che si possono correggere hanno il riquadro, quelli del bot no. In correzione il punteggio nuovo è petrolio chiaro, accanto a quello segnato.
- **Suono dei tasti**: quello scelto in Suoni. Senza un file non suona niente.

## Profilo

- Tutto quello che si personalizza sta qui: maglia, nome, soprannome, suoni, account online.
- La maglia ha primo colore, secondo colore e un disegno (`ui/disegni.ts`), in tre famiglie: Classici, Fantasie, Figure. Un disegno nuovo è un quadrato 100 × 100 con forme nel secondo colore. Niente marchi o stemmi veri.
- Gli sponsor (`Toppa`, `MagliaSponsor`, `Cartellone` in `ui/Sponsor.tsx`) sono inventati e hanno colori loro. Stanno solo sulla maglia grande e nel prematch: sulle schede della partita coprirebbero i punti.
- Dove il giocatore del telefono compare con altri è sempre il primo e ha l'etichetta «Tu» (`Tu`).

## Trofei

- Coppe dei bot (`Coppa`): una per personaggio, l'oro sale di un pezzo a ogni livello battuto. Il Gemello ha un pezzo solo, il Fungaiolo un cestino che si riempie di funghi.
- Ogni bot ha anche un trofeo speciale, in un gruppo suo («Speciali dei bot») e nella pagina della sua coppa.
- Traguardi (`Stemma`): la forma e il metallo dicono la difficoltà. Coccarda di bronzo, medaglia d'argento, scudo d'oro, stella di cristallo. Colori in `metalli`, solo per i trofei.
- La gemma rosa (`gemma`) in basso sullo stemma dice che è riuscito contro una persona, in locale o online. Le coppe dei bot e i traguardi che si riempiono un po' alla volta non ce l'hanno.
- Uno da vincere ha la stessa forma in grigio caldo (`daVincere`), mai nascosto. Nome, icona e testo stanno in `app/src/trofei/catalogo.ts`.
- Un trofeo appena vinto si annuncia con una tendina dall'alto (`Trofei/Avviso.tsx`): bordo del suo metallo, il disegno che salta fuori, un riflesso. Al massimo tre, poi «Altri N trofei».

## Statistiche

- Statistiche e Classifica sono due schermate diverse (scelta di Fra). **Statistiche** si apre sui propri numeri, con le schede Online, Locale e Bot tutte uguali. Sotto c'è un tasto solo per i filtri (`TastoFiltri`), che dice cosa si guarda, poi quattro schede: Riepilogo, Sfide, Tiro, Extra.
- Il periodo scelto resta per le volte dopo (`usePeriodo`): all'inizio è «Sempre» in Statistiche e il mese in corso in Classifica. Finché nel mese non ci sono due giocatori con abbastanza partite, la Classifica si apre su «Sempre» e lo dice. Si parte dalle vittorie.
- **Classifica** (solo online): chi è in testa nel riquadro petrolio, gli altri in una card sola, una riga ciascuno. Il pallino è il colore del giocatore. La riga di chi usa il telefono ha lo sfondo più chiaro, una barra del suo colore e «Tu».
- **Un giocatore**: il dato che conta di più è grande e petrolio chiaro, gli altri in `Riquadri` o in un `Elenco`. Niente griglie di card tutte uguali.
- **Sfide**: prima l'elenco degli avversari con vinte e perse, e il totale con quelle giocate dall'altra parte; toccandone uno cambia il confronto sotto. Nel confronto chi usa l'app sta a sinistra. Il valore più alto è in bianco e la barra si divide con i colori dei due.

## Storico

- Un elenco solo per online, locale e bot, diviso per giorno, una riga per partita: V o P nel cerchio (`Esito`), avversario, risultato. Una partita vecchia si guarda e basta: «Correggi tiro» c'è solo a fine partita.

## Bot

- Volti disegnati in un cerchio (`FacciaBot`), uno per personaggio. L'anello arancio ha quattro archi: se ne accendono quanti il grado, e lo sguardo si fa più cattivo.
- In «Contro un bot» i sei di sempre restano come sono; quelli nuovi vanno nella sezione «Speciali» (scelta di Fra).
- Il Gemello è un fantasma su petrolio, con l'anello intero.
- In partita la scheda è color acciaio per tutti i bot. Il bersaglio con le sue freccette prende il posto dei tasti, alto uguale.
- Dove c'è poco spazio si scrive solo il personaggio («Il Turista»), altrove anche l'aggettivo («Il Turista Smarrito»).

## Allenamento

- Si entra dal logo in Home (`Home/Ingresso.tsx`). Regia di Fra: la freccetta sparisce, ne arriva una dal lato vista da dietro, con la croce delle alette, e si pianta dritta nel bull. Il bersaglio gira sempre più forte e si avvicina con i bordi sfocati (`Home/velocita.webp`), poi dal centro si apre il buio. Con le animazioni ridotte o lo schermo letto a voce si entra subito.
- In cima c'è «Riscaldamento», l'unico riquadro arancio, che sorteggia un minigioco. Sotto i minigiochi e poi le routine, tutti `CardAzione`. Dove c'è già un record, prende il posto della descrizione.
- Mentre si gioca l'obiettivo è la scritta più grande, nel colore di chi tira, e sul bersaglio la zona da colpire è petrolio chiaro.
- Se si tira a una cosa sola bastano pochi tasti grandi (`Allenamento/Tasti.tsx`), con i colori veri di quello spicchio. Altrimenti c'è la tastiera della partita.

## Icona dell'app

- «La caverna» (scelta di Fra): roccia `primario`, interno `sfondo`, dentro il bersaglio con i colori veri e una freccetta arancio. All'avvio si vede solo il bersaglio con la freccetta.
- Su Android la parte importante sta nei due terzi centrali di `android-icon-foreground.png`, perché ogni telefono ritaglia l'icona a modo suo. `android-icon-monochrome.png` serve per le icone a tinta unica.
- Come cambiarla: [`app/impronta/LEGGIMI.md`](../app/impronta/LEGGIMI.md).

## Pezzi pronti in `app/src/ui/`

`Schermata` e `Gruppo`, `Testata` e `Intestazione`, `Testo`, `Bottone`, `BottoneIcona`, `Collegamento`, `Fila`, `Card`, `CardAzione`, `Scelta`, `Tendina`, `Linguette`, `Campo`, `SceltaGiocatore`, `Pallino`, `Tu`, `Maglia` e `FondoMaglia`, `Dialogo`, `TastoRilievo`, `FacciaBot`.
