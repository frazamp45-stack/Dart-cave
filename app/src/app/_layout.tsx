import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { useFonts } from '@expo-google-fonts/archivo/useFonts';
import { AvvisoTrofeo } from '@/screens/Trofei/Avviso';
import { testataRotta } from '@/ui/Testata';
import { colori } from '@/ui/tema';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const [caricati, errore] = useFonts({ Anton_400Regular, Archivo_400Regular, Archivo_600SemiBold, Archivo_700Bold });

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
        <Stack.Screen name="profilo" options={{ title: 'Profilo' }} />
        <Stack.Screen name="sfida-locale" options={{ title: 'Sfida locale' }} />
        <Stack.Screen name="nuova-partita" options={{ title: 'Contro uno sfidante' }} />
        <Stack.Screen name="sfida-bot" options={{ title: 'Contro un bot' }} />
        <Stack.Screen name="gioco" options={{ title: 'Partita' }} />
        <Stack.Screen name="fine-partita" options={{ title: 'Fine partita' }} />
        <Stack.Screen name="allenamento" options={{ title: 'Allenamento', animation: 'fade' }} />
        <Stack.Screen name="allenamento-prepara" options={{ title: 'Allenamento' }} />
        <Stack.Screen name="allenamento-gioco" options={{ title: 'Allenamento' }} />
        <Stack.Screen name="allenamento-fine" options={{ title: 'Com’è andata' }} />
        <Stack.Screen name="storico" options={{ title: 'Storico' }} />
        <Stack.Screen name="partita" options={{ title: 'Partita' }} />
        <Stack.Screen name="statistiche" options={{ title: 'Statistiche' }} />
        <Stack.Screen name="classifica" options={{ title: 'Classifica' }} />
        <Stack.Screen name="statistiche-giocatore" options={{ title: 'Statistiche' }} />
        <Stack.Screen name="trofei" options={{ title: 'Trofei' }} />
        <Stack.Screen name="trofeo" options={{ title: 'Trofeo' }} />
        <Stack.Screen name="giocatore" options={{ title: 'Profilo' }} />
        <Stack.Screen name="copie" options={{ title: 'Copia di sicurezza' }} />
        <Stack.Screen name="aggiornamenti" options={{ title: 'Aggiornamenti' }} />
        <Stack.Screen name="online" options={{ title: 'Online' }} />
        <Stack.Screen name="online-partita" options={{ title: 'Partita' }} />
        <Stack.Screen name="suoni" options={{ title: 'Suoni' }} />
        <Stack.Screen name="anteprima-feste" options={{ title: 'Animazioni' }} />
        <Stack.Screen name="wrapped" options={{ title: 'Wrapped' }} />
      </Stack>
      <AvvisoTrofeo />
    </>
  );
}
