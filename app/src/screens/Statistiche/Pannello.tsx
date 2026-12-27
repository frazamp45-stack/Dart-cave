import type { Partita, PunteggioIniziale } from '@dartcave/core';
import {
  andamento, anniGiocati, bilancioAvversari, classifica, partiteFiltrate,
  statisticheGiocatore, type CategoriaClassifica, type FiltroStatistiche,
} from '@dartcave/stats';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { decimali, percentuale } from '@/ui/numeri';
import { Scelta } from '@/ui/Scelta';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { intervallo, type Periodo } from './filtri';

type Avversari = 'persone' | 'bot';
const mesi = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const categorie: Record<CategoriaClassifica, string> = {
  media: 'Media', mediaPrime9: 'Prime 9', centottanta: '180', percentualeChiusura: '% doppi',
  chiusuraMigliore: 'Chiusura', partiteVinte: 'Vinte', percentualeVittorie: '% vittorie',
};
const perc = (v?: number) => percentuale(v, 1);
const media = (v: number) => decimali(v, 2);

type Dati = { partite: Partita[]; nomi: Map<string, string> };

type Props = Dati & {
  /** Chi si vede per primo. Se manca, uno dell'ultima partita. */
  io?: string;
  /** Il nome del tasto che apre la classifica. */
  titoloClassifica: string;
  /** Cosa si vede finché non c'è una partita finita. */
  vuoto: ReactNode;
  /** Sotto le statistiche di un giocatore, con le sole partite scelte dai filtri. */
  sotto?: (partite: Partita[], id: string) => ReactNode;
};

/** Statistiche personali e classifica con i filtri, per le partite del telefono e per quelle online. */
export function Pannello({ partite, nomi, io, titoloClassifica, vuoto, sotto }: Props) {
  const ids = [...nomi.keys()];
  const [scelto, scegli] = useState(io ?? '');
  const [periodo, cambia] = useState<Periodo>('Sempre');
  const [anno, scegliAnno] = useState(0);
  const [mese, scegliMese] = useState(new Date().getMonth());
  const [tipo, scegliTipo] = useState<PunteggioIniziale | 'Tutti'>('Tutti');
  const [avversari, scegliAvversari] = useState<Avversari>('persone');
  const [classificaChiesta, mostra] = useState(false);
  const contaBot = avversari === 'bot';
  const classificaVisibile = classificaChiesta && !contaBot;
  const conBot = partite.some((p) => p.stato === 'finita' && p.giocatori.some((g) => g.bot));
  const id = scelto && nomi.has(scelto) ? scelto : partite.find((p) => p.stato === 'finita')?.giocatori.find((g) => !g.bot)?.id ?? ids[0];
  const anni = classificaVisibile
    ? [...new Set(ids.flatMap((gid) => anniGiocati(partite, gid)))].sort((a, b) => b - a)
    : anniGiocati(partite, id, { avversari });
  const corrente = anno && anni.includes(anno) ? anno : anni[0] ?? new Date().getFullYear();
  const filtro: FiltroStatistiche = { avversari, ...intervallo(periodo, corrente, mese), punteggioIniziale: tipo === 'Tutti' ? undefined : tipo };
  return (
    <>
      {conBot && <Scelta<Avversari> titolo="Partite" opzioni={['persone', 'bot']} valore={avversari} scegli={scegliAvversari}
        etichetta={(v) => v === 'bot' ? 'Contro i bot' : 'Sfide vere'} />}
      {!contaBot && <Bottone variante="neutro" icona={classificaVisibile ? 'user' : 'award'}
        testo={classificaVisibile ? 'Statistiche personali' : titoloClassifica} onPress={() => mostra(!classificaVisibile)} />}
      {!classificaVisibile && <Scelta titolo="Giocatore" opzioni={ids} valore={id} scegli={scegli} etichetta={(k) => nomi.get(k)!} />}
      {anni.length ? <>
        <Scelta<Periodo> titolo="Periodo" valore={periodo} scegli={cambia} opzioni={['Mese', 'Anno', 'Sempre']} />
        {periodo !== 'Sempre' && <Scelta titolo="Anno" opzioni={anni} valore={corrente} scegli={scegliAnno} />}
        {periodo === 'Mese' && <Scelta titolo="Mese" opzioni={mesi.map((_, i) => i)} etichetta={(m) => mesi[m]} valore={mese} scegli={scegliMese} />}
        <Scelta<PunteggioIniziale | 'Tutti'> titolo="Punteggio" opzioni={['Tutti', 501, 301, 170]} valore={tipo} scegli={scegliTipo} />
        {classificaVisibile
          ? <Classifica partite={partite} nomi={nomi} filtro={filtro} />
          : <>
            <Prestazioni partite={partite} id={id} filtro={filtro} periodo={periodo} />
            {sotto?.(partiteFiltrate(partite, id, filtro), id)}
          </>}
      </> : contaBot ? <Testo>Nessuna partita contro i bot.</Testo> : vuoto}
    </>
  );
}

