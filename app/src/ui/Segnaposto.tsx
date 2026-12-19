import { Link, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colori, spazi } from './tema';

/** Schermata provvisoria: verrà sostituita dalla schermata vera. */
export function Segnaposto(props: { titolo: string; compito: string; link?: { testo: string; href: Href }[] }) {
  return (
    <View style={stili.contenitore}>
      <Text style={stili.titolo}>{props.titolo}</Text>
      <Text style={stili.nota}>In costruzione · compito {props.compito}</Text>
      {props.link?.map((l) => (
        <Link key={l.testo} href={l.href} style={stili.link}>
          {l.testo}
        </Link>
      ))}
    </View>
  );
}

const stili = StyleSheet.create({
  contenitore: { flex: 1, backgroundColor: colori.sfondo, alignItems: 'center', justifyContent: 'center', gap: spazi.m },
  titolo: { color: colori.testo, fontSize: 28, fontWeight: '700' },
  nota: { color: colori.testoTenue },
  link: { color: colori.primario, fontSize: 18 },
});
