import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { annullaUltimaFreccetta, annullaUltimoTurno, statoPartita, type Freccetta, type Giocatore, type InputTurno, type Partita } from '@dartcave/core';
import { turniPartita } from '@dartcave/stats';
import type { PartitaOnline, Stanza } from '../../../../online/gioco';
import { client, correggi, invia } from '@/online/client';
import { sfideFinite } from '@/online/finite';
import { seguiPresenze, usePresenze } from '@/online/presenza';
import { profiloOnline } from '@/online/profili';
import { useAzioni } from '@/online/useAzioni';
import { useSessione } from '@/online/useSessione';
import { useSincronizzazione } from '@/online/useSincronizzazione';
import { useTiriInDiretta } from '@/online/useTiriInDiretta';
import { soprannomeAccanto } from '@/profilo';
import { elencoGiocatori } from '@/storage';
import { caricaImpostazioniSuoni, voceDi, type ImpostazioniSuoni } from '@/suoni';
import { Bottone, Fila } from '@/ui/Bottone';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, suScuro } from '@/ui/tema';
import { annunciaTrofei } from '@/trofei/annunci';
import { Riepilogo } from '../FinePartita/Riepilogo';
import { assegnaColori } from '../Gioco/colori';
import { MenuUscita } from '../Gioco/MenuUscita';
import { Prematch } from '../Gioco/Prematch';
import { Tavolo } from '../Gioco/Tavolo';
import { TiriBot } from '../Gioco/TiriBot';
import { useSuonoTasto } from '../Gioco/effetti';
import { comandoTurno } from '../Online/comando';
import { AzioneRivincita } from '../Online/SchedaStanza';
import { ChiIniziaOnline } from './ChiIniziaOnline';

/** A che punto è la partita. Resta uguale se l'altro cambia il suo ultimo tiro: le freccette già segnate non si perdono. */
const posto = (p: Partita) => [p.set.length, p.set.at(-1)!.legs.length, turniPartita(p).length].join('/');

const tornaAOnline = () => router.dismissTo('/online');

/** Una sfida online, con lo stesso tavolo della partita locale. Si apre con `id` della stanza. */
export default function OnlinePartita() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const sessione = useSessione();
  if (!client || !id || sessione === null) return <NonDisponibile />;
  if (!sessione) return <Caricamento />;
  return <Sfida key={id} id={id} utente={sessione.user.id} />;
}

function Sfida({ id, utente }: { id: string; utente: string }) {
  const { dati, errore, aggiorna } = useSincronizzazione(id);
  const { attesa, avviso, esegui } = useAzioni(aggiorna);
  const elenco = dati?.amici;
  useEffect(() => {
    if (elenco) seguiPresenze(utente, elenco);
  }, [utente, elenco]);

  const stanza = dati?.stanze.find((s) => s.id === id);
  if (!stanza?.partita) return dati ? <NonDisponibile /> : <Caricamento errore={errore} />;
  return (
    <Gioco stanza={stanza as Stanza & { partita: PartitaOnline }} utente={utente} errore={errore} avviso={avviso} esegui={esegui}
      rivincita={
        <AzioneRivincita fine={stanza} utente={utente} amici={dati!.amici} occupato={attesa || errore} esegui={esegui}
          attive={dati!.stanze.filter((s) => s.fase === 'invito' || s.fase === 'in_corso')}
          entra={(nuova) => router.replace({ pathname: '/online-partita', params: { id: nuova } })} />
      } />
  );
}

type Props = {
  stanza: Stanza & { partita: PartitaOnline };
  utente: string;
  errore: boolean;
  avviso: string;
  esegui: (azione: () => Promise<void>) => Promise<boolean>;
  rivincita: React.ReactNode;
};

