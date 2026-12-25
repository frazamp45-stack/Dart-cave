import type { ImpostazioniPartita, PunteggioIniziale } from '@dartcave/core';
import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { elencoGiocatori, salvaPartita } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, raggio, spazi } from '@/ui/tema';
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
    <Schermata>
      {stato}
      {dati && <>
        <Card>
          <Testo variante="sottotitolo">Ordine di lancio</Testo>
          <Testo variante="nota" colore="testoTenue">
            {dati.length ? 'Tocca i giocatori in ordine. Tocca di nuovo per rimuoverli.' : 'Crea almeno un profilo per giocare.'}
          </Testo>
          {dati.map((g) => {
            const indice = scelti.indexOf(g.id);
            return (
              <Pressable key={g.id} accessibilityRole="checkbox" accessibilityLabel={g.nome}
                accessibilityState={{ checked: indice >= 0 }} disabled={attesa}
                onPress={() => ordina(indice < 0 ? [...scelti, g.id] : scelti.filter((id) => id !== g.id))}
                style={[s.profilo, indice >= 0 && s.attivo]}>
                <View style={[s.punto, { backgroundColor: g.colore ?? colori.testoTenue }]} />
                <Testo style={s.nome}>{g.nome}{g.soprannome ? ' · ' + g.soprannome : ''}</Testo>
                <Testo variante="bottone" colore="primario">{indice < 0 ? '+' : indice + 1}</Testo>
              </Pressable>
            );
          })}
          <Link href="/giocatori" asChild><Bottone testo="Gestisci giocatori" icona="users" variante="neutro" disabled={attesa} /></Link>
        </Card>
        <Scelta<PunteggioIniziale> titolo="Punteggio · Double out" opzioni={[501, 301, 170]} valore={punti} scegli={scegliPunti} />
        <Scelta<Formato> titolo="Formato" opzioni={['primoA', 'alMeglioDi']} valore={formato}
          scegli={imposta} etichetta={(v) => v === 'primoA' ? 'Primo a' : 'Al meglio di'} />
        <Contatore titolo="Leg per set" formato={formato} valore={leg} cambia={cambiaLeg} />
        <Contatore titolo="Set per partita" formato={formato} valore={set} cambia={cambiaSet} />
        <Testo colore="testoTenue" variante="nota">
          {set === 1 ? 'Partita solo a leg.' : 'Servono ' + set + ' set per vincere.'}
          {scelti.length > 1 ? ' Scegli chi inizia nella prossima schermata.' : ''}
        </Testo>
        {errore && <Testo accessibilityRole="alert">Avvio non riuscito. Riprova.</Testo>}
        <Bottone testo={attesa ? 'Salvataggio…' : 'Inizia partita'} icona="play" disabled={!scelti.length || attesa} onPress={inizia} />
      </>}
    </Schermata>
  );
}

function Contatore({ titolo, formato, valore, cambia }: {
  titolo: string; formato: Formato; valore: number; cambia: (n: number) => void;
}) {
  const numero = daVisualizzare(valore, formato);
  const passo = formato === 'primoA' ? 1 : 2;
  return (
    <Card>
      <Testo variante="etichetta">{titolo}</Testo>
      <View style={s.riga}>
        <Bottone testo="−" accessibilityLabel={'Riduci ' + titolo} variante="neutro" disabled={valore <= 1}
          onPress={() => cambia(daSalvare(numero - passo, formato))} />
        <Testo variante="sottotitolo">{numero}</Testo>
        <Bottone testo="+" accessibilityLabel={'Aumenta ' + titolo} variante="neutro"
          onPress={() => cambia(daSalvare(numero + passo, formato))} />
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  profilo: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: spazi.sm, borderRadius: raggio.icona,
    borderWidth: 1, borderColor: colori.linea, padding: spazi.sm },
  attivo: { borderColor: colori.primario, backgroundColor: colori.superficieAlta },
  punto: { width: 14, height: 14, borderRadius: 7 },
  nome: { flex: 1 },
  riga: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
