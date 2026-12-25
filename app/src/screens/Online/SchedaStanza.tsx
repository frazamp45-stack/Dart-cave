import { View } from 'react-native';
import type { Stanza } from '../../../../online/gioco';
import { invia, operazione, type Amico } from '@/online/client';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { rivincita } from './rivincita';

type Comune = {
  utente: string;
  amici: Amico[];
  occupato: boolean;
  esegui: (azione: () => Promise<void>) => Promise<boolean>;
  entra: (id: string) => void;
};

/** Un invito o una partita in corso, con quello che si può fare. */
export function SchedaStanza({ stanza: s, utente, amici, occupato, esegui, entra }: Comune & { stanza: Stanza }) {
  const mio = s.host === utente;
  const id = mio ? s.ospite : s.host;
  const rivale = s.partita?.giocatori.find((g) => g.id === id)?.nome ?? amici.find((a) => a.da === id || a.a === id)?.nome;
  return (
    <Card>
      <Testo variante="sottotitolo">{rivale} · {s.punti}</Testo>
      <Testo>Primo a {s.leg} leg · {s.set_vittoria} set</Testo>
      {s.fase === 'invito' ? <>
        {mio ? <Testo>In attesa di risposta</Testo> :
          <Bottone testo="Accetta sfida" disabled={occupato} onPress={async () => {
            if (await esegui(() => invia({ id: s.id, revisione: s.revisione, azione: 'accetta' }))) entra(s.id);
          }} />}
        <Bottone testo={mio ? 'Annulla invito' : 'Rifiuta'} variante="neutro" disabled={occupato}
          onPress={() => esegui(() => invia({ id: s.id, revisione: s.revisione, azione: 'lascia' }))} />
      </> : <Bottone testo="Entra in partita" icona="play" onPress={() => entra(s.id)} />}
    </Card>
  );
}

/** Dopo una sfida finita: nuovo invito con lo stesso formato, o la stanza che c'è già. */
export function AzioneRivincita({ fine, attive, ...comune }: Comune & { fine: Stanza; attive: Stanza[] }) {
  const proposta = rivincita(fine, comune.utente, comune.amici, attive);
  if (!proposta) return null;
  if (proposta.tipo === 'stanza') return <SchedaStanza {...comune} stanza={proposta.stanza} />;
  return (
    <Card>
      <Testo variante="sottotitolo">Rivincita con {proposta.nome}</Testo>
      <Testo>{fine.punti} · Primo a {fine.leg} leg e {fine.set_vittoria} set · Inizi tu</Testo>
      <View style={{ marginTop: spazi.s }}>
        <Bottone testo="Invita alla rivincita" disabled={comune.occupato}
          onPress={() => comune.esegui(() => operazione('dc_invita', proposta.parametri))} />
      </View>
    </Card>
  );
}
