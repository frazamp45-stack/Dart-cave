import { Link, type Href } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Bottone } from './Bottone';
import { Card, CardAzione } from './Card';
import { Schermata } from './Schermata';
import { Testo } from './Testo';
import { colori, spazi } from './tema';

type Azione = { testo: string; href: Href };
type Props = { titolo: string; compito: string; link?: Azione[] };

const anteprime: Partial<Record<string, Pick<React.ComponentProps<typeof CardAzione>, 'icona' | 'descrizione' | 'accento'>>> = {
  '/nuova-partita': { icona: 'target', descrizione: '501, 301 o 170', accento: 'primario' },
  '/statistiche': { icona: 'bar-chart-2', descrizione: 'Medie e vittorie', accento: 'secondario' },
  '/giocatori': { icona: 'users', descrizione: 'Gestisci i profili' },
  '/storico': { icona: 'clock', descrizione: 'Rivedi le partite' },
};

/** Anteprima dei componenti M1 sulle rotte provvisorie, fino a M3–M7. */
export function Segnaposto({ titolo, compito, link = [] }: Props) {
  const { fontScale } = useWindowDimensions();
  const principali = [];
  const altre = [];
  for (const { testo, href } of link) {
    const dati = typeof href === 'string' ? anteprime[href] : undefined;
    const elemento = (
      <Link key={testo} href={href} asChild>
        {dati ? <CardAzione titolo={testo} {...dati} /> : <Bottone testo={testo} icona="play" />}
      </Link>
    );
    if (dati?.accento) principali.push(elemento);
    else altre.push(elemento);
  }
  return (
    <Schermata>
      <View style={stili.intestazione}>
        <View style={stili.sopratitolo}>
          <View style={stili.tratto} />
          <Testo variante="etichetta" colore="primario">Double out</Testo>
        </View>
        <Testo variante="titolo">{titolo}</Testo>
      </View>
      {principali.length > 0 && (
        <View style={[stili.azioni, fontScale > 1.15 && stili.colonna]}>
          {principali}
        </View>
      )}
      {altre}
      {link.length === 0 ? (
        <Card>
          <Testo variante="sottotitolo">In costruzione</Testo>
          <Testo colore="testoTenue">Questa schermata sarà disponibile con {compito}.</Testo>
          <Link href="/" asChild>
            <Bottone testo="Torna alla Home" variante="neutro" icona="arrow-left" />
          </Link>
        </Card>
      ) : (
        <Testo variante="nota" colore="testoTenue">Anteprima · {compito} in costruzione</Testo>
      )}
    </Schermata>
  );
}

const stili = StyleSheet.create({
  intestazione: { gap: spazi.xs, marginBottom: spazi.s },
  sopratitolo: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  tratto: { width: spazi.l, height: 2, backgroundColor: colori.primario },
  azioni: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.sm },
  colonna: { flexDirection: 'column' },
});
