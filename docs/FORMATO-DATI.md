# Formato dei dati condiviso

> Bozza: verrà definita nel dettaglio al passo 1 (motore di gioco), insieme al codice in `core/`.

L'idea di base: **ogni freccetta viene salvata**. Da lì si calcolano tutte le statistiche, e online basta inviare le freccette tra i telefoni.

Oggetti principali (nomi provvisori):

- **Giocatore**: id, nome
- **Impostazioni partita**: punteggio di partenza (501/301/170), set da vincere, leg per set
- **Partita**: id, data, impostazioni, giocatori, lista dei leg, vincitore
- **Leg**: chi inizia, lista dei turni, vincitore
- **Turno**: giocatore, fino a 3 freccette, punteggio totale, bust sì/no
- **Freccetta**: settore (1–20, 25 bull) e moltiplicatore (singolo, doppio, triplo), oppure fuori
