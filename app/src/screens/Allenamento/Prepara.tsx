import type { Giocatore, Minigioco } from '@dartcave/core';
import { proveDi, recordDi } from '@dartcave/stats';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { aSorte, GIOCHI, giroNuovo, inParole, minutiDi, nomeVariante, nuovoAllenamento, ROUTINE, variantiDi, type Passo } from '@/allenamento/catalogo';
import { idDi, nomeInPartita } from '@/profilo';
import { elencoAllenamenti, elencoGiocatori, salvaAllenamento } from '@/storage';
import { Bottone, Collegamento } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { Andamento, Riquadri } from '../Statistiche/pezzi';

async function leggi() {
  const [giocatori, allenamenti] = await Promise.all([elencoGiocatori(), elencoAllenamenti()]);
  return { giocatori, allenamenti };
}

/** In tanti il turno non torna più. */
const MASSIMO = 6;

/** Come si gioca, la variante e chi gioca. Con `routine` al posto delle regole c'è la fila dei minigiochi. `uscita` è la variante di un gioco uscito a sorte. */
export default function PreparaSchermata() {
  const { gioco: chiesto, routine: idRoutine, uscita } = useLocalSearchParams<{ gioco?: string; routine?: string; uscita?: string }>();
  const { dati, stato } = useArchivio(leggi);
  const [toccata, cambiaVariante] = useState<string>();
  const [ordine, ordina] = useState<string[]>();
  const [inCompagnia, conAltri] = useState(false);
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);
  const avvio = useRef(false);

  const routine = ROUTINE.find((r) => r.id === idRoutine);
  const gioco = chiesto && chiesto in GIOCHI ? (chiesto as Minigioco) : undefined;
  if (!routine && !gioco) return <Schermata><Testo colore="testoTenue">Allenamento non trovato</Testo></Schermata>;
  if (!dati) return <Schermata>{stato}</Schermata>;

  const io = dati.giocatori.find((g) => g.mio);
  const scelti = (ordine ?? (io ? [io.id] : [])).flatMap((id) => dati.giocatori.find((g) => g.id === id) ?? []);
  const ids = io ? idDi(io) : [];
  const ultima = gioco && proveDi(dati.allenamenti, ids, gioco).at(-1)?.al.variante;
  const variante = toccata ?? uscita ?? ultima ?? (gioco ? variantiDi(gioco)[0] : '');

  async function inizia() {
    if (!scelti.length || avvio.current) return;
    avvio.current = true;
    attendi(true);
    segnala(false);
    try {
      const chi = scelti.map((g) => ({ id: g.id, nome: nomeInPartita(g) }));
      const al = routine ? nuovoAllenamento(routine.passi[0], chi, giroNuovo(routine)) : nuovoAllenamento({ gioco: gioco!, variante }, chi);
      await salvaAllenamento(al);
      router.replace({ pathname: '/allenamento-gioco', params: { id: al.id } });
    } catch {
      avvio.current = false;
      attendi(false);
      segnala(true);
    }
  }

  return (
    <Schermata azioni={<>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Avvio non riuscito. Riprova.</Testo>}
      <Bottone testo={scelti.length ? 'Inizia' : 'Scegli chi gioca'} icona="play" disabled={!scelti.length || attesa} onPress={inizia} />
      {uscita && <Bottone testo="Un altro a sorte" icona="shuffle" variante="neutro" disabled={attesa} onPress={() => {
        const p = aSorte(gioco);
        cambiaVariante(undefined);
        router.setParams({ gioco: p.gioco, uscita: p.variante });
      }} />}
    </>}>
      <Intestazione titolo={routine?.nome ?? GIOCHI[gioco!].nome} sotto={routine ? `Circa ${minutiDi(routine.passi)} minuti` : `Circa ${minutiDi([{ gioco: gioco!, variante }])} minuti`} />
      <View style={s.sezioni}>
        {routine ? <Passi passi={routine.passi} /> : <>
          <Card style={s.regole}>
            <Testo variante="sottotitolo">Come si gioca</Testo>
            {GIOCHI[gioco!].regole.map((r, i) => (
              <View key={r} style={s.regola}>
                <Testo variante="sottotitolo" colore="secondarioVivo">{i + 1}</Testo>
                <Testo style={s.testo}>{r}</Testo>
              </View>
            ))}
          </Card>
          {variantiDi(gioco!).length > 1 && <View style={s.gruppo}>
            <Scelta titolo="Versione" opzioni={variantiDi(gioco!)} valore={variante} scegli={cambiaVariante} perRiga={2} etichetta={(v) => GIOCHI[gioco!].varianti[v].nome} />
            {!!GIOCHI[gioco!].varianti[variante].nota && <Testo variante="nota" colore="testoTenue">{GIOCHI[gioco!].varianti[variante].nota}</Testo>}
          </View>}
          <Storia prove={proveDi(dati.allenamenti, ids, gioco, variante)} />
        </>}
        <ChiGioca giocatori={dati.giocatori} scelti={scelti} aperto={inCompagnia || !io} apri={() => conAltri(true)} cambia={ordina} />
      </View>
    </Schermata>
  );
}

