import type { ImpostazioniPartita, PunteggioIniziale } from '@dartcave/core';
import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { elencoGiocatori, salvaPartita } from '@/storage';
import { Bottone, BottoneIcona, Collegamento } from '@/ui/Bottone';
import { Scelta } from '@/ui/Scelta';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { daSalvare, daVisualizzare, prepara } from './prepara';

type Formato = ImpostazioniPartita['formatoScelto'];

export default function NuovaPartitaSchermata() {
  const { dati, stato } = useArchivio(elencoGiocatori);
  const [ordine, ordina] = useState<string[]>([]);
  const [punti, scegliPunti] = useState<PunteggioIniziale>(501);
  const [formato, imposta] = useState<Formato>('primoA');
  const [leg, cambiaLeg] = useState(1);
  const [set, cambiaSet] = useState(1);
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);
  const avvio = useRef(false);
  const scelti = ordine.filter((id) => dati?.some((g) => g.id === id));

  async function inizia() {
    if (!dati || !scelti.length || avvio.current) return;
    avvio.current = true;
    attendi(true);
    segnala(false);
    try {
      const p = prepara(dati, scelti, {
        punteggioIniziale: punti, legPerSet: leg, setPerPartita: set, formatoScelto: formato,
      });
      await salvaPartita(p);
      router.replace({ pathname: '/gioco', params: { id: p.id } });
    } catch {
      avvio.current = false;
      attendi(false);
      segnala(true);
    }
  }

  return (
    <Schermata azioni={dati && <>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Avvio non riuscito. Riprova.</Testo>}
      <Bottone testo={attesa ? 'Salvataggio…' : 'Inizia partita'} icona="play" disabled={!scelti.length || attesa} onPress={inizia} />
    </>}>
      {stato}
      {dati && <View style={s.sezioni}>
        <Gruppo titolo="Ordine di lancio" azione={<Link href="/giocatori" asChild><Collegamento testo="Gestisci giocatori" disabled={attesa} /></Link>}>
          {dati.map((g) => {
            const indice = scelti.indexOf(g.id);
            return (
              <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} posto={indice + 1}
                accessibilityRole="checkbox" accessibilityLabel={g.nome} accessibilityState={{ checked: indice >= 0 }} disabled={attesa}
                onPress={() => ordina(indice < 0 ? [...scelti, g.id] : scelti.filter((id) => id !== g.id))} />
            );
          })}
          {scelti.length < 2 && <Testo variante="nota" colore="testoTenue">
            {dati.length ? 'Tocca i giocatori nell’ordine in cui tirano.' : 'Crea almeno un profilo per giocare.'}
          </Testo>}
        </Gruppo>
        <Scelta<PunteggioIniziale> titolo="Punteggio" opzioni={[501, 301, 170]} valore={punti} scegli={scegliPunti} />
        <Scelta<Formato> titolo="Formato" opzioni={['primoA', 'alMeglioDi']} valore={formato}
          scegli={imposta} etichetta={(v) => v === 'primoA' ? 'Primo a' : 'Al meglio di'} />
        <Gruppo>
          <Contatore titolo="Leg per set" formato={formato} valore={leg} cambia={cambiaLeg} />
          <Contatore titolo="Set per partita" formato={formato} valore={set} cambia={cambiaSet} />
          <Testo colore="testoTenue" variante="nota">
            {set === 1 ? 'Partita solo a leg, si chiude con un doppio.' : `Servono ${set} set per vincere. Si chiude con un doppio.`}
          </Testo>
        </Gruppo>
      </View>}
    </Schermata>
  );
}

function Contatore({ titolo, formato, valore, cambia }: {
  titolo: string; formato: Formato; valore: number; cambia: (n: number) => void;
}) {
  const numero = daVisualizzare(valore, formato);
  const passo = formato === 'primoA' ? 1 : 2;
  return (
    <View style={s.riga}>
      <Testo style={s.nome}>{titolo}</Testo>
      <BottoneIcona icona="minus" etichetta={'Riduci ' + titolo} disabled={valore <= 1} onPress={() => cambia(daSalvare(numero - passo, formato))} />
      <Testo variante="titolo" accessibilityRole="none" style={s.numero}>{numero}</Testo>
      <BottoneIcona icona="plus" etichetta={'Aumenta ' + titolo} onPress={() => cambia(daSalvare(numero + passo, formato))} />
    </View>
  );
}

const s = StyleSheet.create({
  sezioni: { gap: spazi.l },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  nome: { flex: 1 },
  numero: { minWidth: 32, textAlign: 'center' },
});
