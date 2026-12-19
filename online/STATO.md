# online/ — Multiplayer a distanza

**Responsabile:** Amico di Fra (con ChatGPT)

## Cosa fa
- account e login
- lista amici
- partite a distanza in tempo reale: ognuno inserisce i suoi punti, l'altro li vede subito
- copia delle partite sul server, così le statistiche non si perdono cambiando telefono

Tecnologia proposta: **Supabase** (database + tempo reale, gratuito per iniziare).

## Come si collega al resto
- Usa i tipi e le regole di `core/` (non riscriverle)
- Invia e riceve i dati nel formato di `docs/FORMATO-DATI.md`
- Le schermate online si aggiungono dentro `app/` d'accordo con Claude

## ✅ Fatto
- (niente ancora)

## 📋 Da fare
- Creare il progetto Supabase
- Login
- Amici
- Partita online in tempo reale
- Sincronizzazione delle partite
