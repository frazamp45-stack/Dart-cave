import type { Partita } from '@dartcave/core';
import {
  andamento, bilancioAvversari, curiosita, statisticheGiocatore, statisticheSimpatiche, statisticheTorneo,
  TIRI_MINIMI_DOPPIO, type Curiosita, type FiltroStatistiche, type RecordPartita, type StatisticheSimpatiche,
} from '@dartcave/stats';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from '@/ui/Card';
import { Linguette } from '@/ui/Linguette';
import { decimali, percentuale } from '@/ui/numeri';
import { Pallino } from '@/ui/SceltaGiocatore';
import { Testo } from '@/ui/Testo';
import { colori, spazi, suScuro } from '@/ui/tema';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import { confronto } from './confronto';
import type { Origine } from './dati';
import { meseBreve } from './filtri';
import { Andamento, Barra, Elenco, Esito, Grande, RigaDoppia, Riquadri, type Voce } from './pezzi';

const schede = ['Riepilogo', 'Sfide', 'Tiro', 'Extra'] as const;
export type Scheda = typeof schede[number];

/** Dal più lungo: a parità di freccette vale di più. */
const formati = [501, 301, 170] as const;

type Props = {
  partite: Partita[];
  id: string;
  filtro: FiltroStatistiche;
  /** Con un solo mese l'andamento va per settimane. */
  unMese: boolean;
  origine: Origine;
  /** Chi usa l'app, se si sa: nel confronto sta a sinistra. */
  io?: string;
  nomi: Map<string, string>;
  /** Le sfide con le stesse persone giocate dall'altra parte, con gli ID di questa. */
  altrove?: Partita[];
  scheda: Scheda;
  cambiaScheda: (s: Scheda) => void;
};

