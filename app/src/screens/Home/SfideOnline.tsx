import { router } from 'expo-router';
import { useAzioni } from '@/online/useAzioni';
import { useSessione } from '@/online/useSessione';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { SchedaStanza } from '../Online/SchedaStanza';

/** Gli inviti ricevuti e le sfide online aperte, appena arrivano. Senza account non c'è niente. */
export function SfideOnline() {
  const sessione = useSessione();
  return sessione ? <Elenco key={sessione.user.id} utente={sessione.user.id} /> : null;
}

function Elenco({ utente }: { utente: string }) {
  const { dati, errore, aggiorna } = useSincronizzazione('');
  const { attesa, avviso, esegui } = useAzioni(aggiorna);
  // Gli inviti mandati da me restano in Online: qui solo quello che aspetta me.
  const stanze = (dati?.stanze ?? []).filter((s) => s.fase === 'in_corso' || (s.fase === 'invito' && s.ospite === utente))
    .sort((a, b) => Number(b.fase === 'invito') - Number(a.fase === 'invito'));
  if (!stanze.length) return null;
  return (
    <Gruppo titolo="Sfide online">
      {!!avviso && <Testo accessibilityRole="alert" colore="pericolo">{avviso}</Testo>}
      {stanze.map((s) => (
        <SchedaStanza key={s.id} stanza={s} utente={utente} amici={dati!.amici} occupato={attesa || errore} esegui={esegui}
          entra={(id) => router.push({ pathname: '/online-partita', params: { id } })} />
      ))}
    </Gruppo>
  );
}
