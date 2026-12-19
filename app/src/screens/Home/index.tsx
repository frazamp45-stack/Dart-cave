import { Segnaposto } from '@/ui/Segnaposto';

export default function HomeSchermata() {
  return <Segnaposto titolo="Dart Cave" compito="M3" link={[{ testo: "Nuova partita", href: "/nuova-partita" }, { testo: "Giocatori", href: "/giocatori" }, { testo: "Storico", href: "/storico" }, { testo: "Statistiche", href: "/statistiche" }, { testo: "Suoni", href: "/suoni" }, { testo: "Animazioni", href: "/anteprima-feste" }]} />;
}
