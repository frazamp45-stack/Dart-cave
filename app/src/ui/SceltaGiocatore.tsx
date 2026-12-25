import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { Testo } from './Testo';
import { colori, misure, raggio, spazi } from './tema';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  nome: string;
  soprannome?: string;
  colore?: string;
  /** Posto nell'ordine di lancio, da 1. Se manca non è scelto. */
  posto?: number;
};

/** Un giocatore da mettere in ordine di lancio. */
export function SceltaGiocatore({ nome, soprannome, colore, posto, ...props }: Props) {
  return (
    <Pressable {...props} style={({ pressed }) => [stili.riga, !!posto && stili.scelto, pressed && { opacity: 0.7 }]}>
      <Pallino colore={colore} />
      <Testo style={{ flex: 1 }} numberOfLines={1}>
        {nome}{!!soprannome && <Testo colore="testoTenue"> {soprannome}</Testo>}
      </Testo>
      {posto ? <Testo variante="sottotitolo" colore="secondarioVivo">{posto}°</Testo> : <Feather name="plus" size={20} color={colori.testoTenue} />}
    </Pressable>
  );
}

/** Il colore di un giocatore, accanto al nome. */
export function Pallino({ colore = colori.linea }: { colore?: string }) {
  return <View style={[stili.pallino, { backgroundColor: colore }]} />;
}

const stili = StyleSheet.create({
  riga: {
    flexDirection: 'row', alignItems: 'center', gap: spazi.sm, minHeight: misure.bottone, paddingHorizontal: spazi.m,
    borderRadius: raggio.bottone, borderWidth: 2, borderColor: 'transparent', backgroundColor: colori.superficieAlta,
  },
  scelto: { borderColor: colori.secondarioVivo },
  pallino: { width: 12, height: 12, borderRadius: 6 },
});
