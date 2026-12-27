import Feather from '@expo/vector-icons/Feather';
import { classifica, partiteFiltrate, settimaneInTesta, type CategoriaClassifica } from '@dartcave/stats';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Fila } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { decimali, percentuale } from '@/ui/numeri';
import { Pallino } from '@/ui/SceltaGiocatore';
import { Tendina } from '@/ui/Tendina';
import { Testo } from '@/ui/Testo';
import { Tu } from '@/ui/Tu';
import { colori, misure, raggio, spazi } from '@/ui/tema';
import { useColoriPartita } from '../Gioco/useColoriPartita';
import type { Dati, Origine } from './dati';
import { filtroDi, meseCorrente, nomePeriodo, nomePunteggio, periodi, punteggi, type Periodo, type Punteggio } from './filtri';

/** Con meno partite nel periodo non si entra in classifica: una sola serata fortunata non basta. */
export const MINIMO_PARTITE = 5;

const categorie: Record<CategoriaClassifica, string> = {
  media: 'Media', centottanta: '180', partiteVinte: 'Vinte', percentualeVittorie: '% vittorie',
  percentualeChiusura: 'Al doppio', chiusuraMigliore: 'Chiusura', mediaPrime9: 'Prime 9',
};
const voci = Object.keys(categorie) as CategoriaClassifica[];

const scrivi = (c: CategoriaClassifica, v: number) =>
  c.startsWith('percentuale') ? percentuale(v) : c.startsWith('media') ? decimali(v) : String(v);
const partiteDi = (n: number) => `${n} ${n === 1 ? 'partita' : 'partite'}`;
const settimaneDi = (n: number) => `${n} ${n === 1 ? 'settimana' : 'settimane'} in testa`;

/** La classifica di un mese, di un anno o di sempre. Toccando un nome si aprono i suoi numeri. */
export function Classifica({ dati, origine }: { dati: Dati; origine: Origine }) {
  const { partite, nomi, io } = dati;
  const [periodo, scegliPeriodo] = useState<Periodo>(meseCorrente);
  const [punteggio, scegliPunteggio] = useState<Punteggio>('tutti');
  const [categoria, scegliCategoria] = useState<CategoriaClassifica>('media');
  const giocatori = useMemo(() => [...nomi].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.id.localeCompare(b.id)), [nomi]);
  const coloreDi = useColoriPartita({ giocatori, origine: origine === 'online' ? 'online' : 'locale' });

  const { primi, altri, fuori } = useMemo(() => {
    const ids = giocatori.map((g) => g.id);
    const filtro = filtroDi(periodo, punteggio);
    const righe = classifica(partite, ids, categoria, filtro, MINIMO_PARTITE);
    const testa = righe.filter((r) => r.posizione === 1 && r.valore > 0);
    const dentro = new Set(righe.map((r) => r.giocatoreId));
    return {
      primi: testa,
      altri: righe.filter((r) => !testa.includes(r)),
      fuori: ids.filter((id) => !dentro.has(id)).map((id) => ({ id, n: partiteFiltrate(partite, id, filtro).length })).filter((x) => x.n > 0),
    };
  }, [partite, giocatori, periodo, punteggio, categoria]);

  const settimane = useMemo(() => {
    const valide = giocatori.flatMap((g) => partiteFiltrate(partite, g.id, filtroDi('sempre', punteggio)));
    return settimaneInTesta([...new Set(valide)], giocatori.map((g) => g.id), categoria, { minimoPartite: MINIMO_PARTITE, fino: new Date() });
  }, [partite, giocatori, punteggio, categoria]);

  const apri = (giocatore: string) => router.push({
    pathname: '/statistiche-giocatore', params: { giocatore, origine, periodo, punteggio },
  });
  const nome = (id: string) => nomi.get(id)!;
  const giocato = !!io && partite.some((p) => p.stato === 'finita' && p.giocatori.some((g) => g.id === io));
  const nota = (id: string, n: number) => partiteDi(n) + (settimane[id] ? ` · ${settimane[id]} sett. in testa` : '');

  return (
    <>
      <Fila>
        <Tendina titolo="Periodo" opzioni={periodi(partite)} valore={periodo} scegli={scegliPeriodo} etichetta={nomePeriodo} />
        <Tendina titolo="Punteggio" opzioni={punteggi} valore={punteggio} scegli={scegliPunteggio} etichetta={nomePunteggio} />
      </Fila>
      {giocato && <Pressable accessibilityRole="button" onPress={() => apri(io)} style={({ pressed }) => [stili.mie, pressed && stili.premuta]}>
        <Pallino colore={coloreDi(io)} />
        <Testo variante="bottone" style={stili.nome}>Le mie statistiche</Testo>
        <Feather accessible={false} name="chevron-right" size={18} color={colori.testoTenue} />
      </Pressable>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={stili.fuori} contentContainerStyle={stili.categorie}>
        {voci.map((c) => (
          <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: c === categoria }} onPress={() => scegliCategoria(c)}
            style={[stili.categoria, c === categoria && stili.attiva]}>
            <Testo variante="bottone" colore={c === categoria ? 'suSecondario' : 'testo'}>{categorie[c]}</Testo>
          </Pressable>
        ))}
      </ScrollView>

      {primi.length > 0 && (
        <Card style={stili.testa}>
          <Testo variante="etichetta" colore="suSecondario">In testa · {nomePeriodo(periodo)}</Testo>
          {primi.map((r) => (
            <Pressable key={r.giocatoreId} accessibilityRole="button" accessibilityHint="Apre le sue statistiche" onPress={() => apri(r.giocatoreId)} style={stili.primo}>
              <View style={stili.nome}>
                <View style={stili.conTu}>
                  <Testo variante="titolo" colore="suSecondario" numberOfLines={1} adjustsFontSizeToFit style={stili.stretto}>{nome(r.giocatoreId)}</Testo>
                  {r.giocatoreId === io && <Tu />}
                </View>
                <Testo variante="nota" colore="suSecondario">
                  {partiteDi(r.partite)}{settimane[r.giocatoreId] ? ` · ${settimaneDi(settimane[r.giocatoreId])}` : ''}
                </Testo>
              </View>
              <Testo variante={primi.length > 1 ? 'titolo' : 'enorme'} colore="suSecondario" accessibilityRole="none">{scrivi(categoria, r.valore)}</Testo>
            </Pressable>
          ))}
        </Card>
      )}

      {altri.length + fuori.length > 0 && (
        <Card style={stili.elenco}>
          {altri.map((r, i) => (
            <Riga key={r.giocatoreId} posto={String(r.posizione)} tu={r.giocatoreId === io} nome={nome(r.giocatoreId)} nota={nota(r.giocatoreId, r.partite)}
              colore={coloreDi(r.giocatoreId)} valore={scrivi(categoria, r.valore)} prima={i === 0} onPress={() => apri(r.giocatoreId)} />
          ))}
          {fuori.map(({ id, n }, i) => (
            <Riga key={id} posto="–" tu={id === io} nome={nome(id)} colore={coloreDi(id)} prima={!altri.length && i === 0} onPress={() => apri(id)}
              nota={n < MINIMO_PARTITE ? `${partiteDi(n)} · ne ${MINIMO_PARTITE - n === 1 ? 'manca 1' : `mancano ${MINIMO_PARTITE - n}`} per entrare` : `${partiteDi(n)} · dato non ancora disponibile`} />
          ))}
        </Card>
      )}

      {!primi.length && !altri.length && !fuori.length && (
        <Card>
          <Testo variante="sottotitolo">Nessuna partita</Testo>
          <Testo colore="testoTenue">Qui non si è ancora giocato. Cambia periodo o punteggio.</Testo>
        </Card>
      )}
      <Testo variante="nota" colore="testoTenue">
        Si entra in classifica con {MINIMO_PARTITE} partite nel periodo. Ogni settimana è in testa chi è primo nelle ultime quattro.
      </Testo>
    </>
  );
}

