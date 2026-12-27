import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { correggiTurno, etichettaFreccetta, eTotaleValido, freccetteAlDoppioPossibili, statoPartita, valoreFreccetta, type Freccetta, type InputTurno, type Partita } from '@dartcave/core';
import { nomeAlTavolo } from '@/bot/partita';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testata } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, misure, spazi, suScuro } from '@/ui/tema';
import { DomandaChiusura } from './DomandaChiusura';
import { useSuonoTasto } from './effetti';
import { StoricoTurni } from './StoricoTurni';
import { Tastiera, type Modo } from './Tastiera';
import { turnoCompleto } from './turnoCompleto';

interface Props {
  partita: Partita;
  coloreDi: (giocatoreId: string) => string;
  /** Come si stanno inserendo i punti: vale per i turni che non hanno le singole freccette. */
  modo: Modo;
  onCorretta: (nuova: Partita) => void;
  onChiudi: () => void;
}

/** I turni del leg in corso: se ne tocca uno e si riscrive, quelli dopo restano. */
export function TurniDelLeg({ partita, coloreDi, modo, onCorretta, onChiudi }: Props) {
  const [scelto, scegli] = useState<number>();
  const leg = partita.set.at(-1)!.legs.at(-1)!;
  const indietro = () => (scelto === undefined ? onChiudi() : scegli(undefined));

  // Il tasto indietro del telefono fa un passo alla volta, senza uscire dalla partita.
  const passo = useRef(indietro);
  useEffect(() => { passo.current = indietro; });
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const ascolto = BackHandler.addEventListener('hardwareBackPress', () => { passo.current(); return true; });
    return () => ascolto.remove();
  }, []);

  const giocatori = partita.giocatori.map((g) => ({ id: g.id, nome: nomeAlTavolo(g), colore: suScuro(coloreDi(g.id)) }));
  const turno = scelto === undefined ? undefined : leg.turni[scelto];
  const numero = turno && leg.turni.slice(0, scelto! + 1).filter((t) => t.giocatoreId === turno.giocatoreId).length;
  return (
    <View style={stili.schermo}>
      <Testata titolo={turno ? `Turno ${numero} di ${giocatori.find((g) => g.id === turno.giocatoreId)!.nome}` : 'Turni del leg'}
        sotto={turno ? `Partiva da ${turno.rimanentePrima}` : 'Tocca un turno per correggerlo'}
        onIndietro={indietro} etichettaIndietro={turno ? 'Torna ai turni' : 'Torna alla partita'} />
      <SafeAreaView edges={['bottom']} style={stili.colonna}>
        {turno ? (
          <Correzione key={scelto} partita={partita} indice={scelto!} colore={coloreDi(turno.giocatoreId)} modoIniziale={turno.freccette ? 'freccette' : modo}
            onCorretta={(nuova) => { onCorretta(nuova); scegli(undefined); }} />
        ) : (
          <>
            <StoricoTurni leg={leg} giocatori={giocatori} attivoId={statoPartita(partita).giocatoreDiTurnoId ?? ''}
              onTurno={scegli} fissi={partita.giocatori.filter((g) => g.bot).map((g) => g.id)} />
            <Bottone testo="Torna alla partita" onPress={onChiudi} />
          </>
        )}
      </SafeAreaView>
    </View>
  );
}

