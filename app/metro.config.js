// Configurazione di Metro: quella di Expo, più i file .wasm che servono
// a expo-sqlite per funzionare anche nella versione web dell'app.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');

module.exports = config;
