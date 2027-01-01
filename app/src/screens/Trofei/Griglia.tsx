import { conGemma, type Traguardo } from '@dartcave/stats';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { aChePunto, COPPE, pezziDi, TRAGUARDI_APP } from '@/trofei/catalogo';
import type { Vinti } from '@/trofei/useTrofei';
import { nomeBreve } from '@/bot/livelli';
import { Testo } from '@/ui/Testo';
import { Coppa, Stemma } from '@/ui/Trofeo';
import { colori, raggio, spazi } from '@/ui/tema';

/** `id` è un personaggio o la chiave di un traguardo. */
export const apriTrofeo = (id: string) => router.push({ pathname: '/trofeo', params: { id } });

/** Le sei coppe dei bot. */
export function Coppe({ vinti }: Pick<Vinti, 'vinti'>) {
  return (
    <View style={s.griglia}>
      {COPPE.map((c) => {
        const pezzi = pezziDi(c);
        const battuti = pezzi.filter((p) => vinti[p.chiave]).length;
        const conto = c === 'gemello' ? (battuti ? 'Battuto' : 'Da battere') : `${battuti} su ${pezzi.length}`;
        return (
          <Casella key={c} id={c} nome={nomeBreve(c)} sotto={conto} acceso={battuti > 0}>
            <Coppa personaggio={c} battuti={battuti} lato={84} />
          </Casella>
        );
      })}
    </View>
  );
}

/** Gli stemmi dei traguardi. Con `progressi` sotto a quelli da vincere c'è a che punto si è. */
export function Stemmi({ chiavi, vinti, progressi }: { chiavi: Traguardo[]; vinti: Vinti['vinti']; progressi?: Vinti['progressi'] }) {
  // Le caselle vuote tengono larghe uguali quelle dell'ultima riga.
  const resto = (3 - (chiavi.length % 3)) % 3;
  return (
    <View style={s.griglia}>
      {chiavi.map((k) => {
        const t = vinti[k];
        return (
          <Casella key={k} id={k} nome={TRAGUARDI_APP[k].nome} acceso={!!t} detto={conGemma(t) ? 'con la gemma' : undefined}
            sotto={t ? (t.volte > 1 ? `${t.volte} volte` : undefined) : progressi && aChePunto(k, progressi)}>
            <Stemma chiave={k} vinto={!!t} conGemma={conGemma(t)} lato={72} />
          </Casella>
        );
      })}
      {Array.from({ length: resto }, (_, i) => <View key={i} style={s.vuota} />)}
    </View>
  );
}

function Casella({ id, nome, sotto, acceso, detto, children }: { id: string; nome: string; sotto?: string; acceso: boolean; detto?: string; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[nome, acceso ? sotto ?? 'vinto' : sotto ?? 'da vincere', detto].filter(Boolean).join(', ')} onPress={() => apriTrofeo(id)}
      style={({ pressed }) => [s.casella, pressed && s.premuta]}>
      {children}
      <Testo variante="etichetta" colore={acceso ? 'testo' : 'testoTenue'} numberOfLines={2} maxFontSizeMultiplier={1.15} style={s.testo}>{nome}</Testo>
      {!!sotto && <Testo variante="nota" colore="testoTenue" numberOfLines={1} maxFontSizeMultiplier={1.15}>{sotto}</Testo>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  griglia: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  casella: { flexGrow: 1, flexBasis: '30%', alignItems: 'center', gap: spazi.xs, paddingVertical: spazi.sm, paddingHorizontal: spazi.xs, borderRadius: raggio.card, backgroundColor: colori.superficie },
  vuota: { flexGrow: 1, flexBasis: '30%', paddingHorizontal: spazi.xs },
  premuta: { opacity: 0.7 },
  testo: { textAlign: 'center' },
});
