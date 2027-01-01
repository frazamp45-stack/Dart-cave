import type { Partita } from '@dartcave/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { idDi, nomeInPartita } from '@/profilo';
import { nomeBreve } from '@/bot/livelli';
import { COPPE, paginaDi, pezziDi } from '@/trofei/catalogo';
import { trofeiNuovi } from '@/trofei/nuovi';
import { puoTogliere, segnaPerTrofei } from '@/trofei/partitaTolta';
import { trofeiDelGiocatore, usePartiteDiTutti } from '@/trofei/useTrofei';
import { calcolaTrofei, conGemma, momento, type Traguardo } from '@dartcave/stats';
import { Collegamento } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Testo } from '@/ui/Testo';
import { Coppa, Stemma } from '@/ui/Trofeo';
import { spazi } from '@/ui/tema';
import { apriTrofeo } from './Griglia';
import { TogliTrofei } from './TogliTrofei';

/** A fine partita, in locale e online: i trofei vinti qui per la prima volta. */
export function NuoviTrofei({ partita }: { partita: Partita }) {
  const { giocatori, partite, allenamenti, aggiorna } = usePartiteDiTutti(partita);
  if (!giocatori) return null;
  const gruppi = trofeiNuovi(partita, giocatori, partite, allenamenti);
  const quando = momento(partita);
  // Chi ha tolto questa partita dai trofei può ripensarci.
  const tolti = giocatori.filter((g) => partita.giocatori.some((x) => idDi(g).includes(x.id)) && trofeiDelGiocatore(g, partite, allenamenti).esclusi.has(quando) && puoTogliere(g, quando, partite));
  // Niente di nuovo, ma un tiro sbagliato può aver dato una gemma o una volta in più.
  const io = giocatori.find((g) => g.mio && !gruppi.some((x) => x.g === g) && !tolti.includes(g) && Object.keys(calcolaTrofei([partita], idDi(g)).vinti).length);
  return <>{io && <TogliTrofei g={io} quando={quando} vinti={{}} onFatto={aggiorna} />}{gruppi.map(({ g, vinti, nuovi }) => (
    <Card key={g.id} style={s.card}>
      <Testo variante="sottotitolo">{nuovi.length === 1 ? 'Nuovo trofeo' : `${nuovi.length} nuovi trofei`}{g.mio ? '' : ` per ${nomeInPartita(g)}`}</Testo>
      <View style={s.fila}>
        {nuovi.map((k) => {
          const { id, nome } = paginaDi(k);
          const coppa = COPPE.find((c) => c === id);
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Trofeo ${nome}`} onPress={() => apriTrofeo(id)} style={({ pressed }) => [s.trofeo, pressed && s.premuto]}>
              {coppa ? <Coppa personaggio={coppa} battuti={pezziDi(coppa).filter((p) => vinti[p.chiave]).length} lato={72} /> : <Stemma chiave={k as Traguardo} vinto conGemma={conGemma(vinti[k])} lato={72} />}
              <Testo variante="nota" numberOfLines={2} maxFontSizeMultiplier={1.15} style={s.nome}>{coppa ? nomeBreve(coppa) : nome}</Testo>
            </Pressable>
          );
        })}
      </View>
      {giocatori.some((x) => x.id === g.id) && puoTogliere(g, quando, partite) && <TogliTrofei g={g} quando={quando} vinti={vinti} onFatto={aggiorna} />}
    </Card>
  ))}{tolti.map((g) => (
    <Card key={`tolta-${g.id}`} style={s.card}>
      <Testo colore="testoTenue">Questa partita non conta per i trofei{g.mio ? '' : ` di ${nomeInPartita(g)}`}.</Testo>
      <Collegamento testo="Falla contare di nuovo" onPress={() => void segnaPerTrofei(g, quando, true).then(aggiorna, () => {})} />
    </Card>
  ))}</>;
}

const s = StyleSheet.create({
  card: { gap: spazi.sm },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.sm },
  trofeo: { width: 84, alignItems: 'center', gap: spazi.xs },
  premuto: { opacity: 0.7 },
  nome: { textAlign: 'center' },
});
