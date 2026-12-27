import type { Giocatore } from '@dartcave/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { FondoMaglia, Maglia } from '@/ui/Maglia';
import { disegni, famiglieDisegni } from '@/ui/disegni';
import { magliaInScheda, magliaValida } from '@/ui/maglie';
import { Gruppo } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, contorno, raggio, secondoPer, spazi, testoSu } from '@/ui/tema';
import { SceltaColore } from './SceltaColore';

/** Primo colore, secondo colore e disegno, con la maglia e la scheda di gioco che cambiano subito. */
export function SceltaMaglia({ g, cambia, disabled }: { g: Giocatore; cambia: (g: Giocatore) => void; disabled?: boolean }) {
  const colore = g.colore ?? coloriGiocatori[0];
  const maglia = magliaValida(g.maglia);
  // Il secondo colore si ricorda anche con la tinta unita.
  const secondo = g.maglia?.secondo ?? secondoPer(colore);
  const scheda = maglia && magliaInScheda(colore, maglia, true);
  const testo = { color: scheda?.testo ?? testoSu(colore) };
  return (
    <>
      <View style={s.prova}>
        <Maglia colore={colore} disegno={maglia?.disegno} secondo={secondo} lato={132} />
        <View accessibilityLabel="Come si vede in partita" style={[s.scheda, { backgroundColor: colore }, contorno(colore)]}>
          {scheda && <FondoMaglia colore={scheda.colore} secondo={scheda.secondo} disegno={maglia!.disegno} />}
          <Testo variante="sottotitolo" numberOfLines={1} style={testo}>{g.nome.trim() || 'In partita'}</Testo>
          <Testo variante="enorme" style={testo}>501</Testo>
        </View>
      </View>
      <Gruppo titolo="Primo colore">
        <SceltaColore valore={colore} disabled={disabled} scegli={(c) => cambia({ ...g, colore: c })} />
      </Gruppo>
      <Gruppo titolo="Secondo colore">
        <SceltaColore valore={secondo} disabled={disabled} scegli={(c) => cambia({ ...g, maglia: { disegno: g.maglia?.disegno ?? 'unita', secondo: c } })} />
      </Gruppo>
      {famiglieDisegni.map((famiglia) => <Gruppo key={famiglia.nome} titolo={famiglia.nome}>
        <View accessibilityRole="radiogroup" accessibilityLabel={famiglia.nome} style={s.disegni}>
          {famiglia.disegni.map((d) => {
            const scelto = d === (maglia?.disegno ?? 'unita');
            return (
              <Pressable key={d} accessibilityRole="radio" accessibilityLabel={disegni[d].nome} accessibilityState={{ checked: scelto }} disabled={disabled}
                onPress={() => cambia({ ...g, colore, maglia: { disegno: d, secondo } })} style={({ pressed }) => [s.disegno, scelto && s.scelto, pressed && s.premuto]}>
                <Maglia colore={colore} disegno={d} secondo={secondo} lato={64} />
                <Testo variante="nota" numberOfLines={1} maxFontSizeMultiplier={1.15}>{disegni[d].nome}</Testo>
              </Pressable>
            );
          })}
        </View>
      </Gruppo>)}
    </>
  );
}

const s = StyleSheet.create({
  prova: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spazi.m },
  scheda: { flex: 1, maxWidth: 200, height: 120, justifyContent: 'space-between', padding: spazi.m, borderRadius: raggio.card, overflow: 'hidden' },
  disegni: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  disegno: {
    flexGrow: 1, flexBasis: '30%', alignItems: 'center', gap: spazi.xs, paddingVertical: spazi.s, paddingHorizontal: spazi.xs,
    borderRadius: raggio.card, borderWidth: 2, borderColor: 'transparent', backgroundColor: colori.superficie,
  },
  scelto: { borderColor: colori.secondarioVivo, backgroundColor: colori.superficieAlta },
  premuto: { opacity: 0.7 },
});
