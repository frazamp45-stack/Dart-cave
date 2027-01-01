import type { Giocatore, Partita } from '@dartcave/core';
import { momento } from '@dartcave/stats';
import { Pressable, StyleSheet, View } from 'react-native';
import { nomeInPartita } from '@/profilo';
import { nomeBreve } from '@/bot/livelli';
import { COPPE, paginaDi, pezziDi, TRAGUARDI_APP } from '@/trofei/catalogo';
import { trofeiDelGiocatore, usePartiteDiTutti } from '@/trofei/useTrofei';
import type { Traguardo } from '@dartcave/stats';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { Coppa, Stemma } from '@/ui/Trofeo';
import { spazi } from '@/ui/tema';
import { apriTrofeo } from './Griglia';

/** A fine partita, in locale e online: i trofei vinti qui per la prima volta. */
export function NuoviTrofei({ partita }: { partita: Partita }) {
  const { giocatori, partite } = usePartiteDiTutti(partita);
  if (!giocatori || partita.stato !== 'finita') return null;
  const quando = momento(partita);
  const gruppi = partita.giocatori.filter((g) => !g.bot).flatMap((x) => {
    const g: Giocatore = giocatori.find((y) => [y.id, y.mio?.online?.utente, y.amico?.utente].includes(x.id)) ?? { id: x.id, nome: x.nome, creatoIl: '' };
    const { vinti } = trofeiDelGiocatore(g, partite);
    const nuovi = Object.keys(vinti).filter((k) => vinti[k].quando === quando)
      .sort((a, b) => peso(b) - peso(a));
    return nuovi.length ? [{ g, vinti, nuovi }] : [];
  });
  return gruppi.map(({ g, vinti, nuovi }) => (
    <Card key={g.id} style={s.card}>
      <Testo variante="sottotitolo">{nuovi.length === 1 ? 'Nuovo trofeo' : `${nuovi.length} nuovi trofei`}{g.mio ? '' : ` per ${nomeInPartita(g)}`}</Testo>
      <View style={s.fila}>
        {nuovi.map((k) => {
          const { id, nome } = paginaDi(k);
          const coppa = COPPE.find((c) => c === id);
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Trofeo ${nome}`} onPress={() => apriTrofeo(id)} style={({ pressed }) => [s.trofeo, pressed && s.premuto]}>
              {coppa ? <Coppa personaggio={coppa} battuti={pezziDi(coppa).filter((p) => vinti[p.chiave]).length} lato={72} /> : <Stemma chiave={k as Traguardo} vinto lato={72} />}
              <Testo variante="nota" numberOfLines={2} maxFontSizeMultiplier={1.15} style={s.nome}>{coppa ? nomeBreve(coppa) : nome}</Testo>
            </Pressable>
          );
        })}
      </View>
    </Card>
  ));
}

/** Prima le coppe, poi i più difficili. */
const peso = (chiave: string) => TRAGUARDI_APP[chiave as Traguardo]?.difficolta ?? 9;

const s = StyleSheet.create({
  card: { gap: spazi.sm },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.sm },
  trofeo: { width: 84, alignItems: 'center', gap: spazi.xs },
  premuto: { opacity: 0.7 },
  nome: { textAlign: 'center' },
});
