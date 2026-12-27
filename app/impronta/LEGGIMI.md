# Impronta delle build

Copie delle immagini provvisorie di Expo che erano dentro le prime build installate sui telefoni. **Non sono usate dall'app.**

L'impronta (fingerprint) decide quali app ricevono gli aggiornamenti OTA e cambia anche se si tocca solo l'icona. Un'icona diversa però non rende il codice incompatibile. Per questo `fingerprint.config.js` calcola l'impronta su queste copie: si può cambiare l'icona senza lasciare senza aggiornamenti chi ha l'app vecchia.

- Per cambiare l'icona si sostituiscono i file in `assets/`, con gli stessi nomi. Questi restano fermi.
- L'icona nuova arriva solo con un APK o un IPA nuovo.
- La cartella si può togliere quando si fa una build nuova per tutti per altri motivi, ad esempio un nuovo SDK di Expo.
