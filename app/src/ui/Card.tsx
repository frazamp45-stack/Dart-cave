import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type ViewProps } from 'react-native';
import type { Icona } from './Bottone';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

export function Card({ style, ...props }: ViewProps) {
  return <View {...props} style={[stili.card, style]} />;
}

type Props = Omit<PressableProps, 'children' | 'style'> & {
  titolo: string;
  descrizione?: string;
  icona?: Icona;
  /** Un disegno al posto del riquadro con l'icona. */
  figura?: ReactNode;
  /** A destra, al posto della freccia. */
  coda?: ReactNode;
  accento?: 'primario' | 'secondario' | 'online';
};

const SU = { primario: 'suPrimario', secondario: 'suSecondario', online: 'suOnline' } as const;

/** Una voce da toccare: una riga, oppure un riquadro colorato da affiancare in una `Fila`. */
export function CardAzione({ titolo, descrizione, icona, figura, coda, accento, ...props }: Props) {
  const tinta = accento ? SU[accento] : 'testo';
  return (
    <Pressable
      accessibilityLabel={titolo}
      accessibilityHint={descrizione}
      accessibilityRole="button"
      {...props}
      style={({ pressed }) => [
        stili.card,
        accento ? [stili.grande, { backgroundColor: colori[accento] }] : stili.riga,
        pressed && stili.premuta,
      ]}
    >
      {accento ? icona && <Feather name={icona} size={28} color={colori[tinta]} />
        : figura ? <View style={stili.figura}>{figura}</View> : (icona && (
          <View style={stili.icona}><Feather name={icona} size={22} color={colori.suPrimario} /></View>
        ))}
      <View style={stili.testi}>
        <Testo variante="sottotitolo" colore={tinta}>{titolo}</Testo>
        {!!descrizione && <Testo variante="nota" colore={accento ? tinta : 'testoTenue'}>{descrizione}</Testo>}
      </View>
      {!accento && (coda ?? <Feather name="chevron-right" size={20} color={colori.testoTenue} />)}
    </Pressable>
  );
}

const stili = StyleSheet.create({
  card: { backgroundColor: colori.superficie, borderRadius: raggio.card, padding: spazi.m, gap: spazi.s },
  grande: { flexGrow: 1, flexBasis: misure.cardMinima, gap: spazi.m, justifyContent: 'space-between' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.m, paddingVertical: spazi.sm },
  icona: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colori.primario, borderRadius: raggio.icona },
  figura: { flexShrink: 0 },
  testi: { flexShrink: 1, flexGrow: 1 },
  premuta: { opacity: 0.7 },
});
