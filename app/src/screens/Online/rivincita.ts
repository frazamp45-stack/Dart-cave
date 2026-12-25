import type { Stanza } from '../../../../online/gioco';
import type { Amico } from '@/online/client';

export function rivincita(origine: Stanza, utente: string, amici: Amico[], attive: Stanza[]) {
  if (origine.fase !== 'finita' || !origine.partita) return null;
  if (utente !== origine.host && utente !== origine.ospite) return null;
  const amico = origine.host === utente ? origine.ospite : origine.host;
  const coppia = (a: string, b: string) =>
    (a === utente && b === amico) || (a === amico && b === utente);
  const presente = attive.find(s => (s.fase === 'invito' || s.fase === 'in_corso') && coppia(s.host, s.ospite));
  if (presente) return { tipo: 'stanza', stanza: presente } as const;

  const contatto = amici.find(a => a.accettata && coppia(a.da, a.a));
  if (!contatto) return null;
  return {
    tipo: 'invito',
    nome: contatto.nome,
    parametri: { amico, punteggio: origine.punti, numero_leg: origine.leg, numero_set: origine.set_vittoria },
  } as const;
}
