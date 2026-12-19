import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colori } from '@/ui/tema';

export default function Layout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colori.sfondo },
          headerTintColor: colori.testo,
          contentStyle: { backgroundColor: colori.sfondo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Dart Cave' }} />
        <Stack.Screen name="giocatori" options={{ title: 'Giocatori' }} />
        <Stack.Screen name="nuova-partita" options={{ title: 'Nuova partita' }} />
        <Stack.Screen name="gioco" options={{ title: 'Partita', headerBackVisible: false }} />
        <Stack.Screen name="fine-partita" options={{ title: 'Fine partita', headerBackVisible: false }} />
        <Stack.Screen name="storico" options={{ title: 'Storico' }} />
        <Stack.Screen name="statistiche" options={{ title: 'Statistiche' }} />
      </Stack>
    </>
  );
}