const data = (r?: RecordPartita) => r && new Date(r.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
const settore = (doppio?: string) => (doppio === 'BULL' ? 'Bull' : doppio);
const su = (n: number, totale: number) => (totale ? `${n} su ${totale}` : undefined);

/** I numeri di un giocatore in quattro schede. `partite` sono già quelle scelte dai filtri. */
export function Prestazioni({ partite, id, filtro, unMese, origine, io, nomi, altrove, scheda, cambiaScheda }: Props) {
  const { s, torneo, simpatiche, altre, punti } = useMemo(() => ({
    s: statisticheGiocatore(partite, id, filtro),
    torneo: statisticheTorneo(partite, id, filtro),
    simpatiche: statisticheSimpatiche(partite, id, filtro),
    altre: curiosita(partite, id, filtro),
    punti: andamento(partite, id, unMese ? 'settimana' : 'mese', filtro).slice(-6),
  }), [partite, id, filtro, unMese]);
  const legCorto = s.legMigliore ? formati.find((f) => statisticheGiocatore(partite, id, { ...filtro, punteggioIniziale: f }).legMigliore === s.legMigliore) : undefined;
  const chiusure = Math.round((s.percentualeChiusura ?? 0) * s.freccetteAlDoppio);

  return (
    <>
      <Linguette opzioni={schede} valore={scheda} scegli={cambiaScheda} />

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
          ['Leg più corto', s.legMigliore && `${s.legMigliore} freccette`, legCorto && `Partendo da ${legCorto}`],
          ['Media in una partita', torneo.mediaMigliorePartita && decimali(torneo.mediaMigliorePartita.valore), data(torneo.mediaMigliorePartita)],
          ['Vittorie di fila', torneo.serieVittorieMigliore, `Adesso: ${torneo.serieVittorieAttuale}`],
          ...(torneo.legDa9Freccette ? [['Leg da 9 freccette', torneo.legDa9Freccette] as [string, number]] : []),
        ]} />
      </>}

      {scheda === 'Sfide' && <>
        <Sfide partite={partite} altrove={altrove} id={id} filtro={filtro} origine={origine} io={io} nomi={nomi} />
        <Elenco titolo="I leg" voci={[
          ['Vinti', su(s.legVinti, s.legGiocati)],
          ['Vinti iniziando', su(torneo.legIniziatiVinti, torneo.legIniziati)],
          ['Break', su(torneo.break, torneo.legIniziatiDaAltri), 'Vinti quando iniziava l’altro'],
          ['Differenza', torneo.differenzaLeg > 0 ? `+${torneo.differenzaLeg}` : torneo.differenzaLeg],
          ['Cappotti', torneo.cappotti, 'Partite vinte senza perdere un leg'],
        ]} />
      </>}

      {scheda === 'Tiro' && <>
        <Card>
          <Testo variante="sottotitolo">Turni alti</Testo>
          {([['Da 100 a 139', s.piu100], ['Da 140 a 179', s.piu140], ['180', s.centottanta]] as const).map(([nome, n]) => (
            <Barra key={nome} nome={nome} valore={String(n)} parte={n / Math.max(1, s.piu100, s.piu140, s.centottanta)} />
          ))}
        </Card>
        <Doppi perDoppio={simpatiche.perDoppio} />
        <Elenco titolo="In totale" voci={[
          ['Turno migliore', s.turnoMigliore],
          ['Chiusure da 100 in su', s.chiusureDa100],
          ...(torneo.piu180InPartita ? [['Più 180 in una partita', torneo.piu180InPartita.valore, data(torneo.piu180InPartita)] as Voce] : []),
          ['Freccette tirate', s.freccetteTotali],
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

/** Prima il bilancio con ognuno; toccandone uno si apre il confronto. I bot hanno solo il bilancio. */
function Sfide({ partite, altrove = [], id, filtro, origine, io, nomi }: Pick<Props, 'partite' | 'altrove' | 'id' | 'filtro' | 'origine' | 'io' | 'nomi'>) {
  const avversari = useMemo(() => bilancioAvversari(partite, id, filtro), [partite, id, filtro]);
  const altri = useMemo(() => new Map(bilancioAvversari(altrove, id, filtro).map((a) => [a.id, a])), [altrove, id, filtro]);
  const [scelto, scegli] = useState('');
  // Gli stessi colori della classifica: dipendono da tutti, non solo da chi si confronta.
  const tutti = useMemo(() => [...nomi].map(([g, nome]) => ({ id: g, nome })).sort((a, b) => a.id.localeCompare(b.id)), [nomi]);
  const coloreDi = useColoriPartita({ giocatori: tutti, origine: origine === 'online' ? 'online' : 'locale' });
  const bot = filtro.avversari === 'bot';
  const rivale = bot ? undefined : avversari.find((a) => a.id === (scelto || io)) ?? avversari[0];
  const scrivi = (g: string, nome: string) => (g === io ? 'Tu' : nomi.get(g) ?? nome);
  const nota = (a: (typeof avversari)[number]) => {
    const altro = altri.get(a.id);
    const quante = `${a.partite} ${a.partite === 1 ? 'partita' : 'partite'}`;
    return altro ? `${quante} · con quelle ${origine === 'online' ? 'locali' : 'online'} ${a.vinte + altro.vinte} – ${a.perse + altro.perse}` : quante;
  };
  if (!avversari.length) return null;

  return (
    <>
      <Card style={stili.avversari}>
        <View style={stili.intestazione}>
          <Testo variante="sottotitolo">{bot ? 'I bot affrontati' : 'Gli avversari'}</Testo>
          <Testo variante="nota" colore="testoTenue">Vinte – perse</Testo>
        </View>
        {avversari.map((a) => {
          const attivo = a.id === rivale?.id;
          const tinta = attivo ? 'suSecondario' : 'testo';
          return (
            <Pressable key={a.id} disabled={bot} accessibilityRole={bot ? undefined : 'radio'} accessibilityState={bot ? undefined : { checked: attivo }}
              onPress={() => scegli(a.id)} style={({ pressed }) => [stili.avversario, attivo ? stili.attivo : stili.bordo, pressed && stili.premuto]}>
              {!bot && <Pallino colore={coloreDi(a.id)} />}
              <View style={stili.nome}>
                <Testo variante="bottone" colore={tinta} numberOfLines={1}>{scrivi(a.id, a.nome)}</Testo>
                <Testo variante="nota" colore={attivo ? 'suSecondario' : 'testoTenue'}>{nota(a)}</Testo>
              </View>
              <Testo variante="titolo" colore={tinta} accessibilityRole="none">{a.vinte} – {a.perse}</Testo>
            </Pressable>
          );
        })}
      </Card>
      {rivale && <Confronto partite={partite} id={id} rivale={rivale.id} io={io} scrivi={scrivi} coloreDi={coloreDi} />}
    </>
  );
}

function Confronto({ partite, id, rivale, io, scrivi, coloreDi }: {
  partite: Partita[]; id: string; rivale: string; io?: string; scrivi: (id: string, nome: string) => string; coloreDi: (id: string) => string;
}) {
  // Io sempre a sinistra, da qualsiasi pagina si guardi.
  const [a, b] = rivale === io ? [rivale, id] : [id, rivale];
  const { righe, ultime } = confronto(partite, a, b);
  const nome = (g: string) => scrivi(g, partite.flatMap((p) => p.giocatori).find((x) => x.id === g)?.nome ?? '');
  return (
    <Card style={stili.righe}>
      <View style={stili.nomi}>
        <Testo variante="sottotitolo" numberOfLines={1} style={[stili.nome, { color: suScuro(coloreDi(a)) }]}>{nome(a)}</Testo>
        <Testo variante="sottotitolo" numberOfLines={1} style={[stili.nome, stili.destra, { color: suScuro(coloreDi(b)) }]}>{nome(b)}</Testo>
      </View>
      {righe.map((r, i) => <RigaDoppia key={r.voce} riga={r} coloreA={coloreDi(a)} coloreB={coloreDi(b)} prima={i === 0} />)}
      <View style={[stili.ultime, stili.bordo]}>
        {ultime.map((esito, i) => <Esito key={i} esito={esito} />)}
      </View>
      <Testo variante="nota" colore="testoTenue" style={stili.centro}>Ultime sfide {a === io ? 'tue' : `di ${nome(a)}`}, dalla più recente · V vinta, P persa</Testo>
    </Card>
  );
}

const stili = StyleSheet.create({
  avversari: { gap: 0, paddingHorizontal: 0, paddingBottom: 0, overflow: 'hidden' },
  intestazione: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: spazi.m, paddingBottom: spazi.s },
  avversario: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: 64, paddingVertical: spazi.s, paddingHorizontal: spazi.m },
  attivo: { backgroundColor: colori.secondario },
  bordo: { borderTopWidth: 1, borderTopColor: colori.linea },
  premuto: { opacity: 0.7 },
  nomi: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  nome: { flex: 1 },
  destra: { textAlign: 'right' },
  centro: { textAlign: 'center' },
  ultime: { flexDirection: 'row', justifyContent: 'center', gap: spazi.s, paddingVertical: spazi.sm },
  righe: { gap: 0 },
});
