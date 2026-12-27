import type { Partita } from '@dartcave/core';
import {
  andamento, bilancioAvversari, curiosita, statisticheGiocatore, statisticheSimpatiche, statisticheTorneo,
  TIRI_MINIMI_DOPPIO, type Curiosita, type FiltroStatistiche, type RecordPartita, type StatisticheSimpatiche,
} from '@dartcave/stats';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { decimali, percentuale } from '@/ui/numeri';
import { Tendina } from '@/ui/Tendina';
import { Testo } from '@/ui/Testo';
import { colori, spazi, suScuro } from '@/ui/tema';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import { confronto } from './confronto';
import type { Origine } from './dati';
import { meseBreve } from './filtri';
import { Andamento, Barra, Elenco, Grande, RigaDoppia, Riquadri, type Voce } from './pezzi';

const schede = ['Riepilogo', 'Punti', 'Doppi', 'Sfide', 'Extra'] as const;
type Scheda = typeof schede[number];

type Props = {
  partite: Partita[];
  id: string;
  filtro: FiltroStatistiche;
  /** Con un solo mese l'andamento va per settimane. */
  unMese: boolean;
  origine: Origine;
  /** Chi usa l'app, se si sa: nel confronto sta a sinistra. */
  io?: string;
};

const data = (r?: RecordPartita) => r && new Date(r.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
const settore = (doppio?: string) => (doppio === 'BULL' ? 'Bull' : doppio);
const su = (n: number, totale: number) => (totale ? `${n} su ${totale}` : undefined);

/** I numeri di un giocatore in cinque schede. `partite` sono già quelle scelte dai filtri. */
export function Prestazioni({ partite, id, filtro, unMese, origine, io }: Props) {
  const [scheda, cambia] = useState<Scheda>('Riepilogo');
  const { s, torneo, simpatiche, altre, punti } = useMemo(() => ({
    s: statisticheGiocatore(partite, id, filtro),
    torneo: statisticheTorneo(partite, id, filtro),
    simpatiche: statisticheSimpatiche(partite, id, filtro),
    altre: curiosita(partite, id, filtro),
    punti: andamento(partite, id, unMese ? 'settimana' : 'mese', filtro).slice(-6),
  }), [partite, id, filtro, unMese]);
  const chiusure = Math.round((s.percentualeChiusura ?? 0) * s.freccetteAlDoppio);

  return (
    <>
      <Linguette opzioni={schede} valore={scheda} scegli={cambia} />

      {scheda === 'Riepilogo' && <>
        <Grande nome="Media a 3 freccette" valore={decimali(s.media)} lato={['Prime 9', decimali(s.mediaPrime9)]}>
          <Andamento punti={punti.map((p) => ({
            nome: unMese ? `${p.inizio.getDate()} ${meseBreve(p.inizio)}` : meseBreve(p.inizio), valore: p.statistiche.media,
          }))} />
        </Grande>
        <Riquadri voci={[
          ['Vittorie', percentuale(s.percentualeVittorie), su(s.partiteVinte, s.partiteGiocate)],
          ['Al doppio', percentuale(s.percentualeChiusura), su(chiusure, s.freccetteAlDoppio)],
          ['180', s.centottanta, `${s.piu140} da 140+`],
        ]} />
        <Elenco titolo="Record" voci={[
          ['Chiusura più alta', s.chiusuraMigliore || undefined],
          ['Leg più corto', s.legMigliore && `${s.legMigliore} freccette`],
          ['Media in una partita', torneo.mediaMigliorePartita && decimali(torneo.mediaMigliorePartita.valore), data(torneo.mediaMigliorePartita)],
          ['Vittorie di fila', torneo.serieVittorieMigliore, `Adesso: ${torneo.serieVittorieAttuale}`],
          ...(torneo.legDa9Freccette ? [['Leg da 9 freccette', torneo.legDa9Freccette] as [string, number]] : []),
        ]} />
      </>}

      {scheda === 'Punti' && <>
        <Card>
          <Testo variante="sottotitolo">Turni alti</Testo>
          {([['Da 100 a 139', s.piu100], ['Da 140 a 179', s.piu140], ['180', s.centottanta]] as const).map(([nome, n]) => (
            <Barra key={nome} nome={nome} valore={String(n)} parte={n / Math.max(1, s.piu100, s.piu140, s.centottanta)} />
          ))}
        </Card>
        <Elenco titolo="I turni" voci={[
          ['Turno migliore', s.turnoMigliore],
          ['Più 180 in una partita', torneo.piu180InPartita?.valore ?? 0, data(torneo.piu180InPartita)],
          ['Freccette tirate', s.freccetteTotali],
        ]} />
      </>}

      {scheda === 'Doppi' && <>
        <Grande nome="Al doppio" valore={percentuale(s.percentualeChiusura)} lato={['Chiusi', su(chiusure, s.freccetteAlDoppio)]} />
        <Doppi perDoppio={simpatiche.perDoppio} />
        <Elenco titolo="Le chiusure" voci={[
          ['Più alta', s.chiusuraMigliore || undefined],
          ['Da 100 in su', s.chiusureDa100],
        ]} />
      </>}

      {scheda === 'Sfide' && <>
        <Confronto partite={partite} id={id} filtro={filtro} origine={origine} io={io} />
        <Elenco titolo="I leg" voci={[
          ['Vinti', su(s.legVinti, s.legGiocati)],
          ['Vinti iniziando', su(torneo.legIniziatiVinti, torneo.legIniziati)],
          ['Break', su(torneo.break, torneo.legIniziatiDaAltri), 'Vinti quando iniziava l’altro'],
          ['Differenza', torneo.differenzaLeg > 0 ? `+${torneo.differenzaLeg}` : torneo.differenzaLeg],
          ['Cappotti', torneo.cappotti, 'Partite vinte senza perdere un leg'],
        ]} />
      </>}

      {scheda === 'Extra' && <Extra s={simpatiche} c={altre} />}
    </>
  );
}

/** Chi migliora durante la partita è un diesel. Sotto un punto di media non c'è differenza. */
function passo(p: Curiosita['partenza']): string {
  if (!p) return 'Diesel o centometrista';
  const salto = p.ultimo - p.primo;
  return Math.abs(salto) < 1 ? 'Passo costante' : salto > 0 ? 'Diesel' : 'Centometrista';
}

/** Le statistiche simpatiche, tutte insieme. */
function Extra({ s, c }: { s: StatisticheSimpatiche; c: Curiosita }) {
  const doppio = (nome: string, d?: string): Voce => {
    const tiri = d ? s.perDoppio[d] : undefined;
    return [nome, settore(d), tiri ? `${percentuale(tiri.centri / tiri.tiri)} · ${su(tiri.centri, tiri.tiri)}` : `Servono ${TIRI_MINIMI_DOPPIO} tiri su almeno due doppi`];
  };
  return <>
    <Riquadri voci={[doppio('Doppio del cuore', s.doppioDelCuore), doppio('Doppio maledetto', s.doppioMaledetto)]} />
    <Elenco titolo="Per vantarsi" voci={[
      ['Rimonta più grande', s.rimontaMigliore && `${s.rimontaMigliore.valore} punti`, data(s.rimontaMigliore) ?? 'Lo svantaggio recuperato in un leg vinto'],
      ['Ladro di leg', c.legRubati, 'Chiusi mentre l’altro era già su un doppio'],
      ['Sangue freddo', c.sangueFreddo.tiri ? percentuale(c.sangueFreddo.centri / c.sangueFreddo.tiri) : undefined, 'Al doppio nel leg decisivo'],
      ['Cecchino', c.cecchino, 'Leg di fila chiusi al primo tiro al doppio'],
      [passo(c.partenza), c.partenza && `${decimali(c.partenza.primo)} → ${decimali(c.partenza.ultimo)}`, 'Media dal primo all’ultimo leg'],
      ['Strada fatta', c.metri < 1000 ? `${Math.round(c.metri)} m` : `${decimali(c.metri / 1000)} km`, 'Avanti e indietro a riprendere le freccette'],
    ]} />
    <Elenco titolo="Per prendersi in giro" voci={[
      ['Fantasma del 180', c.fantasmiDel180, 'Due T20, poi la terza sbagliata'],
      ['Errori al doppio prima di chiudere', s.piuErroriPrimaDiChiudere?.valore ?? 0, 'Il record in un leg solo'],
      ['Bestia nera', c.bestiaNera?.nome, c.bestiaNera ? `${c.bestiaNera.perse} ${c.bestiaNera.perse === 1 ? 'persa' : 'perse'} su ${c.bestiaNera.partite}` : 'Non ha ancora perso contro nessuno'],
      ['Leg buttati', s.legButtati, 'Persi dopo aver tirato per chiudere'],
      ['Ascensore', c.ascensore && `${c.ascensore.prima} → ${c.ascensore.dopo}`, 'Il salto più grande tra due turni'],
      ['Turno della vergogna', c.turnoDellaVergogna?.valore, 'Il punteggio più basso senza sballare'],
      ['Vicino di casa', c.viciniDiCasa, 'Freccette nell’1 o nel 5 cercando punti'],
      ['Turni da 26', s.ventisei, 'Il classico 20, 5 e 1'],
      ['Volte rimasto a 2', s.volteRimastoA2, 'Resta solo il doppio 1'],
      ['Sballi', s.sballi],
      ['Fuori dal bersaglio', s.fuoriBersaglio],
    ]} />
  </>;
}

function Doppi({ perDoppio }: { perDoppio: Record<string, { tiri: number; centri: number }> }) {
  const righe = Object.entries(perDoppio).sort(([, a], [, b]) => b.tiri - a.tiri).slice(0, 6);
  if (!righe.length) return null;
  return (
    <Card>
      <Testo variante="sottotitolo">I doppi più tirati</Testo>
      <Testo variante="nota" colore="testoTenue">Contano i turni segnati freccetta per freccetta</Testo>
      {righe.map(([nome, { tiri, centri }]) => (
        <Barra key={nome} nome={settore(nome)!} valore={`${percentuale(centri / tiri)} · ${centri} su ${tiri}`} parte={centri / tiri} />
      ))}
    </Card>
  );
}

function Confronto({ partite, id, filtro, origine, io }: Omit<Props, 'unMese'>) {
  const avversari = useMemo(() => bilancioAvversari(partite, id, filtro), [partite, id, filtro]);
  const [scelto, scegli] = useState('');
  const rivale = avversari.find((a) => a.id === (scelto || io)) ?? avversari[0];
  const nome = partite.flatMap((p) => p.giocatori).find((g) => g.id === id)?.nome ?? '';
  const coppia = [{ id, nome }, rivale ?? { id: '', nome: '' }];
  // Io sempre a sinistra, da qualsiasi pagina si guardi.
  if (rivale?.id === io) coppia.reverse();
  const [a, b] = coppia;
  const coloreDi = useColoriPartita({ giocatori: coppia, origine: origine === 'online' ? 'online' : 'locale' });
  if (!rivale || filtro.avversari === 'bot') return avversari.length ? <Bilanci avversari={avversari} /> : null;
  const { vinteA, vinteB, righe, ultime } = confronto(partite, a.id, b.id);
  const scrivi = (g: { id: string; nome: string }) => (g.id === io ? 'Tu' : g.nome);

  return (
    <>
      <Card>
        {avversari.length > 1 && <Tendina titolo="Avversario" opzioni={avversari.map((x) => x.id)} valore={rivale.id} scegli={scegli}
          etichetta={(x) => 'Contro ' + (x === io ? 'di te' : avversari.find((y) => y.id === x)!.nome)} />}
        <View style={stili.nomi}>
          <Testo variante="sottotitolo" numberOfLines={1} style={[stili.nome, { color: suScuro(coloreDi(a.id)) }]}>{scrivi(a)}</Testo>
          <Testo variante="titolo" accessibilityLabel={`${vinteA} a ${vinteB}`}>{vinteA} – {vinteB}</Testo>
          <Testo variante="sottotitolo" numberOfLines={1} style={[stili.nome, stili.destra, { color: suScuro(coloreDi(b.id)) }]}>{scrivi(b)}</Testo>
        </View>
        <View style={stili.ultime}>
          {ultime.map((esito, i) => <Testo key={i} variante="bottone" colore={esito === 'V' ? 'suSecondario' : 'testo'}
            accessibilityLabel={esito === 'V' ? 'Vittoria' : 'Sconfitta'} style={[stili.esito, esito === 'V' && stili.vinta]}>{esito}</Testo>)}
        </View>
        <Testo variante="nota" colore="testoTenue" style={stili.centro}>Ultime sfide {a.id === io ? 'tue' : `di ${a.nome}`}, dalla più recente · V vinta, P persa</Testo>
      </Card>
      <Card style={stili.righe}>
        {righe.map((r, i) => <RigaDoppia key={r.voce} riga={r} coloreA={coloreDi(a.id)} coloreB={coloreDi(b.id)} prima={i === 0} />)}
      </Card>
      {avversari.length > 1 && <Bilanci avversari={avversari} />}
    </>
  );
}

function Bilanci({ avversari }: { avversari: ReturnType<typeof bilancioAvversari> }) {
  return <Elenco titolo="Contro tutti" voci={avversari.map((a) => [a.nome, `${a.vinte} – ${a.perse}`, `${a.partite} ${a.partite === 1 ? 'partita' : 'partite'}`])} />;
}

const stili = StyleSheet.create({
  nomi: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  nome: { flex: 1 },
  destra: { textAlign: 'right' },
  centro: { textAlign: 'center' },
  ultime: { flexDirection: 'row', justifyContent: 'center', gap: spazi.s },
  esito: { width: 36, lineHeight: 36, borderRadius: 18, overflow: 'hidden', textAlign: 'center', backgroundColor: colori.superficieAlta },
  vinta: { backgroundColor: colori.secondario },
  righe: { gap: 0, paddingVertical: spazi.xs },
});