function Correzione({ partita, indice, colore, modoIniziale, onCorretta }: { partita: Partita; indice: number; colore: string; modoIniziale: Modo; onCorretta: (nuova: Partita) => void }) {
  const turno = partita.set.at(-1)!.legs.at(-1)!.turni[indice];
  const prima = turno.rimanentePrima;
  const [modo, setModo] = useState(modoIniziale);
  const [freccette, setFreccette] = useState<Freccetta[]>([]);
  const [valore, setValore] = useState('');
  const [errore, setErrore] = useState<string>();
  const [domanda, chiedi] = useState<number>();
  const colpo = useSuonoTasto();

  function prova(input: InputTurno) {
    try {
      onCorretta(correggiTurno(partita, indice, input));
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Correzione non valida');
      setFreccette([]);
      setValore('');
    }
  }

  function inviaTotale() {
    const punteggio = Number(valore);
    if (!valore) return;
    if (!eTotaleValido(punteggio)) return setErrore('Punteggio non valido');
    const { min, max } = freccetteAlDoppioPossibili(prima, punteggio);
    // Una chiusura non si può scrivere qui: niente domanda, si spiega subito.
    if (punteggio !== prima && min !== max) return chiedi(punteggio);
    prova({ tipo: 'totale', punteggio, freccetteAlDoppio: max });
  }

  const pronto = freccette.length > 0 && turnoCompleto(freccette, prima);
  const segna = (f: Freccetta) => {
    if (pronto) return;
    setErrore(undefined);
    setFreccette([...freccette, f]);
  };
  const scritto = modo === 'totale' ? (valore ? Number(valore) : undefined)
    : freccette.length ? freccette.reduce((n, f) => n + valoreFreccetta(f), 0) : undefined;
  return (
    <>
      <View style={stili.confronto}>
        <Card style={stili.riquadri}>
          <Riquadro titolo="Segnato" valore={turno.bust ? 'Bust' : String(turno.punteggio)} sotto={turno.freccette?.map(etichettaFreccetta).join(' ')} />
          <Riquadro titolo="Corretto" valore={scritto === undefined ? '–' : String(scritto)} vivo />
        </Card>
        <Testo colore="testoTenue" style={stili.spiega}>I punti dei turni dopo non cambiano: si aggiorna solo quanto resta.</Testo>
      </View>
      <Tastiera
        modo={modo}
        onCambiaModo={(m) => { setModo(m); setFreccette([]); setValore(''); setErrore(undefined); }}
        colore={colore}
        freccette={freccette}
        onColpo={colpo}
        onFreccetta={segna}
        valore={valore}
        onCambiaValore={(v) => { setValore(v); setErrore(undefined); }}
        onInvia={inviaTotale}
        onAnnulla={() => { setErrore(undefined); setFreccette(freccette.slice(0, -1)); }}
        puoAnnullare={modo === 'freccette' && freccette.length > 0}
        onConferma={pronto ? () => prova({ tipo: 'freccette', freccette }) : undefined}
        errore={errore}
        aiDoppi={false}
        onMancatoTre={() => {}}
        piccola={false}
        massima={misure.tastiera}
      />
      {domanda !== undefined && (
        <DomandaChiusura prima={prima} punteggio={domanda} minimo={3} onChiudi={() => chiedi(undefined)}
          onRisposta={(r) => { chiedi(undefined); prova({ tipo: 'totale', punteggio: domanda, freccetteAlDoppio: r.freccetteAlDoppio }); }} />
      )}
    </>
  );
}

function Riquadro({ titolo, valore, sotto, vivo }: { titolo: string; valore: string; sotto?: string; vivo?: boolean }) {
  return (
    <View style={stili.riquadro}>
      <Testo variante="etichetta" colore="testoTenue">{titolo}</Testo>
      <Testo variante="enorme" accessibilityRole="none" colore={vivo ? 'secondarioVivo' : 'testo'} maxFontSizeMultiplier={1.15}>{valore}</Testo>
      <Testo variante="nota" colore="testoTenue">{sotto ?? ' '}</Testo>
    </View>
  );
}

const stili = StyleSheet.create({
  confronto: { flexShrink: 1, gap: spazi.m, overflow: 'hidden' },
  riquadri: { flexDirection: 'row' },
  riquadro: { flex: 1, alignItems: 'center' },
  schermo: { ...StyleSheet.absoluteFill, backgroundColor: colori.sfondo },
  colonna: { flex: 1, width: '100%', maxWidth: misure.colonna, alignSelf: 'center', paddingHorizontal: spazi.m, paddingBottom: spazi.s, gap: spazi.m, justifyContent: 'space-between' },
  spiega: { textAlign: 'center' },
});
