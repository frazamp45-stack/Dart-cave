# Formato dei dati condiviso

Il codice vero è in [`core/src/types.ts`](../core/src/types.ts): **quello comanda**. Qui c'è la spiegazione in parole semplici.

L'idea di base: **si salva ogni turno** (e, se inserite una per una, ogni freccetta). Da lì si calcolano tutte le statistiche, e online basterà inviare i turni tra i telefoni.

## Gli oggetti

- **Giocatore**: `id`, `nome`, data di creazione, colore (facoltativo), soprannome (facoltativo), voce del presentatore (`voce.nome`, `voce.inizia`), maglia (facoltativa: `disegno` e `secondo` colore), sponsor (`marchio`, `principale`, tre `altri`: chiavi di `app/src/sponsor.ts`), `trofei` (facoltativo: quelli già vinti, in un testo corto scritto da `stats/src/trofei.ts`), `mio` (solo nel giocatore di chi usa il telefono, uno al massimo: se in partita si usa il soprannome e a quale account online è collegato), `amico` (chi ha un suo account: quale, e se in partita usa il soprannome; nome, maglia e sponsor arrivano dal server), canzone di ingresso (facoltativa: `{ uri, nome }` di un file audio locale, resta solo sul telefono).
- **Freccetta**: `settore` (1–20, 25 = bull, 0 = fuori) e `moltiplicatore` (1 singolo, 2 doppio, 3 triplo). Doppio bull = 25 × 2 = 50.
- **Turno**: chi tira, punti fatti, punteggio rimasto prima, `bust`, quante freccette lanciate (1–3), le freccette (se inserite una per una), quante freccette al doppio, se ha chiuso il leg.
- **Leg**: chi inizia, lista dei turni, vincitore.
- **Set**: lista dei leg, vincitore.
- **Impostazioni partita**: 501 / 301 / 170, leg per vincere un set, set per vincere la partita, e se l'utente l'ha scelto come "al meglio di" o "primo a".
  - Si salva sempre come **"primo a"**: al meglio di 5 leg = primo a 3.
  - Partita solo a leg = `setPerPartita: 1`.
- **Giocatore della partita**: `id`, `nome` e, solo se tira il telefono, `bot` con personaggio, grado, precisione ed eventuali numeri preferiti di quel momento. Campo facoltativo: le partite vecchie restano valide.
- **Partita**: `id`, data di inizio e fine, impostazioni, giocatori in ordine di lancio (con il nome di quel momento), i set, lo stato (`in_corso`, `finita`, `abbandonata`), il vincitore, e se è `locale` o `online`.

- **Allenamento** ([`core/src/allenamento.ts`](../core/src/allenamento.ts)): minigioco, variante, giocatori, eventuali punteggi sorteggiati, i turni con le singole freccette e, se fa parte di una routine, quale e a che passo. Punti e fine non si salvano: si ricavano rigiocando le freccette. Sta in una tabella sua, separata dalle partite.

## Regole

- Le date sono testo ISO, es. `"2026-12-19T11:30:00.000Z"`. L'anno per le statistiche si ricava da `creataIl`.
- Gli `id` sono testi unici (UUID).
- Se si cambia la forma dei dati salvati si alza `VERSIONE_FORMATO`, così le partite vecchie si possono convertire.
