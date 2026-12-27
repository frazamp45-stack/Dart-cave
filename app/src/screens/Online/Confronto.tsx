import type { Partita } from '@dartcave/core';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { confronto } from './precedenti';

/** Un giocatore contro uno dei suoi avversari, con le sole sfide tra loro due. */
export function Confronto({ partite, id, nome }: { partite: Partita[]; id: string; nome: string }) {
  const [rivale, scegli] = useState('');
  const { avversari, dettaglio } = useMemo(() => confronto(partite, id, 'Tutti', rivale), [partite, id, rivale]);
  if (!dettaglio) return null;

  return (
    <Card>
      <Testo variante="sottotitolo">Testa a testa</Testo>
      {avversari.length > 1 && <Scelta<string> titolo="Avversario" opzioni={avversari.map(a => a.id)}
        valore={dettaglio.scelto.id} scegli={scegli} etichetta={id => {
          const nome = avversari.find(a => a.id === id)!.nome;
          return avversari.filter(a => a.nome === nome).length > 1 ? nome + ' · ' + id.slice(0, 4) : nome;
        }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Testo variante="bottone" colore="secondarioVivo" numberOfLines={1} style={{ flex: 1 }}>{nome}</Testo>
        <Testo variante="bottone" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>{dettaglio.scelto.nome}</Testo>
      </View>
      {dettaglio.righe.map(([voce, io, altro]) => (
        <View key={voce} style={{ flexDirection: 'row', alignItems: 'center', paddingTop: spazi.s,
          borderTopWidth: 1, borderTopColor: colori.linea }}>
          <Testo variante="bottone" style={{ flex: 1 }}>{io}</Testo>
          <Testo variante="nota" colore="testoTenue" style={{ flex: 1.6, textAlign: 'center' }}>{voce}</Testo>
          <Testo variante="bottone" style={{ flex: 1, textAlign: 'right' }}>{altro}</Testo>
        </View>
      ))}
      <Testo variante="etichetta" colore="testoTenue">Dalla più recente</Testo>
      <View style={{ flexDirection: 'row', gap: spazi.s }}>
        {dettaglio.ultime.map((esito, i) => <Testo key={i} variante="bottone" colore={esito === 'V' ? 'suSecondario' : 'testo'}
          accessibilityLabel={esito === 'V' ? 'Vittoria' : 'Sconfitta'}
          style={{ backgroundColor: esito === 'V' ? colori.secondario : colori.superficieAlta,
            width: 36, lineHeight: 36, borderRadius: 18, overflow: 'hidden', textAlign: 'center' }}>{esito}</Testo>)}
      </View>
      <Testo variante="nota" colore="testoTenue">V = vinta · P = persa</Testo>
    </Card>
  );
}
