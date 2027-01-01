import { annullaAllenamento, classificaAllenamento, menoEMeglio, obiettiviDi, TENTATIVI, type Allenamento } from '@dartcave/core';
import { proveDi, recordDi } from '@dartcave/stats';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GIOCHI, inParole, nomeCompleto, nuovoAllenamento, passoDopo, ROUTINE } from '@/allenamento/catalogo';
import { idDi } from '@/profilo';
import { elencoAllenamenti, elencoGiocatori, eliminaAllenamento, salvaAllenamento } from '@/storage';
import { Bottone, Fila } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Dialogo } from '@/ui/Dialogo';
import { percentuale } from '@/ui/numeri';
import { Pallino } from '@/ui/SceltaGiocatore';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import { Elenco, Grande, type Voce } from '../Statistiche/pezzi';

async function leggi() {
  const [allenamenti, giocatori] = await Promise.all([elencoAllenamenti(), elencoGiocatori()]);
  return { allenamenti, giocatori };
}
type Dati = Awaited<ReturnType<typeof leggi>>;

/** Com'è andato un allenamento: risultato, record e, in una routine, il passo dopo. */
export default function FineAllenamento() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { dati, stato } = useArchivio(useCallback(leggi, []));
  const al = dati?.allenamenti.find((x) => x.id === id);
  if (!dati || !al) return <Schermata>{dati ? <Testo colore="testoTenue">Allenamento non trovato</Testo> : stato}</Schermata>;
  return <Riepilogo al={al} dati={dati} />;
}

function Riepilogo({ al, dati }: { al: Allenamento; dati: Dati }) {
  const coloreDi = useColoriPartita(al);
  const [conferma, chiedi] = useState(false);
  const [errore, segnala] = useState(false);
  const avvio = useRef(false);
  const fila = classificaAllenamento(al);
  const insieme = fila.length > 1;
  const nomeDi = (gid: string) => al.giocatori.find((g) => g.id === gid)!.nome;
  const primi = fila.filter((a) => a.posto === 1);
  const dopo = passoDopo(al);
  const routine = al.routine && ROUTINE.find((r) => r.id === al.routine!.id);

  /** Il record di ognuno prima di questa prova. */
  const primaDi = (gid: string) => {
    const g = dati.giocatori.find((x) => x.id === gid);
    return recordDi(proveDi(dati.allenamenti.filter((x) => x.id !== al.id && x.creataIl < al.creataIl), g ? idDi(g) : [gid], al.gioco, al.variante))?.a.risultato;
  };
  const batte = (nuovo: number, vecchio: number) => (menoEMeglio(al.gioco) ? nuovo < vecchio : nuovo > vecchio);

  /** Una cosa alla volta, e se il salvataggio non riesce si può riprovare. */
  async function fai(azione: () => Promise<void>) {
    if (avvio.current) return;
    avvio.current = true;
    segnala(false);
    try {
      await azione();
    } catch {
      segnala(true);
    } finally {
      avvio.current = false;
    }
  }
  const gioca = (nuovo: Allenamento) => fai(async () => {
    await salvaAllenamento(nuovo);
    router.replace({ pathname: '/allenamento-gioco', params: { id: nuovo.id } });
  });
  const ancora = () => gioca(nuovoAllenamento({ gioco: al.gioco, variante: al.variante }, al.giocatori));
  const elimina = () => fai(async () => {
    await eliminaAllenamento(al.id);
    router.back();
  });

  const a = fila[0];
  const vecchio = primaDi(a.giocatoreId);
  const nuovoRecord = !insieme && a.risultato !== undefined && !a.eliminato && vecchio !== undefined && batte(a.risultato, vecchio);
  return (
    <Schermata azioni={<>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Non sono riuscito a salvare. Riprova.</Testo>}
      {dopo ? <Bottone testo={`Avanti: ${GIOCHI[dopo.passo.gioco].nome}`} icona="arrow-right" onPress={() => gioca(nuovoAllenamento(dopo.passo, al.giocatori, dopo.routine))} />
        : <Bottone testo={routine ? 'Ho finito' : 'Ancora una'} icona={routine ? 'check' : 'rotate-cw'} onPress={() => (routine ? router.back() : void ancora())} />}
      <Fila>
        <Bottone testo="Correggi tiro" icona="corner-up-left" variante="neutro" affiancato onPress={() => gioca(annullaAllenamento(al))} />
        {(dopo || !routine) && <Bottone testo="Basta così" icona="x" variante="neutro" affiancato onPress={() => router.back()} />}
      </Fila>
    </>}>
      <Intestazione titolo={nuovoRecord ? 'Nuovo record!' : routine ? routine.nome : 'Com’è andata'} sotto={nomeCompleto(al)} />
      {insieme ? (
        <Card style={s.card}>
          <Testo variante="sottotitolo">{primi.length > 1 ? 'Pareggio' : `Vince ${nomeDi(a.giocatoreId)}${a.shanghai && al.gioco === 'shanghai' ? ' con uno Shanghai' : ''}`}</Testo>
          {fila.map((g) => (
            <View key={g.giocatoreId} style={s.riga}>
              <Testo variante="sottotitolo" colore="testoTenue" style={s.posto}>{g.posto}°</Testo>
              <Pallino colore={coloreDi(g.giocatoreId)} />
              <Testo style={s.nome} numberOfLines={1}>{nomeDi(g.giocatoreId)}</Testo>
              <Testo variante="sottotitolo">{g.risultato !== undefined ? inParole(al.gioco, g.risultato) : menoEMeglio(al.gioco) ? `${g.passo} su ${g.passi}` : inParole(al.gioco, g.punti)}</Testo>
            </View>
          ))}
        </Card>
      ) : (
        <Grande nome={menoEMeglio(al.gioco) ? 'Freccette' : al.gioco === 'caso' ? `Chiuse su ${TENTATIVI}` : al.gioco === 'scala' ? 'La più alta chiusa' : 'Punti'}
          valore={al.gioco === 'scala' && !a.risultato ? '–' : String(a.risultato)}
          lato={['Record', vecchio === undefined ? 'Il primo' : nuovoRecord ? `Era ${vecchio}` : vecchio]} />
      )}
      {!insieme && <Dettagli al={al} a={a} />}
      {routine && <Passi al={al} dati={dati} />}
      <Bottone testo="Cancella questa prova" icona="trash-2" variante="pericolo" onPress={() => chiedi(true)} />
      {conferma && (
        <Dialogo titolo="Cancellare questa prova?" testo="Sparisce dai tuoi risultati e dal record." onChiudi={() => chiedi(false)}>
          <Bottone testo="No, tienila" onPress={() => chiedi(false)} />
          <Bottone testo="Sì, cancella" icona="trash-2" variante="pericolo" onPress={() => void elimina()} />
        </Dialogo>
      )}
    </Schermata>
  );
}

