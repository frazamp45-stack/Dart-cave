import { eChiudibile, etichettaFreccetta, minimoFreccettePerChiudere, statoPartita, suggerisciChiusura } from '@dartcave/core';
import { riepilogoPartita, turniPartita } from '@dartcave/stats';
import { useState } from 'react';
import { View } from 'react-native';
import type { Comando, Stanza } from '../../../../online/gioco';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { Campo } from './Campo';

type Props = { stanza: Stanza; utente: string; disabilitato: boolean; invio: (c: Comando) => void };

export function Duello({ stanza, utente, disabilitato, invio }: Props) {
  const [valore, digita] = useState('');
  const [frecce, scegli] = useState<1 | 2 | 3>(3);
  const [tentativi, imposta] = useState(0);
  const [conferma, chiedi] = useState(false);
  const p = stanza.partita!;
  const stato = statoPartita(p);
  const mio = stato.giocatoreDiTurnoId === utente;
  const prima = stato.punteggi.find((g) => g.giocatoreId === utente)!.rimanente;
  const punteggio = Number(valore);
  const chiude = prima === punteggio;
  const lanciate = chiude ? frecce : 3;
  const doppi = Math.max(chiude ? 1 : 0, Math.min(lanciate, tentativi));
  const ultimo = turniPartita(p).at(-1);
  const nome = (id?: string) => p.giocatori.find((g) => g.id === id)?.nome;
  const base = { id: stanza.id, revisione: stanza.revisione };
  const chiusura = mio ? suggerisciChiusura(prima) : null;
  return (
    <>
      <Testo variante="etichetta" colore="primario">{stanza.punti} · Set {stato.numeroSet} · Leg {stato.numeroLeg}</Testo>
      <Testo variante="sottotitolo">
        {stato.finita ? (p.stato === 'finita' ? 'Vince ' + nome(p.vincitoreId) : 'Partita abbandonata')
          : mio ? 'Tocca a te' : 'Al tiro · ' + nome(stato.giocatoreDiTurnoId)}
      </Testo>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s }}>
        {stato.punteggi.map((g) => (
          <Card key={g.giocatoreId} style={{ flexGrow: 1, flexBasis: 140 }}>
            <Testo variante="bottone">{nome(g.giocatoreId)}{utente === g.giocatoreId ? ' (tu)' : ''}</Testo>
            <Testo variante="numero" colore={stato.giocatoreDiTurnoId === g.giocatoreId ? 'primario' : 'testo'}>{g.rimanente}</Testo>
            <Testo variante="nota">Set {g.setVinti} · Leg {g.legVintiNelSet}</Testo>
          </Card>
        ))}
      </View>
      {ultimo && <Testo>Ultimo turno · {nome(ultimo.giocatoreId)} · {ultimo.bust ? 'Bust' : ultimo.punteggio}</Testo>}
      {stato.finita && riepilogoPartita(p).map((r) => (
        <Card key={r.giocatoreId}>
          <Testo variante="sottotitolo">{nome(r.giocatoreId)}</Testo>
          <Testo>Media {r.media.toFixed(2)} · {r.freccette} freccette</Testo>
          <Testo>Miglior chiusura · {r.chiusuraMigliore}</Testo>
        </Card>
      ))}
      {mio && !conferma && <Card>
        {chiusura && <Testo colore="secondario">{chiusura.map(etichettaFreccetta).join('  ')}</Testo>}
        <Campo titolo="Totale del turno" keyboardType="number-pad" maxLength={3} value={valore} editable={!disabilitato}
          onChangeText={(v) => { digita(v.replace(/\D/g, '')); scegli(3); imposta(0); }} />
        {chiude && <Scelta<1 | 2 | 3> titolo="Freccette lanciate" opzioni={([1, 2, 3] as const).filter((n) => n >= minimoFreccettePerChiudere(prima))}
          valore={frecce} scegli={scegli} />}
        {eChiudibile(prima) && <Scelta<number> titolo="Tentativi al doppio" valore={doppi} scegli={imposta}
          opzioni={[0, 1, 2, 3].filter((n) => n <= lanciate && (!chiude || n > 0))} />}
        <Bottone testo="Invia turno" disabled={disabilitato || !valore} onPress={() =>
          invio({ ...base, azione: 'turno', punteggio, lanciate, doppi })} />
      </Card>}
      {!stato.finita && (conferma ? <Card>
        <Testo>Abbandonare la partita per entrambi?</Testo>
        <Bottone testo="Conferma abbandono" disabled={disabilitato} onPress={() => invio({ ...base, azione: 'lascia' })} />
        <Bottone testo="Annulla" variante="neutro" onPress={() => chiedi(false)} />
      </Card> : <Bottone testo="Abbandona" variante="neutro" onPress={() => chiedi(true)} />)}
    </>
  );
}
