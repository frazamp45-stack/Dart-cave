import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import type { Freccetta } from '@dartcave/core';
import { client } from './client';
import { leggiTiri, type TiriInDiretta } from './diretta';

/**
 * Le freccette dell'avversario mentre le segna. Passano da un canale Realtime
 * della sfida, da telefono a telefono: il server non le salva e il turno vale
 * solo quando si invia. Chi ha una versione vecchia o segna il totale non manda
 * niente, e qui resta un elenco vuoto.
 */
export function useTiriInDiretta(stanza: string, revisione: number, mie: Freccetta[]): Freccetta[] {
  const [suoi, mostra] = useState<TiriInDiretta | null>(null);
  const canale = useRef<RealtimeChannel | null>(null);
  const miei = useRef<TiriInDiretta>({ revisione, freccette: mie });
  const contenuto = JSON.stringify(mie);

  useEffect(() => {
    const c = client!.channel('sfida-' + stanza);
    const manda = () => trasmetti(c, 'tiri', miei.current);
    c.on('broadcast', { event: 'tiri' }, ({ payload }) => {
      const letti = leggiTiri(payload);
      if (letti) mostra(letti);
    })
      // Chi entra a turno iniziato, o torna dopo aver perso la rete, chiede a che punto è l'altro.
      .on('broadcast', { event: 'chiedi' }, manda)
      .subscribe((stato) => {
        if (stato !== 'SUBSCRIBED') return;
        manda();
        trasmetti(c, 'chiedi', {});
      });
    canale.current = c;
    return () => {
      canale.current = null;
      void client!.removeChannel(c);
    };
  }, [stanza]);

  useEffect(() => {
    const freccette = JSON.parse(contenuto) as Freccetta[];
    const niente = freccette.length === 0 && (miei.current.revisione !== revisione || miei.current.freccette.length === 0);
    miei.current = { revisione, freccette };
    // Il turno nuovo comincia vuoto anche di là: non serve dirlo.
    if (!niente && canale.current) trasmetti(canale.current, 'tiri', miei.current);
  }, [revisione, contenuto]);

  return suoi?.revisione === revisione ? suoi.freccette : NESSUNA;
}

const NESSUNA: Freccetta[] = [];

/** Se non arriva pazienza: il turno si vede comunque quando si invia. */
function trasmetti(canale: RealtimeChannel, event: string, payload: object) {
  if (canale.state === 'joined') canale.send({ type: 'broadcast', event, payload }).catch(() => {});
}
