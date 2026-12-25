import Feather from '@expo/vector-icons/Feather';
import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { LIVELLI } from '@/bot/livelli';
import { CardAzione } from '@/ui/Card';
import { FacciaBot } from '@/ui/FacciaBot';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { colori } from '@/ui/tema';

/** Il primo passo di una sfida in locale: contro una persona o contro un bot. */
export default function SfidaLocaleSchermata() {
  return (
    <Schermata>
      <Gruppo>
        <Link href="/nuova-partita" asChild>
          <CardAzione titolo="Vs. sfidante" descrizione="Con gli amici, su questo telefono"
            figura={<View style={s.icona}><Feather name="users" size={34} color={colori.suPrimario} /></View>} />
        </Link>
        <Link href="/sfida-bot" asChild>
          <CardAzione titolo="Vs. bot" descrizione={`${LIVELLI.length} livelli e il tuo Gemello, per allenarsi`}
            figura={<FacciaBot personaggio="cavernicolo" grado={4} dimensione={LATO} />} />
        </Link>
      </Gruppo>
    </Schermata>
  );
}

const LATO = 76;
const s = StyleSheet.create({
  icona: { width: LATO, height: LATO, borderRadius: LATO / 2, backgroundColor: colori.primario, alignItems: 'center', justifyContent: 'center' },
});
