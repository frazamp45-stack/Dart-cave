import { StyleSheet, View } from 'react-native';
import type { Partita } from '@dartcave/core';
import { mediaTreFreccette, riepilogoPartita, turniPartita } from '@dartcave/stats';
import { Bottone } from '@/ui/Bottone';
import { Dialogo } from '@/ui/Dialogo';
import { decimali, percentuale } from '@/ui/numeri';
import { Testo } from '@/ui/Testo';
import { colori, spazi, suScuro } from '@/ui/tema';

interface Props {
  partita: Partita;
  coloreDi: (giocatoreId: string) => string;
  onChiudi: () => void;
}

/** Le statistiche della partita in corso, giocatore accanto a giocatore. Si apre toccando una scheda. */
export function DettaglioPartita({ partita, coloreDi, onChiudi }: Props) {
  const legs = partita.set.flatMap((s) => s.legs);
  const leg = legs[legs.length - 1];
  const dati = riepilogoPartita(partita).map((r) => {
    const suoi = (turni: typeof leg.turni) => turni.filter((t) => t.giocatoreId === r.giocatoreId);
    const tutti = suoi(turniPartita(partita));
    const nelLeg = suoi(leg.turni);
    const media = (turni: typeof leg.turni) => (turni.length ? decimali(mediaTreFreccette(turni)) : '–');
    const almeno = (n: number) => String(tutti.filter((t) => t.punteggio >= n).length);
    return {
      id: r.giocatoreId,
      valori: [
        media(tutti),
        media(nelLeg),
        media(legs.flatMap((l) => suoi(l.turni).slice(0, 3))),
        String(nelLeg.reduce((n, t) => n + t.freccetteLanciate, 0)),
        tutti.length ? String(r.turnoMigliore) : '–',
        almeno(100),
        almeno(140),
        String(r.centottanta),
        percentuale(r.percentualeDoppi),
      ],
    };
  });
  const nomi = ['Media', 'Media nel leg', 'Media prime 9', 'Freccette nel leg', 'Turno migliore', '100+', '140+', '180', '% chiusura'];
  return (
    <Dialogo titolo="Statistiche della partita" onChiudi={onChiudi}>
      <View style={stili.tabella}>
        <View style={stili.riga}>
          <View style={stili.nome} />
          {partita.giocatori.map((g) => (
            <Testo key={g.id} variante="bottone" numberOfLines={1} style={[stili.valore, { color: suScuro(coloreDi(g.id)) }]}>{g.nome}</Testo>
          ))}
        </View>
        {nomi.map((nome, i) => (
          <View key={nome} style={[stili.riga, stili.linea]}>
            <Testo colore="testoTenue" style={stili.nome}>{nome}</Testo>
            {dati.map((d) => <Testo key={d.id} variante="sottotitolo" style={stili.valore}>{d.valori[i]}</Testo>)}
          </View>
        ))}
      </View>
      <Bottone testo="Chiudi" onPress={onChiudi} />
    </Dialogo>
  );
}

const stili = StyleSheet.create({
  tabella: { marginBottom: spazi.s },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s, paddingVertical: spazi.xs },
  linea: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colori.linea },
  nome: { flex: 1.6 },
  valore: { flex: 1, textAlign: 'right' },
});
