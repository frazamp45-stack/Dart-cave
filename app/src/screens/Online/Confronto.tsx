import type { Partita } from '@dartcave/core';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Card } from '@/ui/Card';
import { decimali } from '@/ui/numeri';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { confronto, type Formato } from './precedenti';

export function Confronto({ partite, utente }: { partite: Partita[]; utente: string }) {
  const [formato, filtra] = useState<Formato>('Tutti');
  const [rivale, scegli] = useState('');
  const { totale, avversari, dettaglio } = useMemo(() =>
    confronto(partite, utente, formato, rivale), [partite, utente, formato, rivale]);

  return <>
    <Card>
      <Testo variante="sottotitolo">Statistiche online</Testo>
      <Scelta<Formato> titolo="Punteggio iniziale" opzioni={['Tutti', 501, 301, 170]} valore={formato} scegli={filtra} />
      {totale.partiteGiocate ? <>
        <Testo>{totale.partiteGiocate} concluse · {totale.partiteVinte} vinte · {totale.partitePerse} perse</Testo>
        <Testo>Media {decimali(totale.media, 2)} · {totale.centottanta} volte 180</Testo>
        <Testo>Miglior chiusura · {totale.chiusuraMigliore || '–'}</Testo>
      </> : <Testo>{partite.length ? 'Nessuna sfida conclusa con questo punteggio.' : 'Concludi una sfida per vedere le statistiche.'}</Testo>}
    </Card>
    {dettaglio && <Card>
      <Testo variante="sottotitolo">Testa a testa</Testo>
      {avversari.length > 1 && <Scelta<string> titolo="Avversario" opzioni={avversari.map(a => a.id)}
        valore={dettaglio.scelto.id} scegli={scegli} etichetta={id => {
          const nome = avversari.find(a => a.id === id)!.nome;
          return avversari.filter(a => a.nome === nome).length > 1 ? nome + ' · ' + id.slice(0, 4) : nome;
        }} />}
      <Testo variante="nota" colore="testoTenue">Solo le sfide contro {dettaglio.scelto.nome}</Testo>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Testo variante="bottone" colore="secondarioVivo" style={{ flex: 1 }}>Tu</Testo>
        <Testo variante="bottone" style={{ flex: 2, textAlign: 'right' }}>{dettaglio.scelto.nome}</Testo>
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
    </Card>}
  </>;
}
