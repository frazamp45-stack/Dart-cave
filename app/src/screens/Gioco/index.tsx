import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { creaPartita, nuovoId, scegliChiInizia, terminaPerResa, type Freccetta, type Giocatore, type GiocatorePartita, type InputTurno, type Partita } from '@dartcave/core';
import { annullaTiro } from '@/bot/partita';
import { soprannomeAccanto } from '@/profilo';
import { caricaPartita, elencoGiocatori, elencoPartite, eliminaPartita, salvaPartita } from '@/storage';
import { caricaVisita, salvaVisita, segnaPartitaAperta } from '@/storage/ripresa';
import { caricaImpostazioniSuoni, voceDi, type ImpostazioniSuoni } from '@/suoni';
import { sponsorValidi } from '@/sponsor';
import { magliaValida } from '@/ui/maglie';
import { colori, coloriGiocatori } from '@/ui/tema';
import { ChiInizia } from './ChiInizia';
import { MenuUscita } from './MenuUscita';
import { Prematch } from './Prematch';
import { assegnaColori } from './colori';
import { haAudioPrematch } from './haAudioPrematch';
import type { Modo } from './Tastiera';
import { Tavolo } from './Tavolo';
import { annunciaTrofei } from '@/trofei/annunci';
import { TavoloBot } from './TavoloBot';

/**
 * Schermata di gioco (compito C3).
 *
 * Si apre con `router.push({ pathname: '/gioco', params: { id } })` dopo aver
 * salvato la partita con `salvaPartita`. Senza id crea una partita di prova.
 */
