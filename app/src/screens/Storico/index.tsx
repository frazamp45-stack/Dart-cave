import type { Partita } from '@dartcave/core';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { elencoPartite } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi } from '@/ui/tema';
import { CancellaPartita } from '@/ui/CancellaPartita';
import { useArchivio } from '@/ui/useArchivio';
import { filtra } from './filtra';

const stati = { tutte: 'Tutte', finita: 'Finite', in_corso: 'In corso', abbandonata: 'Abbandonate' };
type Filtro = keyof typeof stati;
const data = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function StoricoSchermata() {
  const { dati, aggiorna, stato } = useArchivio(elencoPartite);
  const [filtro, seleziona] = useState<Filtro>('tutte');
  const [ricerca, cerca] = useState('');
  const [limite, mostra] = useState(20);
  const elenco = filtra(dati ?? [], filtro, ricerca);
  return (
    <Schermata>
      {stato}
      {dati && (dati.length === 0 ? (
        <Card>
          <Testo variante="sottotitolo">Nessuna partita salvata</Testo>
          <Link href="/nuova-partita" asChild><Bottone testo="Nuova partita" icona="play" /></Link>
        </Card>
      ) : (
        <>
          <TextInput style={s.cerca} accessibilityLabel="Cerca giocatore" placeholder="Cerca giocatore"
            placeholderTextColor={colori.testoTenue} value={ricerca}
            onChangeText={(testo) => { cerca(testo); mostra(20); }} />
          <Scelta<Filtro> titolo={`Partite · ${elenco.length}`} opzioni={Object.keys(stati) as Filtro[]} valore={filtro}
            etichetta={(v) => stati[v]} scegli={(v) => { seleziona(v); mostra(20); }} />
          {!elenco.length && <Testo>Nessuna partita con questi filtri.</Testo>}
          {elenco.slice(0, limite).map((p) => <Incontro key={p.id} p={p} onCancellata={aggiorna} />)}
          {limite < elenco.length && <Bottone testo="Mostra altre partite" variante="neutro" onPress={() => mostra(limite + 20)} />}
        </>
      ))}
    </Schermata>
  );
}

function Incontro({ p, onCancellata }: { p: Partita; onCancellata: () => void }) {
  const vincitore = p.giocatori.find((g) => g.id === p.vincitoreId);
  const riprendi = p.stato === 'in_corso' && p.origine === 'locale';
  const imp = p.impostazioni;
  return (
    <Card>
      <View style={s.riga}>
        <Testo variante="nota" colore="testoTenue">{data.format(new Date(p.creataIl))}</Testo>
        <Testo variante="etichetta" colore="secondario">{p.origine}</Testo>
      </View>
      <Testo variante="sottotitolo">{p.giocatori.map((g) => g.nome).join(' · ')}</Testo>
      <Testo variante="nota" colore="testoTenue">{imp.punteggioIniziale} · Primo a {imp.legPerSet} leg · {imp.setPerPartita} set</Testo>
      <Testo colore={p.stato === 'finita' ? 'verde' : 'testo'}>
        {p.stato === 'finita' ? (vincitore ? 'Vince ' + vincitore.nome : 'Finita') : p.stato === 'in_corso' ? 'In corso' : 'Abbandonata'}
      </Testo>
      {(riprendi || p.stato === 'finita') && (
        <Link href={{ pathname: riprendi ? '/gioco' : '/fine-partita', params: { id: p.id } }} asChild>
          <Bottone testo={riprendi ? 'Riprendi' : 'Riepilogo'} icona={riprendi ? 'play' : 'award'} variante={riprendi ? 'primario' : 'neutro'} />
        </Link>
      )}
      {riprendi && <CancellaPartita id={p.id} onCancellata={onCancellata} />}
    </Card>
  );
}

const s = StyleSheet.create({
  cerca: { color: colori.testo, backgroundColor: colori.superficieAlta, padding: spazi.m, borderRadius: raggio.icona, fontSize: 16 },
  riga: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spazi.s },
});
