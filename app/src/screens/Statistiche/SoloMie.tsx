import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';

/** Temporanea: con il server vecchio arrivano solo le sfide di chi usa l'app. */
export function SoloMie() {
  return (
    <Card>
      <Testo variante="sottotitolo">Solo le tue sfide</Testo>
      <Testo colore="testoTenue">Quelle tra i tuoi amici compaiono quando il server viene aggiornato.</Testo>
    </Card>
  );
}
