# stats/ — Statistiche

**Responsabile:** Claude

## Cosa fa
Calcola le statistiche a partire dalle freccette salvate, **totali** e **per anno**:
- media a 3 freccette, media prime 9
- percentuale di chiusura sui doppi (e per singolo doppio)
- 180, 140+, 100+
- chiusura più alta, leg più corto (numero di freccette)
- partite e leg vinti/persi, statistiche contro ogni amico

## ✅ Fatto
- Riepilogo di una partita (`riepilogoPartita`): media, freccette, leg e set, turno e chiusura migliore, 180, % chiusura
- **C5** Statistiche di un giocatore (`statisticheGiocatore(partite, giocatoreId, filtro)`):
  partite e leg vinti/persi, % vittorie, media 3 freccette, media prime 9, % chiusura, 180 / 140+ / 100+,
  chiusure da 100+, chiusura e turno migliore, leg più corto, freccette totali, chiusure per doppio
  - filtro per **anno**, tipo di partita (501/301/170) e **avversario**
- `anniGiocati` (per il selettore dell'anno) e `bilancioAvversari` (testa a testa con ogni amico)

- Filtro anche per intervallo di date (`da`, `a`)
- **Andamento** per mese o settimana (`andamento`), per i grafici
- **Classifica** tra giocatori per categoria (`classifica`): media, prime 9, 180, % chiusura, chiusura migliore, partite vinte, % vittorie; con minimo di partite e parità
- **Settimane in testa** (`settimaneInTesta`): ogni settimana chi è primo nelle ultime N settimane (default 4)

## 📋 Da fare
- Statistiche in più dalla lista di Fra (F3)
- Calcoli del Wrapped
