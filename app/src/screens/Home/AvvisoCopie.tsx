import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { conCartella, copiaSettimanale, rimanda, type StatoCopie } from '@/copie';
import { Bottone, Fila } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Testo } from '@/ui/Testo';

const data = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });

/** Quando si apre la Home, su Android, fa la copia della settimana se è ora. `partite` manca finché non sono lette. */
export function useCopie(partite?: number) {
  const [stato, imposta] = useState<StatoCopie>();
  useEffect(() => {
    if (!conCartella || partite === undefined) return;
    let attivo = true;
    copiaSettimanale(partite).then((s) => { if (attivo) imposta(s); }).catch(() => {});
    return () => { attivo = false; };
  }, [partite]);
  return { stato, nonOra: () => void rimanda().then(imposta) };
}

/** In alto in Home solo la prima volta: scelta la cartella non torna più, resta la voce in basso. */
export function SceltaCartella({ stato, nonOra }: ReturnType<typeof useCopie>) {
  if (!stato || stato.cartella || stato.rimandata) return null;
  return (
    <Card>
      <Testo variante="sottotitolo">Metti al sicuro le partite</Testo>
      <Testo>Scegli una cartella: l’app ci salva una copia alla settimana e tiene le ultime due.</Testo>
      <Fila>
        <Link href="/copie" asChild><Bottone testo="Scegli" accessibilityLabel="Scegli la cartella" icona="folder" variante="neutro" affiancato /></Link>
        <Bottone testo="Non ora" variante="neutro" affiancato onPress={nonOra} />
      </Fila>
    </Card>
  );
}

/** L'ultima voce della Home. Dice da sola se la copia è andata o se la cartella va scelta di nuovo. */
export function VoceCopie({ stato }: { stato?: StatoCopie }) {
  const descrizione = stato?.errore ? 'Copia non riuscita: scegli di nuovo la cartella'
    : stato?.cartella && stato.ultima ? `Ultima copia: ${data.format(new Date(stato.ultima))}` : 'Salva e recupera le partite';
  return (
    <Link href="/copie" asChild>
      <CardAzione titolo="Copia di sicurezza" descrizione={descrizione} icona="shield" />
    </Link>
  );
}