function Prestazioni({ partite, id, filtro, periodo }: {
  partite: Partita[]; id: string; filtro: FiltroStatistiche; periodo: Periodo;
}) {
  const scelte = partiteFiltrate(partite, id, filtro);
  const dati = statisticheGiocatore(scelte, id, filtro);
  if (!dati.partiteGiocate) return <Testo>Nessuna partita con questi filtri.</Testo>;
  const punti = andamento(scelte, id, periodo === 'Mese' ? 'settimana' : 'mese', filtro).slice(-6);
  const massimo = Math.max(1, ...punti.map((p) => p.statistiche.media));
  const avversari = bilancioAvversari(scelte, id, filtro);
  const valori = [
    ['Media a 3', media(dati.media)], ['Prime 9', media(dati.mediaPrime9)],
    ['Chiusure', perc(dati.percentualeChiusura)], ['Dardi al doppio', dati.freccetteAlDoppio],
    ['Leg vinti', `${dati.legVinti} / ${dati.legGiocati}`], ['Leg più corto', dati.legMigliore ?? '–'],
    ['Miglior chiusura', dati.chiusuraMigliore], ['Chiusure da 100+', dati.chiusureDa100],
    ['100–139', dati.piu100], ['140–179', dati.piu140], ['180', dati.centottanta],
    ['Turno migliore', dati.turnoMigliore], ['Freccette totali', dati.freccetteTotali],
  ];
  return (
    <>
      <Card>
        <Testo variante="etichetta" colore="testoTenue">Vittorie · {dati.partiteGiocate} {dati.partiteGiocate === 1 ? 'partita' : 'partite'}</Testo>
        <Testo variante="enorme" colore="secondarioVivo">{perc(dati.percentualeVittorie)}</Testo>
        <View style={s.barra}>
          <View style={{ flex: dati.partiteVinte, backgroundColor: colori.verde }} />
          <View style={{ flex: dati.partitePerse, backgroundColor: colori.rosso }} />
        </View>
        <View style={s.riga}>
          <Testo>Vinte · {dati.partiteVinte}</Testo><Testo>Perse · {dati.partitePerse}</Testo>
        </View>
      </Card>
      <View style={s.riga}>
        {valori.map(([nome, valore]) => (
          <Card key={nome} style={s.valore}>
            <Testo variante="nota" colore="testoTenue">{nome}</Testo>
            <Testo variante="titolo" accessibilityRole="none">{valore}</Testo>
          </Card>
        ))}
      </View>
      <Card>
        <Testo variante="sottotitolo">Media per {periodo === 'Mese' ? 'settimana' : 'mese'}</Testo>
        {punti.map(({ inizio, statistiche }) => (
          <View key={inizio.getTime()} style={s.punto}>
            <Testo variante="nota">{periodo === 'Mese' ? inizio.toLocaleDateString('it-IT') : mesi[inizio.getMonth()] + ' ' + inizio.getFullYear()}</Testo>
            <View style={s.scala}><View style={[s.segmento, { width: `${100 * statistiche.media / massimo}%` }]} /></View>
            <Testo variante="bottone">{media(statistiche.media)}</Testo>
          </View>
        ))}
      </Card>
      {!!avversari.length && <Card>
        <Testo variante="sottotitolo">{filtro.avversari === 'bot' ? 'Contro ogni bot' : 'Contro gli avversari'}</Testo>
        {avversari.map((a) => (
          <View style={s.riga} key={a.id}>
            <Testo>{a.nome}</Testo><Testo>{a.vinte} {a.vinte === 1 ? 'vinta' : 'vinte'} · {a.perse} {a.perse === 1 ? 'persa' : 'perse'}</Testo>
          </View>
        ))}
      </Card>}
      {!!Object.keys(dati.chiusurePerDoppio).length && <Card>
        <Testo variante="sottotitolo">Doppi di chiusura</Testo>
        {Object.entries(dati.chiusurePerDoppio).map(([nome, n]) => <Testo key={nome}>{nome} · {n}</Testo>)}
      </Card>}
    </>
  );
}

function Classifica({ partite, nomi, filtro }: Dati & { filtro: FiltroStatistiche }) {
  const [categoria, scegli] = useState<CategoriaClassifica>('media');
  const righe = classifica(partite, [...nomi.keys()], categoria, filtro);
  return (
    <>
      <Scelta titolo="Categoria" opzioni={Object.keys(categorie) as CategoriaClassifica[]} valore={categoria}
        scegli={scegli} etichetta={(c) => categorie[c]} />
      {!righe.length && <Testo>Nessun risultato per questa categoria.</Testo>}
      {righe.map(({ posizione, giocatoreId, valore, partite: n }) => (
        <Card key={giocatoreId}>
          <View style={s.riga}>
            <Testo variante="sottotitolo">{posizione} · {nomi.get(giocatoreId)}</Testo>
            <Testo variante="titolo" accessibilityRole="none" colore="secondarioVivo">
              {categoria.startsWith('percentuale') ? perc(valore) : categoria.startsWith('media') ? media(valore) : valore}
            </Testo>
          </View>
          <Testo variante="nota" colore="testoTenue">Partite · {n}</Testo>
        </Card>
      ))}
    </>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' },
  riga: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spazi.s },
  valore: { flexBasis: 140, flexGrow: 1, gap: spazi.xs },
  punto: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  scala: { flex: 1, backgroundColor: colori.superficieAlta, borderRadius: 4 },
  segmento: { height: 8, backgroundColor: colori.secondarioVivo, borderRadius: 4 },
});
