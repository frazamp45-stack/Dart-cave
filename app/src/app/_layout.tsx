import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from '@expo-google-fonts/inter/useFonts';
import { testataRotta } from '@/ui/Testata';
import { colori } from '@/ui/tema';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [caricati, errore] = useFonts({ BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, Inter_400Regular, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (caricati || errore) void SplashScreen.hideAsync();
  }, [caricati, errore]);

  if (!caricati && !errore) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          header: testataRotta,
          contentStyle: { backgroundColor: colori.sfondo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Dart Cave', headerShown: false }} />
        <Stack.Screen name="giocatori" options={{ title: 'Giocatori' }} />
        <Stack.Screen name="nuova-partita" options={{ title: 'Nuova partita' }} />
        <Stack.Screen name="gioco" options={{ title: 'Partita' }} />
        <Stack.Screen name="fine-partita" options={{ title: 'Fine partita' }} />
        <Stack.Screen name="storico" options={{ title: 'Storico' }} />
        <Stack.Screen name="statistiche" options={{ title: 'Statistiche' }} />
        <Stack.Screen name="aggiornamenti" options={{ title: 'Aggiornamenti' }} />
        <Stack.Screen name="online" options={{ title: 'Online' }} />
        <Stack.Screen name="online-partita" options={{ title: 'Partita' }} />
        <Stack.Screen name="suoni" options={{ title: 'Suoni' }} />
        <Stack.Screen name="anteprima-feste" options={{ title: 'Animazioni' }} />
        <Stack.Screen name="wrapped" options={{ title: 'Wrapped' }} />
      </Stack>
    </>
  );
}
