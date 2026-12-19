import { Segnaposto } from '@/ui/Segnaposto';

export default function NuovaPartitaSchermata() {
  return <Segnaposto titolo="Nuova partita" compito="M5" link={[{ testo: "Inizia (prova)", href: "/gioco" }]} />;
}
