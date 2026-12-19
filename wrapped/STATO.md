# wrapped/ — Riepilogo di fine anno

**Responsabile:** Claude

## Cosa fa
Un riepilogo animato stile "Spotify Wrapped" da guardare a fine anno:
- numeri dell'anno (partite, freccette, 180, media...)
- traguardi raggiunti
- punti forti e punti deboli (es. doppio preferito, doppio "maledetto")
- paragoni divertenti con i professionisti e curiosità

## ✅ Fatto
- Calcoli in `stats/src/wrapped.ts` (`wrapped(partite, giocatoreId, anno)`): partite e vittorie, filotto migliore, freccette (metri in fila e in volo), media e confronto con l'anno prima, mese d'oro, 180 e primo 180, chiusura migliore, % chiusura, doppio preferito, Big Fish, rivale e bestia nera, serata più lunga.
- Schermata `/wrapped` (app/src/screens/Wrapped): si sceglie giocatore e anno, le pagine scorrono come storie (tocco a destra avanti, a sinistra indietro, ✕ chiude) e finisce con un riepilogo. "Guarda un esempio" usa partite inventate.

## 📋 Da fare
- Rivedere le pagine con Fra
- Dati dei professionisti per i paragoni
- Schermate animate
