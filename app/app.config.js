module.exports = ({ config }) => {
  const progetto = process.env.DART_EAS_PROJECT_ID || config.extra?.eas?.projectId;
  if (!progetto) return { ...config, updates: { enabled: false } };
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(progetto)) {
    throw new Error('DART_EAS_PROJECT_ID deve essere il Project ID del progetto Expo.');
  }
  const canale = process.env.DART_UPDATE_CHANNEL || 'test';
  if (!['test', 'stable'].includes(canale)) throw new Error('Canale OTA non valido.');

  return {
    ...config,
    owner: process.env.DART_EAS_OWNER || config.owner,
    extra: { ...config.extra, eas: { ...config.extra?.eas, projectId: progetto } },
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      enabled: true,
      url: 'https://u.expo.dev/' + progetto,
      requestHeaders: { 'expo-channel-name': canale },
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
    },
  };
};
