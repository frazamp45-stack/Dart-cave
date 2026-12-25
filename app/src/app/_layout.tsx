import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/barlow-condensed';
import { colori, caratteri } from '@/ui/tema';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [caricati, errore] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold });

  useEffect(() => {
    if (caricati || errore) void SplashScreen.hideAsync();
  }, [caricati, errore]);

  if (!caricati && !errore) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colori.sfondo },
          headerTintColor: colori.testo,
          headerTitleStyle: { fontFamily: caratteri.titolo, fontSize: 26 },
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colori.sfondo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'DART CAVE' }} />
        <Stack.Screen name="giocatori" options={{ title: 'GIOCATORI' }} />
        <Stack.Screen name="nuova-partita" options={{ title: 'NUOVA PARTITA' }} />
        <Stack.Screen name="gioco" options={{ title: 'PARTITA', headerBackVisible: false }} />
        <Stack.Screen name="fine-partita" options={{ title: 'FINE PARTITA', headerBackVisible: false }} />
        <Stack.Screen name="storico" options={{ title: 'STORICO' }} />
        <Stack.Screen name="statistiche" options={{ title: 'STATISTICHE' }} />
        <Stack.Screen name="aggiornamenti" options={{ title: "AGGIORNAMENTI" }} />
        <Stack.Screen name="online" options={{ title: 'ONLINE' }} />
        <Stack.Screen name="online-partita" options={{ title: 'PARTITA', headerBackVisible: false }} />
        <Stack.Screen name="wrapped" options={{ title: 'WRAPPED' }} />
      </Stack>
    </>
  );
}
