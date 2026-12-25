import { StyleSheet, Text, View } from 'react-native';
import { finitaPerResa, type Partita } from '@dartcave/core';
import { riepilogoPartita } from '@dartcave/stats';
import { caratteri, colori, raggio, spazi } from '@/ui/tema';

/** Vincitore e tabella delle statistiche, uguali per le partite locali e online. */
export function Riepilogo({ partita }: { partita: Partita }) {
  const riepilogo = riepilogoPartita(partita);
  const vincitore = partita.giocatori.find((g) => g.id === partita.vincitoreId);
  const conSet = partita.impostazioni.setPerPartita > 1;
  const righe: { nome: string; valore: (r: (typeof riepilogo)[number]) => string }[] = [
    ...(conSet ? [{ nome: 'Set', valore: (r: (typeof riepilogo)[number]) => String(r.setVinti) }] : []),
    { nome: 'Leg', valore: (r) => String(r.legVinti) },
    { nome: 'Media 3 freccette', valore: (r) => r.media.toFixed(2) },
    { nome: '% chiusura', valore: (r) => (r.percentualeDoppi === undefined ? '–' : `${Math.round(r.percentualeDoppi * 100)}%`) },
    { nome: 'Chiusura migliore', valore: (r) => (r.chiusuraMigliore ? String(r.chiusuraMigliore) : '–') },
    { nome: 'Turno migliore', valore: (r) => String(r.turnoMigliore) },
    { nome: '180', valore: (r) => String(r.centottanta) },
    { nome: 'Freccette', valore: (r) => String(r.freccette) },
  ];

  return (
    <>
      <Text style={stili.etichetta}>{vincitore ? 'VINCE' : 'PARTITA'}</Text>
      <Text style={stili.vincitore}>{vincitore?.nome ?? 'Abbandonata'}</Text>
      {finitaPerResa(partita) && <Text style={stili.resa}>Per resa: contano solo i tiri già fatti</Text>}

      <View style={stili.tabella}>
        <View style={stili.riga}>
          <Text style={[stili.cella, stili.nomeRiga]} />
          {partita.giocatori.map((g) => (
            <Text key={g.id} style={[stili.cella, stili.intestazione]} numberOfLines={1}>
              {g.nome}
            </Text>
          ))}
        </View>
        {righe.map((r) => (
          <View key={r.nome} style={stili.riga}>
            <Text style={[stili.cella, stili.nomeRiga]}>{r.nome}</Text>
            {riepilogo.map((x) => (
              <Text key={x.giocatoreId} style={[stili.cella, stili.valore]}>
                {r.valore(x)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}

const stili = StyleSheet.create({
  etichetta: { color: colori.testoTenue, textAlign: 'center', fontFamily: caratteri.medio, fontSize: 20, letterSpacing: 2 },
  vincitore: { color: colori.primario, textAlign: 'center', fontSize: 64, fontFamily: caratteri.titolo, textTransform: 'uppercase', marginTop: -spazi.m },
  resa: { color: colori.testoTenue, textAlign: 'center', fontSize: 16, marginTop: -spazi.m },
  tabella: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.s },
  riga: { flexDirection: 'row', alignItems: 'center' },
  cella: { flex: 1, textAlign: 'right', paddingLeft: spazi.s },
  nomeRiga: { flex: 1.6, textAlign: 'left', color: colori.testoTenue },
  intestazione: { color: colori.testo, fontFamily: caratteri.titolo, fontSize: 20, textTransform: 'uppercase' },
  valore: { color: colori.testo, fontSize: 24, fontFamily: caratteri.numero },
});
