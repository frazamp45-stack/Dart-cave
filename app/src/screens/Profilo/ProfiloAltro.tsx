import type { Giocatore } from '@dartcave/core';
import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { nomeInPartita, soprannomeAccanto } from '@/profilo';
import { sponsorValidi } from '@/sponsor';
import { Bottone } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { MagliaSponsor } from '@/ui/Sponsor';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { coloriGiocatori, spazi } from '@/ui/tema';
import { Bacheca } from '../Trofei/Bacheca';
import { ElencoSponsor } from './Contratto';

/** Il profilo di un altro giocatore, da visitare. Si modifica solo chi non ha un suo account. */
export function ProfiloAltro({ g, chiudi, modifica }: { g: Giocatore; chiudi?: () => void; modifica?: () => void }) {
  const nome = nomeInPartita(g);
  return (
    <Schermata>
      <Intestazione titolo={nome} sotto={g.amico ? 'Amico con l’account' : undefined} onIndietro={chiudi} />
      <Card style={stili.scheda}>
        <MagliaSponsor colore={g.colore ?? coloriGiocatori[0]} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} sponsor={sponsorValidi(g.sponsor)} lato={220} />
        <View style={stili.nome}>
          <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
          {!!g.soprannome && <Testo colore="testoTenue" numberOfLines={1}>{soprannomeAccanto(nome, g.soprannome) ?? g.nome}</Testo>}
        </View>
        {modifica && <Bottone testo="Modifica" accessibilityLabel={`Modifica ${g.nome}`} icona="edit-2" variante="neutro" onPress={modifica} />}
      </Card>
      <Bacheca g={g} />
      {g.amico && <Link href={{ pathname: '/statistiche-giocatore', params: { giocatore: g.amico.utente, periodo: 'sempre' } }} asChild>
        <CardAzione titolo="Statistiche" descrizione="I suoi numeri nelle sfide online" icona="bar-chart-2" />
      </Link>}
      <ElencoSponsor g={g} />
      {g.amico && <Testo variante="nota" colore="testoTenue">Nome, maglia e trofei arrivano dal suo telefono e si aggiornano da soli.</Testo>}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  scheda: { alignItems: 'center', gap: spazi.m },
  nome: { alignItems: 'center', alignSelf: 'stretch' },
});