function Gioco({ stanza, utente, errore, avviso, esegui, rivincita }: Props) {
  // Con lo schermo spento l'app si ferma: né tiri dell'altro né vibrazione.
  useKeepAwake();
  // Il mio tiro si vede subito, senza aspettare il server. Se l'invio non riesce si torna indietro.
  // Vale dalla revisione in cui ho tirato fino a `fino`: una correzione ne fa due.
  const [mia, anticipa] = useState<{ revisione: number; fino: number; partita: Partita } | null>(null);
  // Le freccette valgono solo per il turno in cui sono state segnate.
  const [segnate, segna] = useState<{ posto: string; freccette: Freccetta[] }>({ posto: '', freccette: [] });
  // La revisione in cui ho cominciato a cambiare il mio ultimo tiro. Se l'altro tira intanto, non vale più.
  const [correzione, correggiDa] = useState<number | null>(null);
  const [finita, concludi] = useState(false);
  const [uscita, chiediUscita] = useState(false);
  // Chi entra quando è già deciso non rivede il sorteggio.
  const [assistito, assisti] = useState(false);
  const [avvioFatto, chiudiAvvio] = useState(false);
  const [prematchFatto, saltaPrematch] = useState(false);
  const [giocatori, mostraGiocatori] = useState<Giocatore[]>([]);
  const [suoni, impostaSuoni] = useState<ImpostazioniSuoni | null>(null);
  const [storico, mostraStorico] = useState<Partita[]>();

  const visti = usePresenze();
  // Chi riapre una sfida già finita non rivede gli avvisi dei trofei.
  const giocata = useRef(stanza.fase === 'in_corso');

  // Il mio Profilo, e gli audio dei giocatori di questo telefono con lo stesso nome degli amici.
  useEffect(() => {
    elencoGiocatori().then(mostraGiocatori).catch(() => {})
      .finally(() => caricaImpostazioniSuoni().then(impostaSuoni));
    sfideFinite(utente).then(mostraStorico, () => mostraStorico([]));
  }, [utente]);

  const server = stanza.partita;
  // Dopo la conferma resta la mia copia dello stesso tiro: ha anche le singole freccette.
  const inViaggio = !!mia && stanza.revisione >= mia.revisione && stanza.revisione <= mia.fino && stanza.fase !== 'abbandonata';
  const valida = mia && (inViaggio
    || mia.partita.stato === server.stato && turniPartita(mia.partita).length === turniPartita(server).length);
  // Il mio ultimo tiro si cambia finché l'altro non ha finito il suo. Si guarda quello confermato dal server.
  const ultimo = turniPartita(server).at(-1);
  const correggibile = ultimo?.giocatoreId === utente && stanza.fase !== 'abbandonata' && !inViaggio;
  const corregge = correggibile && correzione === stanza.revisione;
  const partita = corregge ? annullaUltimoTurno(server) : valida ? mia.partita : server;
  const mie = segnate.posto === posto(partita) ? segnate.freccette : [];
  // All'altro arrivano le freccette del turno che il server aspetta, anche l'ultima mentre è in viaggio.
  const inDiretta = useTiriInDiretta(stanza.id, stanza.revisione, segnate.posto === posto(server) ? segnate.freccette : []);
  const altro = partita.giocatori.find((g) => g.id === statoPartita(partita).giocatoreDiTurnoId && g.id !== utente);
  const sue = altro ? inDiretta : [];
  const freccette = altro ? sue : mie;

  // Ogni freccetta che arriva suona come i miei tasti.
  const colpo = useSuonoTasto();
  const sentite = useRef(0);
  useEffect(() => {
    if (sue.length > sentite.current) colpo();
    sentite.current = sue.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sue.length]);

  const profili = partita.giocatori.map((g) => profiloOnline(g, giocatori, visti));
  const tavolozza = assegnaColori(profili.map((p) => p.colore), coloriGiocatori, profili.findIndex((p) => p.io));
  const coloreDi = (gid: string) => tavolozza[Math.max(0, partita.giocatori.findIndex((g) => g.id === gid))];

  /** Il turno completo parte da solo. */
  async function gioca(input: InputTurno, nuova: Partita) {
    const { revisione } = stanza;
    // Una correzione toglie il tiro vecchio e manda subito quello nuovo.
    const prima = corregge ? annullaUltimoTurno(server) : server;
    const fino = corregge ? revisione + 1 : revisione;
    const comando = comandoTurno({ id: stanza.id, revisione: fino }, prima, input);
    // Se l'invio non riesce le freccette sono ancora lì, pronte da rimandare.
    segna({ posto: posto(prima), freccette: input.tipo === 'freccette' ? input.freccette : [] });
    anticipa({ revisione, fino, partita: nuova });
    correggiDa(null);
    const inviato = await esegui(async () => {
      if (corregge) await correggi(stanza.id, revisione);
      await invia(comando);
    });
    if (!inviato) anticipa(null);
  }

  // L'altro ha ripreso la sua chiusura: si torna a giocare, e la prossima volta si festeggia di nuovo.
  if (finita && partita.stato === 'in_corso') concludi(false);
  if (server.avvio && !server.avvio.inizia && !assistito) assisti(true);

  /** Come Annulla in locale: si toglie l'ultima freccetta, le altre restano. Il server tiene il tiro vecchio finché il nuovo non è completo. */
  function cambiaTiro() {
    // La mia copia ha le singole freccette anche quando il server non le salva.
    const { partita: prima, freccette: rimaste } = annullaUltimaFreccetta(valida ? mia.partita : server);
    segna({ posto: posto(prima), freccette: rimaste });
    correggiDa(stanza.revisione);
  }

  async function abbandona() {
    if (!(await esegui(() => invia({ id: stanza.id, revisione: stanza.revisione, azione: 'lascia' })))) throw new Error('Abbandono non riuscito');
    chiediUscita(false);
  }

  if (finita && partita.stato !== 'in_corso') return (
    <Schermata azioni={<Fila>
      {correggibile && <Bottone testo="Correggi tiro" icona="corner-up-left" variante="neutro" affiancato disabled={errore} onPress={cambiaTiro} />}
      <Bottone testo="Torna agli amici" icona="users" variante="neutro" affiancato onPress={tornaAOnline} />
    </Fila>}>
      <Intestazione titolo="Fine partita" onIndietro={tornaAOnline} />
      <Riepilogo partita={partita} />
      {!!avviso && <Testo accessibilityRole="alert" colore="pericolo">{avviso}</Testo>}
      {rivincita}
    </Schermata>
  );

  // Cambiare il primo tiro di tutti non fa ripartire la presentazione.
  const nuova = !corregge && partita.stato === 'in_corso' && turniPartita(partita).length === 0;
  const { avvio } = server;
  const mostraAvvio = nuova && !!avvio && (!avvio.inizia || (assistito && !avvioFatto));
  // Online la presentazione c'è sempre: le voci si sentono se sono caricate su questo telefono.
  const mostraPrematch = nuova && !mostraAvvio && !prematchFatto && suoni !== null && storico !== undefined;
  const [a, b] = partita.giocatori;
  const presentati = partita.giocatori.map((g, i) => {
    const { soprannome, maglia, sponsor } = profili[i];
    return { id: g.id, nome: g.nome, soprannome: soprannomeAccanto(g.nome, soprannome), colore: coloreDi(g.id), maglia, sponsor };
  });

  return (
    <View style={stili.schermo}>
      <Tavolo
        partita={partita}
        coloreDi={coloreDi}
        magliaDi={(gid) => profili.find((_, i) => partita.giocatori[i].id === gid)?.maglia}
        soprannomeDi={(gid) => profili.find((_, i) => partita.giocatori[i].id === gid)?.soprannome}
        sponsorDi={(gid) => profili.find((_, i) => partita.giocatori[i].id === gid)?.sponsor}
        freccette={freccette}
        onFreccette={(f) => segna({ posto: posto(partita), freccette: f })}
        onTurno={(input, dopo) => void gioca(input, dopo)}
        onAnnullaTurno={correggibile && !corregge ? cambiaTiro : undefined}
        onCorreggi={correggibile ? cambiaTiro : undefined}
        correzione={corregge ? { onLascia: () => correggiDa(null) } : undefined}
        onFinita={() => {
          if (giocata.current) void annunciaTrofei(partita, utente);
          concludi(true);
        }}
        onEsci={() => chiediUscita(true)}
        mostraIntestazione={!mostraPrematch && !mostraAvvio}
        mioId={utente}
        attesa={altro && sue.length > 0 ? (massima) => <TiriBot chi={altro} colore={suScuro(coloreDi(altro.id))} freccette={sue} rimanente={statoPartita(partita).punteggi.find((p) => p.giocatoreId === altro.id)!.rimanente} massima={massima} /> : undefined}
        // Una sfida accettata da un server vecchio non si può correggere: lì serve ancora il tasto Invia.
        conferma={!server.avvio}
        bloccato={errore ? 'Connessione persa. Potrai inviare appena torna la rete' : !altro && inViaggio && partita.stato === 'in_corso' ? 'Invio in corso…' : undefined}
        nota={avviso || (correzione !== null && !corregge ? 'L’altro ha già tirato: resta il punteggio di prima' : undefined)}
      />
      {mostraAvvio && (
        <ChiIniziaOnline
          avvio={avvio}
          utente={utente}
          giocatori={presentati as ComponentProps<typeof ChiIniziaOnline>['giocatori']}
          manda={(dati) => esegui(() => invia({ id: stanza.id, revisione: stanza.revisione, azione: 'avvio', ...dati }))}
          onFine={() => chiudiAvvio(true)}
          onEsci={() => chiediUscita(true)}
        />
      )}
      {mostraPrematch && (
        <Prematch
          giocatori={partita.giocatori.map((g, i) => {
            const { locale } = profili[i];
            const voce = voceDi(suoni, locale?.nome ?? g.nome, locale?.voce);
            return { ...presentati[i], canzone: locale?.canzoneIngresso, voceNome: voce.nome, voceInizia: voce.inizia };
          })}
          iniziaId={partita.set[0].legs[0].iniziaGiocatoreId}
          storico={storico.filter((p) => [a, b].every((g) => p.giocatori.some((x) => x.id === g.id)))}
          notaStatistiche="Nelle vostre sfide online"
          suoni={suoni ?? {}}
          onFine={() => saltaPrematch(true)}
        />
      )}
      {uscita && partita.stato === 'in_corso' && <MenuUscita online onContinua={() => chiediUscita(false)} onEsci={() => { chiediUscita(false); tornaAOnline(); }} onCancella={abbandona} />}
    </View>
  );
}

function Caricamento({ errore }: { errore?: boolean }) {
  return (
    <View style={stili.caricamento}>
      <ActivityIndicator color={colori.primarioVivo} />
      {errore && <Testo>Riconnessione…</Testo>}
    </View>
  );
}

function NonDisponibile() {
  return (
    <Schermata>
      <Testo variante="sottotitolo">Sfida non disponibile</Testo>
      <Bottone testo="Torna a Online" onPress={tornaAOnline} />
    </Schermata>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
  caricamento: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center', gap: 16 },
});
