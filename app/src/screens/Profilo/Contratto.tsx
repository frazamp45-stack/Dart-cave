import type { Giocatore } from '@dartcave/core';
import { StyleSheet, View } from 'react-native';
import { nomeSponsor, sponsorValidi } from '@/sponsor';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { MagliaSponsor, loghiDi } from '@/ui/Sponsor';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { coloriGiocatori, spazi } from '@/ui/tema';

/** Con chi ha firmato un giocatore, scritto per esteso: sulla maglia i loghi piccoli si leggono poco. */
export function ElencoSponsor({ g }: { g: Giocatore }) {
  const sponsor = sponsorValidi(g.sponsor);
  if (!sponsor) return null;
  const { marchio, principale, altri } = loghiDi(sponsor);
  const righe = [['Sponsor principale', nomeSponsor(principale)], ['Freccette', nomeSponsor(marchio)], ['Altri sponsor', altri.map(nomeSponsor).join('\n')]];
  return <Card style={s.card}>{righe.map(([titolo, testo]) => (
    <View key={titolo}>
      <Testo variante="nota" colore="testoTenue">{titolo}</Testo>
      <Testo>{testo}</Testo>
    </View>
  ))}</Card>;
}

/** La prima volta: gli sponsor sorteggiati, che da qui in poi restano gli stessi. */
export function Contratto({ g, avanti }: { g: Giocatore; avanti: () => void }) {
  return (
    <>
      <Intestazione titolo="Hai firmato!" senzaIndietro />
      <Schermata azioni={<Bottone testo="Andiamo" icona="check" onPress={avanti} />}>
        <Testo colore="testoTenue">Ecco i tuoi sponsor. Li ha scelti il sorteggio, e ormai il contratto è firmato: restano tuoi.</Testo>
        <View style={s.centro}>
          <MagliaSponsor colore={g.colore ?? coloriGiocatori[0]} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} sponsor={sponsorValidi(g.sponsor)} lato={300} />
        </View>
        <ElencoSponsor g={g} />
      </Schermata>
    </>
  );
}

const s = StyleSheet.create({
  card: { gap: spazi.sm },
  centro: { alignItems: 'center' },
});
