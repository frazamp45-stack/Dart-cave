const fs = require('fs');
const path = require('path');

// L'icona non cambia la compatibilità del codice: per lei l'impronta si calcola
// sulle copie in impronta/. Il perché è in impronta/LEGGIMI.md.
const originale = (file) => path.join(__dirname, 'impronta', file);

/** @type {import('expo/fingerprint').Config} */
module.exports = {
  fileHookTransform(sorgente, pezzo, fine) {
    if (sorgente.type !== 'file' || !sorgente.filePath.startsWith('assets/') || !fs.existsSync(originale(sorgente.filePath))) return pezzo;
    return fine ? fs.readFileSync(originale(sorgente.filePath)) : null;
  },
};
