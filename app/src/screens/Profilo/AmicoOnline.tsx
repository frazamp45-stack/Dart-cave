import type { Giocatore } from '@dartcave/core';
import { StyleSheet, View } from 'react-native';
import { nomeInPartita, soprannomeAccanto } from '@/profilo';
import { sponsorValidi } from '@/sponsor';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { MagliaSponsor } from '@/ui/Sponsor';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { coloriGiocatori, spazi } from '@/ui/tema';
import { ElencoSponsor } from './Contratto';

/** Il profilo di un amico: si guarda soltanto. */
export function AmicoOnline({ g, chiudi }: { g: Giocatore; chiudi: () => void }) {
  const nome = nomeInPartita(g);
  return (
    <Schermata>
      <Intestazione titolo={nome} onIndietro={chiudi} />
      <Card style={stili.scheda}>
        <MagliaSponsor colore={g.colore ?? coloriGiocatori[0]} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} sponsor={sponsorValidi(g.sponsor)} lato={260} />
        <View style={stili.nome}>
          <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
          {!!g.soprannome && <Testo colore="testoTenue" numberOfLines={1}>{soprannomeAccanto(nome, g.soprannome) ?? g.nome}</Testo>}
        </View>
        <Testo variante="nota" colore="testoTenue" style={{ textAlign: 'center' }}>Nome, maglia e soprannome li cambia dal suo telefono. Qui si aggiornano da soli.</Testo>
      </Card>
      <ElencoSponsor g={g} />
    </Schermata>
  );
}

const stili = StyleSheet.create({
  scheda: { alignItems: 'center', gap: spazi.m },
  nome: { alignItems: 'center', alignSelf: 'stretch' },
});
