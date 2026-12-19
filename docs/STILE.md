# Guida di stile

Ispirazione: le schermate di Target Dart Counter che piacciono a Fra (Home, Gioca in locale, Gioca online, Statistiche).
**Prendiamo lo stile, non il marchio**: niente loro logo, nome o icone. Dart Cave ha la sua identità.

## Atmosfera

- Sfondo **scuro verde-nero**, quasi nero.
- Contenuti dentro **card con angoli molto arrotondati** (circa 20 px).
- Le azioni principali sono **card grandi colorate** (arancio-rosso, arancio, verde, viola), con titolo grande, una riga di descrizione e un'icona a destra.
- Titoli **maiuscoli in carattere condensato** (stretto e alto), testi normali in un carattere pulito.
- Numeri delle statistiche **grandi e condensati**, con colori per dire bene/male (verde vittorie, rosso sconfitte, arancio valori in evidenza).
- Barra di navigazione **in basso** con icone, quella attiva con una lineetta arancio sopra.

## Colori

| Nome | Uso | Colore |
|---|---|---|
| `sfondo` | sfondo delle schermate | `#121815` |
| `superficie` | card normali | `#1E2823` |
| `superficieAlta` | card dentro card, campi, selettori | `#2A3530` |
| `testo` | testo principale | `#FFFFFF` |
| `testoTenue` | testo secondario | `#9AA59F` |
| `primario` | card principale, accenti, tab attiva | `#F4512C` |
| `arancio` | seconda card, valori in evidenza | `#F7931E` |
| `verde` | vittorie, card "positive" | `#2BCB7A` |
| `rosso` | sconfitte, bust | `#C8192E` |
| `viola` | card speciali (es. Wrapped) | `#A95CE0` |
| `chiaro` | avvisi su sfondo bianco (es. "partite non terminate") | `#FFFFFF` su testo `#121815` |

Sulle card arancio e verde il testo è scuro (`#121815`), sulle card arancio-rosso è bianco.

## Caratteri

- Titoli e numeri grandi: **Anton** oppure **Bebas Neue** (gratuiti, Google Fonts), sempre MAIUSCOLO.
  Si installano con `npx expo install @expo-google-fonts/anton expo-font`.
- Testo normale: **Inter** (`@expo-google-fonts/inter`) o il carattere di sistema.

## Schermate (idee)

- **Home**: in alto nome giocatore e media; due card grandi affiancate "GIOCA" (arancio-rosso) e "STATISTICHE" (arancio); sotto una card scura "IL TUO 2026" per il Wrapped; avviso bianco "Partita non terminata" se ce n'è una in sospeso.
- **Statistiche**: filtri a pillola in alto (es. "501", "DOUBLE OUT"), barra vittorie/sconfitte verde-rossa, card con media a 3 freccette e mini grafico a barre, selettore in basso **Mese / Anno / Sempre** con l'anno e le frecce.
- **Online** (più avanti): riquadro amici online, card colorate per le modalità.
