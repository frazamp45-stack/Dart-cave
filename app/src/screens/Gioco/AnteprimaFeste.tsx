import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { Freccetta, Giocatore } from '@dartcave/core';
import { nomeInPartita, soprannomeAccanto } from '@/profilo';
import { sponsorValidi } from '@/sponsor';
import { mioGiocatore } from '@/storage';
import { CardAzione } from '@/ui/Card';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { magliaValida } from '@/ui/maglie';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori } from '@/ui/tema';
import { Festa, type LivelloFesta } from './Festa';
import { Vittoria } from './Vittoria';
import { useEffetti } from './effetti';

const T = (settore: Freccetta['settore']): Freccetta => ({ settore, moltiplicatore: 3 });
const D = (settore: Freccetta['settore']): Freccetta => ({ settore, moltiplicatore: 2 });

/** Ogni festa con un punteggio di esempio, nell'ordine della scala (dalla più piccola). */
const ESEMPI: { livello: LivelloFesta; punteggio: number; nome: string; freccette?: Freccetta[] }[] = [
  { livello: '90', punteggio: 95, nome: '1 · Punteggio 90+' },
  { livello: '120', punteggio: 125, nome: '2 · Punteggio 120+' },
  { livello: 'co70', punteggio: 76, nome: '3 · Chiusura 70+', freccette: [T(20), D(8)] },
  { livello: '140', punteggio: 140, nome: '4 · Punteggio 140+' },
  { livello: 'co90', punteggio: 96, nome: '5 · Chiusura 90+', freccette: [T(20), D(18)] },
  { livello: '160', punteggio: 165, nome: '6 · Punteggio 160+' },
  { livello: 'co100', punteggio: 116, nome: '7 · Chiusura 100+', freccette: [T(20), T(16), D(4)] },
  { livello: 'co120', punteggio: 141, nome: '8 · Chiusura 120+', freccette: [T(20), T(19), D(12)] },
  { livello: '180', punteggio: 180, nome: '9 · 180' },
  { livello: 'bigfish', punteggio: 170, nome: '10 · Big Fish' },
];

/** Schermata di prova: fa partire ogni animazione con un tocco. */
export default function AnteprimaFeste() {
  const { livello } = useLocalSearchParams<{ livello?: string }>();
  const [festa, setFesta] = useState<{ livello: LivelloFesta; punteggio: number; freccette?: Freccetta[]; n: number } | null>(null);
  const [vince, setVince] = useState(false);
  const effetti = useEffetti();
  // La prova usa la maglia di chi ha in mano il telefono.
  const [io, sono] = useState<Giocatore>();
  useEffect(() => { void mioGiocatore().then(sono, () => {}); }, []);
  const colore = io?.colore ?? coloriGiocatori[0];

  const avvia = (l: LivelloFesta) => {
    const e = ESEMPI.find((x) => x.livello === l);
    if (!e) return;
    setFesta({ livello: e.livello, punteggio: e.punteggio, freccette: e.freccette, n: Date.now() });
    effetti(e.livello);
  };

  useEffect(() => {
    if (livello) {
      const t = setTimeout(() => avvia(livello as LivelloFesta), 900);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livello]);

  return (
    <View style={stili.schermo}>
      <Schermata>
        <Gruppo>
          {ESEMPI.map((e) => (
            <CardAzione key={e.livello} titolo={e.nome} accessibilityLabel={e.livello} onPress={() => avvia(e.livello)}
              coda={<Testo variante="sottotitolo" colore="testoTenue">{e.punteggio}</Testo>} />
          ))}
          <CardAzione titolo="11 · Partita vinta" accessibilityLabel="vittoria" onPress={() => { setVince(true); effetti('vittoria'); }}
            coda={<Testo variante="sottotitolo" colore="testoTenue">40</Testo>} />
        </Gruppo>
      </Schermata>
      {vince && <Vittoria aSchermoPieno nome={io ? nomeInPartita(io) : 'Francesco'} soprannome={io && soprannomeAccanto(nomeInPartita(io), io.soprannome)} colore={colore} maglia={magliaValida(io?.maglia)} sponsor={sponsorValidi(io?.sponsor)} dettaglio="Vince 3 - 1 · Chiusura 40" chiusura={{ punteggio: 40, freccette: [D(20)], numeroFreccette: 1 }} onFine={() => setVince(false)} />}
      {festa && <Festa key={festa.n} livello={festa.livello} punteggio={festa.punteggio} colore={colore} freccette={festa.freccette} onFine={() => setFesta(null)} />}
    </View>
  );
}

const stili = StyleSheet.create({
  schermo: { flex: 1, backgroundColor: colori.sfondo },
});