function Riga({ posto, nome, nota, colore, valore, prima, tu, onPress }: {
  posto: string; nome: string; nota: string; colore: string; valore?: string; prima: boolean; tu: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Apre le sue statistiche" onPress={onPress}
      style={({ pressed }) => [stili.riga, !prima && stili.bordo, tu && [stili.mia, { borderLeftColor: colore }], pressed && stili.premuta]}>
      <Testo variante="sottotitolo" colore="testoTenue" style={stili.posto}>{posto}</Testo>
      <Pallino colore={colore} />
      <View style={stili.nome}>
        <View style={stili.conTu}>
          <Testo variante="bottone" numberOfLines={1} style={stili.stretto}>{nome}</Testo>
          {tu && <Tu />}
        </View>
        <Testo variante="nota" colore="testoTenue">{nota}</Testo>
      </View>
      {!!valore && <Testo variante="titolo" colore="secondarioVivo" accessibilityRole="none">{valore}</Testo>}
      <Feather accessible={false} name="chevron-right" size={18} color={colori.testoTenue} />
    </Pressable>
  );
}

const stili = StyleSheet.create({
  // Le categorie scorrono fino al bordo dello schermo.
  fuori: { marginHorizontal: -spazi.m, flexGrow: 0 },
  categorie: { paddingHorizontal: spazi.m, gap: spazi.s },
  categoria: { minHeight: misure.tocco, minWidth: misure.tocco, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spazi.m, borderRadius: raggio.bottone, backgroundColor: colori.superficieAlta },
  attiva: { backgroundColor: colori.secondario },
  testa: { backgroundColor: colori.secondario, gap: spazi.xs },
  primo: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  nome: { flex: 1 },
  elenco: { gap: 0, padding: 0, overflow: 'hidden' },
  conTu: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  stretto: { flexShrink: 1 },
  mie: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: misure.bottone, paddingHorizontal: spazi.m, borderRadius: raggio.bottone, backgroundColor: colori.superficieAlta },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: 64, paddingVertical: spazi.s, paddingHorizontal: spazi.m },
  // Il bordo colorato entra nel margine: i nomi restano in colonna.
  mia: { backgroundColor: colori.superficieAlta, borderLeftWidth: 4, paddingLeft: spazi.m - 4 },
  bordo: { borderTopWidth: 1, borderTopColor: colori.linea },
  posto: { width: 20, textAlign: 'center' },
  premuta: { opacity: 0.7 },
});
