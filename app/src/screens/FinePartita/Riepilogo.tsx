import { StyleSheet, View } from 'react-native';
import { finitaPerResa, type Partita } from '@dartcave/core';
import { riepilogoPartita } from '@dartcave/stats';
import { nomeAlTavolo } from '@/bot/partita';
import { Card } from '@/ui/Card';
import { decimali, percentuale } from '@/ui/numeri';
import { Testo } from '@/ui/Testo';
import { colori, spazi, suScuro } from '@/ui/tema';
import { NuoviTrofei } from '../Trofei/NuoviTrofei';
import { useAspettoPartita } from '../Gioco/useColoriPartita';

/** Vincitore e tabella delle statistiche, uguali per le partite locali e online. */
export function Riepilogo({ partita }: { partita: Partita }) {
  const riepilogo = riepilogoPartita(partita);
  const { coloreDi, soprannomeDi } = useAspettoPartita(partita);
  const vincitore = partita.giocatori.find((g) => g.id === partita.vincitoreId);
  const conSet = partita.impostazioni.setPerPartita > 1;
  const righe: { nome: string; valore: (r: (typeof riepilogo)[number]) => string }[] = [
    ...(conSet ? [{ nome: 'Set', valore: (r: (typeof riepilogo)[number]) => String(r.setVinti) }] : []),
    { nome: 'Leg', valore: (r) => String(r.legVinti) },
    { nome: 'Media 3 freccette', valore: (r) => decimali(r.media, 2) },
    { nome: '% chiusura', valore: (r) => percentuale(r.percentualeDoppi) },
    { nome: 'Chiusura migliore', valore: (r) => (r.chiusuraMigliore ? String(r.chiusuraMigliore) : '–') },
    { nome: 'Turno migliore', valore: (r) => String(r.turnoMigliore) },
    { nome: '180', valore: (r) => String(r.centottanta) },
    { nome: 'Freccette', valore: (r) => String(r.freccette) },
  ];

  // Oltre tre giocatori il nome del dato va sulla riga sopra, così i numeri respirano.
  const tanti = partita.giocatori.length > 3;

  return (
    <View style={stili.pagina}>
      <View style={stili.testa}>
        <Testo variante="etichetta" colore="testoTenue">{vincitore ? 'Vince' : 'Partita'}</Testo>
        <Testo variante="enorme" numberOfLines={1} adjustsFontSizeToFit style={vincitore && { color: suScuro(coloreDi(vincitore.id)) }}>
          {vincitore?.nome ?? 'Abbandonata'}
        </Testo>
        {vincitore && !!soprannomeDi(vincitore.id) && <Testo variante="sottotitolo" numberOfLines={1}>«{soprannomeDi(vincitore.id)}»</Testo>}
        {finitaPerResa(partita) && <Testo variante="nota" colore="testoTenue">Per resa: contano solo i tiri già fatti</Testo>}
      </View>

      <NuoviTrofei partita={partita} />

      <Card style={stili.tabella}>
        <View style={[stili.riga, stili.nomi]}>
          {!tanti && <View style={stili.nomeRiga} />}
          {partita.giocatori.map((g) => (
            <View key={g.id} style={stili.colonna}>
              <Testo variante={partita.giocatori.length > 2 ? 'etichetta' : 'sottotitolo'} style={[stili.aDestra, { color: suScuro(coloreDi(g.id)) }]} numberOfLines={1} adjustsFontSizeToFit>
                {nomeAlTavolo(g)}
              </Testo>
              {!!soprannomeDi(g.id) && <Testo variante="nota" colore="testoTenue" style={stili.aDestra} numberOfLines={1} adjustsFontSizeToFit>{soprannomeDi(g.id)}</Testo>}
            </View>
          ))}
        </View>
        {righe.map((r) => (
          <View key={r.nome} style={stili.bordo}>
            {tanti && <Testo variante="nota" colore="testoTenue">{r.nome}</Testo>}
            <View style={stili.riga}>
              {!tanti && <Testo style={stili.nomeRiga}>{r.nome}</Testo>}
              {riepilogo.map((x) => (
                <Testo key={x.giocatoreId} variante="sottotitolo" style={stili.cella}>{r.valore(x)}</Testo>
              ))}
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}

const stili = StyleSheet.create({
  pagina: { gap: spazi.l, paddingTop: spazi.s },
  testa: { alignItems: 'center' },
  tabella: { gap: 0, paddingVertical: spazi.s },
  bordo: { borderTopWidth: 1, borderTopColor: colori.linea, paddingVertical: spazi.xs },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s, minHeight: 32 },
  nomi: { alignItems: 'flex-start' },
  colonna: { flex: 1 },
  aDestra: { textAlign: 'right' },
  cella: { flex: 1, textAlign: 'right' },
  nomeRiga: { flex: 1.7 },
});
