import { StyleSheet, Text, View } from 'react-native';
import { etichettaFreccetta, suggerisciChiusura, type PunteggioGiocatore } from '@dartcave/core';
import { colori, raggio, spazi } from '@/ui/tema';

interface Props {
  nome: string;
  punteggio: PunteggioGiocatore;
  attivo: boolean;
  media: number;
  ultimoTurno?: string;
  /** Freccette ancora da tirare in questo turno (per il suggerimento). */
  freccetteRimaste: 1 | 2 | 3;
  /** Punteggio da mostrare se sta inserendo freccetta per freccetta. */
  rimanenteLive?: number;
  mostraSet: boolean;
}

export function SchedaGiocatore(p: Props) {
  const rimanente = p.rimanenteLive ?? p.punteggio.rimanente;
  const chiusura = p.attivo ? suggerisciChiusura(rimanente, p.freccetteRimaste) : null;
  return (
    <View style={[stili.scheda, p.attivo && stili.attiva]}>
      <View style={stili.riga}>
        <Text style={[stili.nome, p.attivo && stili.nomeAttivo]} numberOfLines={1}>
          {p.nome}
        </Text>
        <Text style={stili.conteggio}>
          {p.mostraSet ? `S ${p.punteggio.setVinti} · ` : ''}L {p.punteggio.legVintiNelSet}
        </Text>
      </View>
      <Text style={[stili.rimanente, p.attivo && stili.rimanenteAttivo]}>{rimanente}</Text>
      <Text style={stili.chiusura}>{chiusura ? chiusura.map(etichettaFreccetta).join('  ') : ' '}</Text>
      <View style={stili.riga}>
        <Text style={stili.dettaglio} numberOfLines={1}>
          Media {p.media.toFixed(1)}
        </Text>
        <Text style={stili.dettaglio} numberOfLines={1}>
          {p.ultimoTurno ?? ''}
        </Text>
      </View>
    </View>
  );
}

const stili = StyleSheet.create({
  scheda: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colori.superficie,
    borderRadius: raggio.card,
    padding: spazi.m,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  attiva: { borderColor: colori.primario },
  riga: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spazi.s },
  nome: { color: colori.testoTenue, fontSize: 16, fontWeight: '700', textTransform: 'uppercase', flexShrink: 1 },
  nomeAttivo: { color: colori.testo },
  conteggio: { color: colori.testoTenue, fontSize: 14, fontWeight: '600' },
  rimanente: { color: colori.testoTenue, fontSize: 64, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 72 },
  rimanenteAttivo: { color: colori.testo },
  chiusura: { color: colori.primario, fontSize: 16, fontWeight: '700', minHeight: 20 },
  dettaglio: { color: colori.testoTenue, fontSize: 13 },
});