function Dettagli({ al, a }: { al: Allenamento; a: ReturnType<typeof classificaAllenamento>[number] }) {
  if (al.gioco === 'caso' || al.gioco === 'scala') return (
    <Card style={s.card}>
      <Testo variante="sottotitolo">Le tue chiusure</Testo>
      <View style={s.chiusure}>
        {a.tentativi.map((t, i) => (
          <View key={i} accessible accessibilityLabel={`${t.punti} ${t.chiuso ? 'chiuso' : 'mancato'}`} style={[s.chiusura, t.chiuso && s.chiusa]}>
            <Testo variante="sottotitolo" colore={t.chiuso ? 'suSecondario' : 'testoTenue'} maxFontSizeMultiplier={1.15}>{t.punti}</Testo>
          </View>
        ))}
      </View>
    </Card>
  );
  const voci: Voce[] = al.gioco === 'punti' ? [['Media a turno', Math.round((a.punti / a.freccette) * 3)]]
    : [['Freccette a segno', `${a.prese} su ${a.freccette}`], ['Precisione', percentuale(a.prese / a.freccette)]];
  if (menoEMeglio(al.gioco)) {
    const o = obiettiviDi(al).map((x) => (x.tipo === 'doppio' ? (x.settore === 25 ? 'Bull' : `D${x.settore}`) : x.tipo === 'numero' ? (x.settore === 25 ? 'Bull' : String(x.settore)) : ''));
    const duro = a.perPasso.indexOf(Math.max(...a.perPasso));
    const primi = a.perPasso.filter((n) => n === 1).length;
    voci.push(['Presi al primo colpo', primi]);
    if (a.perPasso[duro] > 1) voci.push(['Il più duro', o[duro], `${a.perPasso[duro]} freccette`]);
  }
  if (al.gioco === 'shanghai') voci.push(['Shanghai', a.shanghai]);
  return <Elenco titolo="Nei dettagli" voci={voci} />;
}

/** I minigiochi di questa routine: quelli fatti con il risultato, gli altri da fare. */
function Passi({ al, dati }: { al: Allenamento; dati: Dati }) {
  const { giro, id, passo } = al.routine!;
  const voci = ROUTINE.find((r) => r.id === id)!.passi.map((p, i): Voce => {
    const fatto = dati.allenamenti.find((x) => x.routine?.giro === giro && x.routine.passo === i && x.stato === 'finita');
    const primo = fatto && classificaAllenamento(fatto)[0];
    const nome = al.giocatori.length > 1 && primo ? `${al.giocatori.find((g) => g.id === primo.giocatoreId)!.nome}: ` : '';
    return [`${i + 1}. ${GIOCHI[p.gioco].nome}`, primo?.risultato !== undefined ? nome + inParole(p.gioco, primo.risultato) : i === passo + 1 ? 'Adesso' : 'Dopo'];
  });
  return <Elenco titolo="La routine" voci={voci} />;
}

const s = StyleSheet.create({
  card: { gap: spazi.sm },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s, paddingTop: spazi.sm, borderTopWidth: 1, borderTopColor: colori.linea },
  posto: { width: 32 },
  nome: { flex: 1 },
  chiusure: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  chiusura: { flexGrow: 1, flexBasis: '17%', minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colori.superficieAlta },
  chiusa: { backgroundColor: colori.secondario },
});