export default function GiocoSchermata() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [partita, setPartita] = useState<Partita | null>(null);
  const [freccette, setFreccette] = useState<Freccetta[]>([]);
  const [profili, setProfili] = useState<Record<string, Giocatore>>({});
  const [suoni, setSuoni] = useState<ImpostazioniSuoni | null>(null);
  const [prematchFatto, setPrematchFatto] = useState(false);
  const [sceltaFatta, setSceltaFatta] = useState(false);
  const [storico, setStorico] = useState<Partita[]>([]);
  const [uscita, setUscita] = useState(false);

  // Profili (colore e canzone di ingresso) e suoni scelti dal telefono.
  useEffect(() => {
    elencoGiocatori()
      .then((lista) => setProfili(Object.fromEntries(lista.map((g) => [g.id, g]))))
      .catch(() => {})
      .finally(() => caricaImpostazioniSuoni().then(setSuoni));
    elencoPartite().then(setStorico).catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      const trovata = id ? await caricaPartita(id) : undefined;
      if (trovata) {
        // Se si era usciti a metà turno, le freccette già segnate tornano al loro posto.
        const visita = await caricaVisita(trovata);
        setFreccette(visita);
        // Partita già cominciata: niente "Chi tira per primo?" né presentazione, nemmeno annullando tutto.
        if (visita.length > 0 || trovata.set.some((x) => x.legs.some((l) => l.turni.length > 0))) {
          setSceltaFatta(true);
          setPrematchFatto(true);
        }
        return setPartita(trovata);
      }
      const prova = partitaDiProva();
      await salvaPartita(prova);
      setPartita(prova);
    })();
  }, [id]);

  // Ricorda la partita aperta e le freccette del turno a metà, per quando si riprende.
  useEffect(() => {
    if (partita) void segnaPartitaAperta(partita.id);
  }, [partita?.id]);
  useEffect(() => {
    if (partita) void salvaVisita(partita, freccette);
  }, [partita, freccette]);

  if (!partita) {
    return (
      <View style={stili.caricamento}>
        <ActivityIndicator color={colori.primarioVivo} />
      </View>
    );
  }

  const coloriPartita = assegnaColori(partita.giocatori.map((g) => g.bot ? colori.bot : profili[g.id]?.colore), coloriGiocatori,
    partita.giocatori.findIndex((g) => profili[g.id]?.mio));
  const coloreDi = (gid: string) => coloriPartita[Math.max(0, partita.giocatori.findIndex((g) => g.id === gid))];

  /** Come si presenta un giocatore prima della partita. */
  const aspetto = (g: GiocatorePartita) => {
    const p = profili[g.id];
    return { id: g.id, nome: g.nome, bot: g.bot, soprannome: soprannomeAccanto(g.nome, p?.soprannome), colore: coloreDi(g.id), maglia: magliaValida(p?.maglia), sponsor: sponsorValidi(p?.sponsor) };
  };

  async function aggiorna(nuova: Partita, rimaste: Freccetta[] = []) {
    setPartita(nuova);
    setFreccette(rimaste);
    await salvaPartita(nuova);
  }

  /** Un turno vecchio corretto: i turni sono gli stessi, quindi le freccette del turno a metà restano. */
  async function correggi(nuova: Partita) {
    setPartita(nuova);
    await salvaPartita(nuova);
  }

  function annullaTurno(modo: Modo) {
    const { partita: prima, freccette: rimaste } = annullaTiro(partita!);
    // Freccetta per freccetta si toglie solo l'ultima: le altre del turno restano.
    void aggiorna(prima, modo === 'freccette' ? rimaste : []);
  }

  async function cancella() {
    await eliminaPartita(partita!.id);
    router.dismissTo('/');
  }

  // Il prematch parte solo a partita nuova e solo se c'è almeno un audio scelto.
  const nessunTurno = partita.set.every((st) => st.legs.every((l) => l.turni.length === 0));
  const haAudio = haAudioPrematch(suoni, partita.giocatori.map((g) => ({ nome: g.nome, profilo: profili[g.id] })));
  // Prima di tutto si decide chi tira per primo (bull, moneta o scelta).
  const mostraChiInizia = !sceltaFatta && nessunTurno && partita.giocatori.length > 1;
  // Contro un bot ci si allena: niente presentazione.
  const bot = partita.giocatori.find((g) => g.bot);
  const mostraPrematch = !bot && !mostraChiInizia && !prematchFatto && suoni !== null && nessunTurno && haAudio;

  const tavolo = {
    partita,
    coloreDi,
    magliaDi: (gid: string) => magliaValida(profili[gid]?.maglia),
    soprannomeDi: (gid: string) => profili[gid]?.soprannome,
    sponsorDi: (gid: string) => sponsorValidi(profili[gid]?.sponsor),
    freccette,
    onFreccette: setFreccette,
    onTurno: (_: InputTurno, nuova: Partita) => void aggiorna(nuova),
    onAnnullaTurno: annullaTurno,
    onCorretta: (nuova: Partita) => void correggi(nuova),
    onFinita: () => {
      void annunciaTrofei(partita);
      router.replace({ pathname: '/fine-partita', params: { id: partita.id } });
    },
    onEsci: () => setUscita(true),
    mostraIntestazione: !mostraPrematch && !mostraChiInizia,
  };

  return (
    <View style={stili.schermo}>
      {bot ? <TavoloBot {...tavolo} bot={bot} fermo={mostraChiInizia || uscita} /> : <Tavolo {...tavolo} />}

      {mostraChiInizia && (
        <ChiInizia
          giocatori={partita.giocatori.map(aspetto)}
          iniziaId={partita.set[0].legs[0].iniziaGiocatoreId}
          conBull={!bot}
          onScelta={(gid) => {
            if (gid !== partita.set[0].legs[0].iniziaGiocatoreId) void aggiorna(scegliChiInizia(partita, gid));
            setSceltaFatta(true);
          }}
          onEsci={() => setUscita(true)}
        />
      )}
      {mostraPrematch && (
        <Prematch
          giocatori={partita.giocatori.map((g) => {
            const p = profili[g.id];
            const voce = voceDi(suoni, p?.nome ?? g.nome, p?.voce);
            return { ...aspetto(g), canzone: p?.canzoneIngresso, voceNome: voce.nome, voceInizia: voce.inizia };
          })}
          iniziaId={partita.set[0].legs[0].iniziaGiocatoreId}
          storico={storico}
          suoni={suoni ?? {}}
          onFine={() => setPrematchFatto(true)}
        />
      )}
      {uscita && (
        <MenuUscita
          onContinua={() => setUscita(false)}
          onEsci={() => { setUscita(false); router.dismissTo('/'); }}
          onCancella={cancella}
          resa={nessunTurno || partita.stato !== 'in_corso' ? undefined : {
            giocatori: partita.giocatori,
            onVince: (gid) => { setUscita(false); void aggiorna(terminaPerResa(partita, gid)); },
          }}
        />
      )}
    </View>
  );
}

function partitaDiProva(): Partita {
  return creaPartita({
    id: nuovoId(),
    impostazioni: { punteggioIniziale: 501, legPerSet: 2, setPerPartita: 1, formatoScelto: 'alMeglioDi' },
    giocatori: [
      { id: nuovoId(), nome: 'Francesco' },
      { id: nuovoId(), nome: 'Alessio' },
    ],
  });
}

const stili = StyleSheet.create({
  caricamento: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center' },
  schermo: { flex: 1, backgroundColor: colori.sfondo },
});