function Passi({ passi }: { passi: Passo[] }) {
  return (
    <Card style={s.regole}>
      <Testo variante="sottotitolo">In fila, uno dopo l’altro</Testo>
      {passi.map((p, i) => (
        <View key={i} style={s.regola}>
          <Testo variante="sottotitolo" colore="secondarioVivo">{i + 1}</Testo>
          <View style={s.testo}>
            <Testo variante="bottone">{GIOCHI[p.gioco].nome}</Testo>
            <Testo variante="nota" colore="testoTenue">{nomeVariante(p)} · circa {minutiDi([p])} minuti</Testo>
            <Testo variante="nota" colore="testoTenue">{GIOCHI[p.gioco].regole.slice(0, 2).join(' ')}</Testo>
          </View>
        </View>
      ))}
    </Card>
  );
}

/** I miei risultati in questa versione: record, ultima volta e come sta andando. */
function Storia({ prove }: { prove: ReturnType<typeof proveDi> }) {
  if (!prove.length) return null;
  const gioco = prove[0].al.gioco;
  const ultime = prove.slice(-6);
  return (
    <Gruppo titolo="I tuoi risultati">
      <Riquadri voci={[['Record', recordDi(prove)!.a.risultato], ['Ultima volta', prove.at(-1)!.a.risultato], ['Prove finite', prove.length]]} />
      {ultime.length > 1 && <Card>
        <Testo variante="nota" colore="testoTenue">{inParole(gioco, 2).includes('freccette') ? 'Freccette usate: più scende, meglio è' : 'Le ultime prove'}</Testo>
        <Andamento cosa="dei risultati" cifre={0} punti={ultime.map((p) => ({ nome: new Date(p.al.creataIl).toLocaleDateString('it-IT', { day: 'numeric', month: 'numeric' }), valore: p.a.risultato! }))} />
      </Card>}
    </Gruppo>
  );
}

function ChiGioca({ giocatori, scelti, aperto, apri, cambia }: { giocatori: Giocatore[]; scelti: Giocatore[]; aperto: boolean; apri: () => void; cambia: (ids: string[]) => void }) {
  const ids = scelti.map((g) => g.id);
  return (
    <Gruppo titolo="Chi gioca" azione={!aperto && giocatori.length > 1 && <Collegamento testo="Gioca con amici" onPress={apri} />}>
      {(aperto ? giocatori : scelti).map((g) => {
        const posto = ids.indexOf(g.id) + 1;
        return (
          <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} maglia={g.maglia} posto={posto} tu={!!g.mio} coda={aperto ? undefined : null}
            accessibilityRole="checkbox" accessibilityLabel={g.nome} accessibilityState={{ checked: posto > 0 }} disabled={!aperto || (!posto && ids.length >= MASSIMO)}
            onPress={() => cambia(posto ? ids.filter((id) => id !== g.id) : [...ids, g.id])} />
        );
      })}
      {aperto && <Testo variante="nota" colore="testoTenue">Si tira a turno, nell’ordine in cui li tocchi.</Testo>}
    </Gruppo>
  );
}

const s = StyleSheet.create({
  sezioni: { gap: spazi.l },
  gruppo: { gap: spazi.s },
  regole: { gap: spazi.sm },
  regola: { flexDirection: 'row', gap: spazi.sm, borderTopWidth: 1, borderTopColor: colori.linea, paddingTop: spazi.sm },
  testo: { flex: 1 },
});
