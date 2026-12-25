# Guida di stile

Lo stile è deciso con Fra (25 dicembre 2026): forma **Morbida**, palette **Brace**. Vale per ogni schermata, anche quelle nuove.
Colori, caratteri, spazi e misure stanno solo in [`app/src/ui/tema.ts`](../app/src/ui/tema.ts): nelle schermate non si scrivono numeri o colori a mano.

## Regole

1. **Una sola azione principale** per schermata, piena del colore principale e ferma in basso (`Schermata azioni={…}`). Le altre sono neutre, affiancate sotto.
2. **Niente parole tutte in maiuscolo.** Fa eccezione il marchio DART CAVE in Home.
3. **Stessa testata ovunque** (`Testata`, `Intestazione`): freccia a sinistra, titolo al centro, eventuale riga piccola sotto.
4. **Il colore di un giocatore è solo suo**: scheda, nome, turno, vittoria. Non si usa per i tasti dell'app.
5. **Cancellare** è sempre scritto in rosso chiaro, chiede conferma in una finestra e lì il tasto pieno è quello che non cancella.
6. I numeri hanno la **virgola** (`ui/numeri.ts`). Un dato che manca è «–».

## Colori

| Nome | Uso | Colore |
|---|---|---|
| `sfondo` | sfondo, sempre piatto | `#0F0C0A` |
| `superficie` | card | `#1D1916` |
| `superficieAlta` | tasti neutri, campi, scelte | `#2D2722` |
| `linea` | separatori | `#3F3730` |
| `testo` · `testoTenue` | testo · etichette e note | `#F7F3EC` · `#B3ABA4` |
| `primario` | arancio bruciato: andare avanti | `#CC4400` |
| `primarioVivo` | lo stesso, per testi e icone sullo sfondo | `#FF6A1F` |
| `secondario` | petrolio: scelta attiva e statistiche | `#0B7A88` |
| `secondarioVivo` | lo stesso, per testi, bordi e grafici | `#35BFD0` |
| `online` | giocare a distanza: «Sfida online» in Home | `#0A7A3C` |
| `bot` | il giocatore tirato dal telefono | `#5F6B78` |
| `verde` · `rosso` | vittoria · sconfitta e bust | `#35C978` · `#D3122F` |
| `pericolo` | cancellare, errori | `#FF7A7A` |

- Giocatori: arancio, blu, oro, turchese, viola, verde, fucsia (`coloriGiocatori`). Sullo sfondo scuro si schiariscono con `suScuro`, sopra il loro colore si scrive con `testoSu`. I profili creati prima della 1.2.0 passano da soli alla stessa tinta, più intensa (`coloreAttuale`).
- Il bersaglio ha sempre i colori veri: nero, crema, rosso e verde (`bersaglio`).
- Le animazioni (`Gioco/Festa.tsx`) usano gli stessi colori e caratteri: colore del giocatore e crema, niente oro. Tempi, scala e movimenti sono quelli approvati da Fra.

## Testi

Tutti con `Testo`. **Archivo** per leggere e per i tasti, **Anton** per titoli e numeri (scelti da Fra). Sono dentro l'app, quindi uguali su Samsung e iPhone. Il peso sta nel nome del carattere: niente `fontWeight`.

| Variante | Grandezza | Uso |
|---|---|---|
| `punteggio` | 78 | punti rimasti |
| `enorme` | 54 | marchio, vincitore |
| `titolo` | 25 | testata, numeri medi |
| `sottotitolo` | 20 | titoli delle card |
| `corpo` · `bottone` | 16 | testo · tasti |
| `nota` · `etichetta` | 14 | descrizioni · nome di un gruppo |

## Spazi e forme

- Margine dello schermo 16. Distanze: **8** dentro un gruppo (`Gruppo`), **16** tra le card, **24** tra le sezioni.
- Tasti, campi e scelte alti 52 con angoli 26. Card con angoli 20 e senza bordo.
- **Tasti dei numeri** (`TastoRilievo`): in rilievo, crema e nero alternati partendo dall'1 crema. Con Doppio o Triplo prendono il colore degli anelli: verde i crema, rosso i neri. Si abbassano quando si premono.

## Pezzi pronti in `app/src/ui/`

`Schermata` e `Gruppo`, `Testata` e `Intestazione`, `Testo`, `Bottone`, `BottoneIcona`, `Collegamento`, `Fila`, `Card`, `CardAzione`, `Scelta`, `Campo`, `SceltaGiocatore`, `Pallino`, `Dialogo`, `TastoRilievo`, `FacciaBot`.

## Da decidere con Fra

- Icona dell'app (6.4).
