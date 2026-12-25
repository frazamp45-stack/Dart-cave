import type { ImpostazioniPartita, PunteggioIniziale } from '@dartcave/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottoneIcona } from '@/ui/Bottone';
import { Scelta } from '@/ui/Scelta';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { daSalvare, daVisualizzare } from './prepara';

type Formato = ImpostazioniPartita['formatoScelto'];

/** Punteggio, leg e set di una partita nuova: uguali contro uno sfidante e contro un bot. */
export function useFormato() {
  const [impostazioni, imposta] = useState<ImpostazioniPartita>({ punteggioIniziale: 501, legPerSet: 1, setPerPartita: 1, formatoScelto: 'primoA' });
  return { impostazioni, cambia: (nuove: Partial<ImpostazioniPartita>) => imposta((prima) => ({ ...prima, ...nuove })) };
}

export function SceltaFormato({ impostazioni, cambia }: ReturnType<typeof useFormato>) {
  const { punteggioIniziale: punti, legPerSet: leg, setPerPartita: set, formatoScelto: formato } = impostazioni;
  return (
    <>
      <Scelta<PunteggioIniziale> titolo="Punteggio" opzioni={[501, 301, 170]} valore={punti} scegli={(v) => cambia({ punteggioIniziale: v })} />
      <Scelta<Formato> titolo="Formato" opzioni={['primoA', 'alMeglioDi']} valore={formato}
        scegli={(v) => cambia({ formatoScelto: v })} etichetta={(v) => v === 'primoA' ? 'Primo a' : 'Al meglio di'} />
      <Gruppo>
        <Contatore titolo="Leg per set" formato={formato} valore={leg} cambia={(n) => cambia({ legPerSet: n })} />
        <Contatore titolo="Set per partita" formato={formato} valore={set} cambia={(n) => cambia({ setPerPartita: n })} />
        <Testo colore="testoTenue" variante="nota">
          {set === 1 ? 'Partita solo a leg, si chiude con un doppio.' : `Servono ${set} set per vincere. Si chiude con un doppio.`}
        </Testo>
      </Gruppo>
    </>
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
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  nome: { flex: 1 },
  numero: { minWidth: 32, textAlign: 'center' },
});
