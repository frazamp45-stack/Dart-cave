# Guida di stile

## Da Target prendiamo solo il layout

Fra ha mandato schermate di Target Dart Counter come **punto di partenza per la disposizione**, non da copiare: Dart Cave deve avere il suo stile.
Niente loro logo, nome, icone, colori o caratteri.

Idee di layout che ci piacciono:
- contenuti in **card con angoli arrotondati**, le azioni principali come **card grandi** con titolo, una riga di descrizione e un'icona;
- due card affiancate per le azioni più usate (es. Gioca / Statistiche);
- avviso in evidenza in alto se c'è una **partita non terminata**;
- statistiche con **barra vittorie/sconfitte**, numeri grandi, mini grafico, e un selettore **Mese / Anno / Sempre** con l'anno;
- **barra di navigazione in basso** con icone.

## Il nostro stile: "la caverna" (proposta, da confermare con Fra)

Il nome Dart Cave suggerisce un'atmosfera: una grotta buia illuminata da torce. Quindi:
- sfondo **grafite/pietra scura**, con un leggerissimo gradiente;
- accento caldo **ambra "torcia"** per le cose importanti;
- un secondo colore freddo **turchese "cristallo"** per contrasto;
- verde e rosso solo per vittoria/sconfitta e bust.

| Nome | Uso | Colore |
|---|---|---|
| `sfondo` | sfondo delle schermate | `#101114` |
| `superficie` | card normali | `#1B1D22` |
| `superficieAlta` | card dentro card, campi, selettori | `#262931` |
| `testo` | testo principale | `#F5F2EB` |
| `testoTenue` | testo secondario | `#9C9A94` |
| `testoSuChiaro` | testo su card ambra o chiare | `#101114` |
| `primario` | ambra "torcia": azione principale, tab attiva | `#FFB020` |
| `secondario` | turchese "cristallo": seconda azione, grafici | `#2EC4B6` |
| `verde` | vittorie, chiusure | `#3DDC84` |
| `rosso` | sconfitte, bust | `#EF4444` |

## Caratteri (proposta)

- Titoli e numeri grandi: **Barlow Condensed** (grassetto, gratuito su Google Fonts).
  `npx expo install @expo-google-fonts/barlow-condensed expo-font`
- Testo normale: **Inter** (`@expo-google-fonts/inter`) o quello di sistema.

## Da decidere con Fra

- Ti piace l'idea "caverna" (ambra + turchese su grafite)? Altrimenti dai 2–3 colori che senti tuoi.
- Logo e icona dell'app.
