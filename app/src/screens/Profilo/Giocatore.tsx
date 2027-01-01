import { useLocalSearchParams } from 'expo-router';
import { useGruppo } from '@/online/useGruppo';
import { idDi } from '@/profilo';
import { elencoGiocatori } from '@/storage';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { useArchivio } from '@/ui/useArchivio';
import { ProfiloAltro } from './ProfiloAltro';

/** Il profilo di un giocatore aperto da fuori: da un trofeo o dagli amici in Online. `id` può essere quello dell'account. */
export default function GiocatoreSchermata() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { dati, stato, aggiorna } = useArchivio(elencoGiocatori);
  useGruppo(aggiorna);
  const g = dati?.find((x) => idDi(x).includes(id));
  if (!g) return <Schermata>{dati ? <Testo colore="testoTenue">Questo profilo non è ancora arrivato sul telefono.</Testo> : stato}</Schermata>;
  return <ProfiloAltro g={g} />;
}
