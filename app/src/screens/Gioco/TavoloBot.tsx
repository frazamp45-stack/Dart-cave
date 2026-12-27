import { useEffect, useState, type ComponentProps } from 'react';
import { registraTurno, statoPartita, type GiocatorePartita } from '@dartcave/core';
import { turniPartita } from '@dartcave/stats';
import type { Punto } from '@/bot/motore';
import { botDiTurno, haTiriDaAnnullare, tiroDelBot } from '@/bot/partita';
import { suScuro } from '@/ui/tema';
import { useSuonoTasto } from './effetti';
import { DURATE, livelloFesta } from './Festa';
import { Tavolo } from './Tavolo';
import { TiriBot } from './TiriBot';
import { turnoCompleto } from './turnoCompleto';

/** I tempi del bot, in millisecondi. Toccando il bersaglio finisce il turno in fretta. */
const TEMPI = {
  normale: { primo: 900, tiro: 900, fine: 1100 },
  svelto: { primo: 120, tiro: 120, fine: 450 },
};

type Props = Omit<ComponentProps<typeof Tavolo>, 'mioId' | 'attesa'> & {
  bot: GiocatorePartita;
  /** Il bot aspetta: c'è una finestra aperta o si sta scegliendo chi inizia. */
  fermo: boolean;
};

/** Il tavolo contro un bot: quando tocca a lui tira da solo, una freccetta alla volta. */
export function TavoloBot({ bot, fermo, ...tavolo }: Props) {
  const { partita, freccette, onFreccette, onTurno, onAnnullaTurno, coloreDi } = tavolo;
  const [punti, setPunti] = useState<Punto[]>([]);
  const [svelto, setSvelto] = useState(false);
  const colpo = useSuonoTasto();
  const tocca = !fermo && !!botDiTurno(partita);
  const prima = statoPartita(partita).punteggi.find((p) => p.giocatoreId === bot.id)!.rimanente;

  useEffect(() => {
    if (!tocca) return;
    const completo = turnoCompleto(freccette, prima);
    const tempi = TEMPI[svelto ? 'svelto' : 'normale'];
    let pausa = completo ? tempi.fine : freccette.length ? tempi.tiro : tempi.primo;
    if (!freccette.length) {
      // Prima si lascia finire la festa o l'avviso del turno appena fatto.
      const ultimo = turniPartita(partita).at(-1);
      const festa = ultimo && !ultimo.bust ? livelloFesta(ultimo.punteggio, ultimo.chiusura) : null;
      if (festa) pausa += DURATE[festa];
      else if (ultimo?.bust || ultimo?.chiusura) pausa += 1000;
    }
    const attesa = setTimeout(() => {
      if (completo) {
        const input = { tipo: 'freccette' as const, freccette };
        setPunti([]);
        setSvelto(false);
        return onTurno(input, registraTurno(partita, input));
      }
      const { freccetta, punto } = tiroDelBot(partita, bot, freccette);
      colpo();
      setPunti((p) => [...p.slice(0, freccette.length), punto]);
      onFreccette([...freccette, freccetta]);
    }, pausa);
    return () => clearTimeout(attesa);
    // Solo quando cambia qualcosa sul tavolo: le funzioni sono nuove a ogni disegno.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tocca, partita, freccette, svelto]);

  return (
    <Tavolo
      {...tavolo}
      mioId={partita.giocatori.find((g) => !g.bot)!.id}
      onAnnullaTurno={haTiriDaAnnullare(partita) ? onAnnullaTurno : undefined}
      attesa={(massima) => (
        <TiriBot chi={bot} colore={suScuro(coloreDi(bot.id))} freccette={freccette} rimanente={prima} punti={punti} massima={massima} onSvelto={() => setSvelto(true)} />
      )}
    />
  );
}
