import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import { client } from '@/online/client';
import { useSessione } from '@/online/useSessione';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { colori } from '@/ui/tema';

/** Mostra i numeri online a chi è entrato; agli altri dice come entrare. */
export function Accesso({ titolo, children }: { titolo: string; children: (utente: string) => ReactNode }) {
  const sessione = useSessione();
  if (client && sessione === undefined) return <ActivityIndicator color={colori.primarioVivo} />;
  if (sessione) return children(sessione.user.id);
  return (
    <Card>
      <Testo variante="sottotitolo">{titolo}</Testo>
      <Testo colore="testoTenue">Entra con il tuo account online per vedere le sfide e i numeri di tutti.</Testo>
      <Link href="/online" asChild><Bottone testo="Vai a Online" icona="wifi" /></Link>
    </Card>
  );
}
