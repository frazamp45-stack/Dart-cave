import { useState } from 'react';
import type { useGruppo } from '@/online/useGruppo';
import { Bottone, Fila } from './Bottone';
import { Card } from './Card';
import { Testo } from './Testo';

/** Un amico online ha un nome simile a un giocatore di qui: si chiede una volta se è lui, così non si hanno due schede. */
export function StessaPersona({ dubbi, risolvi }: Pick<ReturnType<typeof useGruppo>, 'dubbi' | 'risolvi'>) {
  const [attesa, attendi] = useState(false);
  const [errore, segnala] = useState(false);
  const d = dubbi[0];
  if (!d) return null;
  const online = d.persona.aspetto?.nome ?? d.persona.nome;
  const rispondi = async (stessa: boolean) => {
    attendi(true);
    segnala(false);
    await risolvi(d, stessa).catch(() => segnala(true));
    attendi(false);
  };
  return (
    <Card>
      <Testo variante="sottotitolo">È la stessa persona?</Testo>
      <Testo>Il tuo amico online {online} è {d.giocatore.nome}, che gioca già su questo telefono? Se sì, le partite restano e la maglia arriva dal suo telefono.</Testo>
      <Fila>
        <Bottone testo="No, sono due" variante="neutro" affiancato disabled={attesa} onPress={() => rispondi(false)} />
        <Bottone testo="Sì, è la stessa" affiancato disabled={attesa} onPress={() => rispondi(true)} />
      </Fila>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Non sono riuscito a salvare. Riprova.</Testo>}
    </Card>
  );
}
