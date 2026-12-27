import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { conCartella, copiaSettimanale, rimanda, type StatoCopie } from '@/copie';
import { Bottone, Fila } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';

/** In Home, su Android: fa la copia della settimana e avvisa solo se manca la cartella o la copia non riesce. */
export function AvvisoCopie({ partite }: { partite: number }) {
  const [stato, imposta] = useState<StatoCopie>();
  useEffect(() => {
    if (!conCartella || !partite) return;
    let attivo = true;
    copiaSettimanale(partite).then((s) => { if (attivo) imposta(s); }).catch(() => {});
    return () => { attivo = false; };
  }, [partite]);

  if (!stato || (stato.cartella ? !stato.errore : stato.rimandata)) return null;
  return (
    <Card>
      <Testo variante="sottotitolo">{stato.errore ? 'Copia non riuscita' : 'Metti al sicuro le partite'}</Testo>
      <Testo>{stato.errore ? 'La cartella delle copie non si apre più: sceglila di nuovo.' : 'Scegli una cartella: l’app ci salva una copia alla settimana e tiene le ultime due.'}</Testo>
      <Fila>
        <Link href="/copie" asChild><Bottone testo="Scegli" icona="folder" variante="neutro" affiancato /></Link>
        {!stato.errore && <Bottone testo="Non ora" variante="neutro" affiancato onPress={() => void rimanda().then(imposta)} />}
      </Fila>
    </Card>
  );
}
