import { useState } from 'react';
import { freccetteAlDoppioPossibili } from '@dartcave/core';
import { Bottone, Fila } from '@/ui/Bottone';
import { Dialogo } from '@/ui/Dialogo';

export interface RispostaChiusura {
  freccetteLanciate?: 1 | 2 | 3;
  freccetteAlDoppio: number;
}

interface Props {
  /** Punteggio rimasto prima del turno e totale inserito. Se sono uguali il turno chiude il leg. */
  prima: number;
  punteggio: number;
  /** Minimo di freccette per quella chiusura. */
  minimo: 1 | 2 | 3;
  onRisposta: (r: RispostaChiusura) => void;
  onChiudi: () => void;
}

/**
 * Dopo un turno inserito come totale vicino alla chiusura, chiede quante
 * freccette sono andate al doppio (serve per la % di chiusura).
 */
export function DomandaChiusura({ prima, punteggio, minimo, onRisposta, onChiudi }: Props) {
  const chiude = prima === punteggio;
  const [lanciate, setLanciate] = useState<1 | 2 | 3 | undefined>(chiude && minimo === 3 ? 3 : undefined);
  const chiediLanciate = chiude && minimo < 3 && lanciate === undefined;
  // Solo le risposte possibili: chiudendo 120 è sempre 1.
  const { min, max } = freccetteAlDoppioPossibili(prima, punteggio, lanciate ?? 3);
  /** Se la risposta può essere una sola non si chiede. */
  const chiusaCon = (n: 1 | 2 | 3) => {
    const p = freccetteAlDoppioPossibili(prima, punteggio, n);
    if (p.min === p.max) onRisposta({ freccetteLanciate: n, freccetteAlDoppio: p.min });
    else setLanciate(n);
  };
  return (
    <Dialogo titolo={chiediLanciate ? 'Con quale freccetta hai chiuso?' : 'Quante freccette al doppio?'} onChiudi={onChiudi}>
      <Fila>
        {chiediLanciate
          ? ([1, 2, 3] as const).filter((n) => n >= minimo).map((n) => <Bottone key={n} testo={`${n}ª`} affiancato onPress={() => chiusaCon(n)} />)
          : [0, 1, 2, 3].filter((n) => n >= min && n <= max).map((n) => (
            <Bottone key={n} testo={String(n)} affiancato
              onPress={() => onRisposta({ freccetteLanciate: chiude ? lanciate ?? 3 : undefined, freccetteAlDoppio: n })} />
          ))}
      </Fila>
      <Bottone testo="Indietro" variante="neutro" onPress={onChiudi} />
    </Dialogo>
  );
}
