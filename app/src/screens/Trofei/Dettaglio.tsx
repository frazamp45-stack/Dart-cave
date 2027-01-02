import type { Giocatore } from '@dartcave/core';
import { conGemma, DA_ALLENAMENTO, DA_BOT, OBIETTIVI, SPECIALE_DI, type Traguardo, type Trofeo } from '@dartcave/stats';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { nomeBreve, PERSONAGGI } from '@/bot/livelli';
import { nomeInPartita } from '@/profilo';
import { aChePunto, controChi, COPPE, dettaglio, DIFFICOLTA, giorno, pezziDi, TRAGUARDI_APP } from '@/trofei/catalogo';
import { trofeiDelGiocatore, usePartiteDiTutti, type Vinti } from '@/trofei/useTrofei';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { FacciaBot } from '@/ui/FacciaBot';
import { Maglia } from '@/ui/Maglia';
import { Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { Coppa, Gemma, Stemma } from '@/ui/Trofeo';
import { Tu } from '@/ui/Tu';
import { colori, coloriGiocatori, misure, spazi } from '@/ui/tema';
import { TogliTrofei } from './TogliTrofei';

type Persona = Vinti & { g: Giocatore };
type Togli = { onTolto: () => void };

/** Una coppa o un traguardo: cosa serve e chi del gruppo ce l'ha, con quando e come. */
export default function TrofeoSchermata() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { giocatori, partite, allenamenti, stato, aggiorna } = usePartiteDiTutti();
  if (!giocatori) return <Schermata>{stato}</Schermata>;
  const persone = giocatori.map((g): Persona => ({ g, ...trofeiDelGiocatore(g, partite, allenamenti) }));
  const io = persone.find((p) => p.g.mio);

  if ((COPPE as string[]).includes(id)) return <PaginaCoppa personaggio={id} persone={persone} io={io} onTolto={aggiorna} />;
  const chiave = id as Traguardo;
  const t = TRAGUARDI_APP[chiave];
  if (!t) return <Schermata><Testo colore="testoTenue">Trofeo non trovato</Testo></Schermata>;
  const punto = io && !io.vinti[chiave] && aChePunto(chiave, io.progressi);
  return (
    <Schermata>
      <Intestazione titolo={t.nome} sotto={DA_BOT.includes(chiave) ? 'Speciali dei bot' : `Trofei ${DIFFICOLTA[t.difficolta].toLowerCase()}`} />
      <Card style={s.testa}>
        <Stemma chiave={chiave} vinto={!!io?.vinti[chiave]} conGemma={conGemma(io?.vinti[chiave])} lato={160} />
        <Testo style={s.centrato}>{t.come}</Testo>
        {punto ? <Testo variante="etichetta" colore="secondarioVivo">Sei a {punto}</Testo> : null}
        {!OBIETTIVI[chiave] && !DA_ALLENAMENTO.includes(chiave) && !DA_BOT.includes(chiave) && !conGemma(io?.vinti[chiave]) && (
          <View style={s.nome}><Gemma lato={20} /><Testo variante="nota" colore="testoTenue" style={s.stringi}>La gemma si vince facendolo contro una persona, in locale o online.</Testo></View>
        )}
      </Card>
      <Card style={s.livello}>
        <Testo variante="sottotitolo">Chi ce l’ha</Testo>
        <ChiCeLHa chiave={chiave} persone={persone} nessuno="Ancora nessuno: chi sarà il primo?" onTolto={aggiorna} />
      </Card>
    </Schermata>
  );
}

function PaginaCoppa({ personaggio, persone, io, ...togli }: { personaggio: string; persone: Persona[]; io?: Persona } & Togli) {
  const pezzi = pezziDi(personaggio);
  const battuti = pezzi.filter((p) => io?.vinti[p.chiave]).length;
  const gemello = personaggio === 'gemello';
  const speciale = SPECIALE_DI[personaggio];
  // Si propone il più facile che manca; a coppa piena l'ultimo.
  const prossimo = pezzi.find((p) => !io?.vinti[p.chiave]) ?? pezzi[pezzi.length - 1];
  return (
    <Schermata azioni={<Bottone testo={`Sfida ${prossimo.nome.replace(/^Il /, 'il ')}`} icona="play"
      onPress={() => router.push({ pathname: '/sfida-bot', params: { personaggio, grado: String(gemello ? 1 : prossimo.grado) } })} />}>
      <Intestazione titolo={`Coppa ${gemello ? 'del Gemello' : nomeBreve(personaggio).replace(/^Il /, 'del ').replace(/^Zio/, 'di Zio')}`}
        sotto={gemello ? undefined : `${battuti} livelli su ${pezzi.length}`} />
      <Card style={s.testa}>
        <Coppa personaggio={personaggio} battuti={battuti} lato={160} />
        <Testo colore="testoTenue" style={s.centrato}>{gemello ? 'Gioca come te. Ognuno ha il suo.' : PERSONAGGI[personaggio as keyof typeof PERSONAGGI].motto}</Testo>
      </Card>
      <Pressable accessibilityRole="button" accessibilityLabel={`Trofeo speciale: ${TRAGUARDI_APP[speciale].nome}. ${TRAGUARDI_APP[speciale].come}`}
        onPress={() => router.push({ pathname: '/trofeo', params: { id: speciale } })} style={({ pressed }) => pressed && s.premuta}>
        <Card style={s.riga}>
          <Stemma chiave={speciale} vinto={!!io?.vinti[speciale]} lato={64} />
          <View style={s.testi}>
            <Testo variante="sottotitolo">{TRAGUARDI_APP[speciale].nome}</Testo>
            <Testo variante="nota" colore="testoTenue">{TRAGUARDI_APP[speciale].come}</Testo>
          </View>
        </Card>
      </Pressable>
      {pezzi.map((p) => (
        <Card key={p.chiave} style={s.livello}>
          <View style={s.riga}>
            <FacciaBot personaggio={personaggio} grado={p.grado} dimensione={48} />
            <View style={s.testi}>
              <Testo variante="sottotitolo">{p.nome}</Testo>
              {p.forza && <Testo variante="nota" colore="testoTenue">{p.forza}</Testo>}
            </View>
          </View>
          <ChiCeLHa chiave={p.chiave} persone={persone} nessuno="Non l’ha ancora battuto nessuno." {...togli} />
        </Card>
      ))}
    </Schermata>
  );
}

/** Prima io, poi gli altri dal primo che ci è riuscito. */
function ChiCeLHa({ chiave, persone, nessuno, onTolto }: { chiave: string; persone: Persona[]; nessuno: string } & Togli) {
  const chi = persone.flatMap((p): { g: Giocatore; t: Trofeo }[] => (p.vinti[chiave] ? [{ g: p.g, t: p.vinti[chiave] }] : []))
    .sort((a, b) => Number(!!b.g.mio) - Number(!!a.g.mio) || a.t.quando - b.t.quando);
  if (!chi.length) return <Testo variante="nota" colore="testoTenue">{nessuno}</Testo>;
  return (
    <View>
      {chi.map(({ g, t }) => {
        const come = dettaglio(chiave, t);
        const contro = controChi(t, persone.map((p) => p.g));
        const nome = nomeInPartita(g);
        return (
          <View key={g.id} style={s.persona}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${nome}, ${giorno(t)}${come ? `, ${come}` : ''}${contro ? `, ${contro}` : ''}`}
              onPress={() => router.push(g.mio ? '/profilo' : { pathname: '/giocatore', params: { id: g.id } })}
              style={({ pressed }) => [s.riga, pressed && s.premuta]}>
              <Maglia colore={g.colore ?? coloriGiocatori[0]} disegno={g.maglia?.disegno} secondo={g.maglia?.secondo} lato={36} />
              <View style={s.testi}>
                <View style={s.nome}><Testo variante="bottone" numberOfLines={1} style={s.stringi}>{nome}</Testo>{g.mio && <Tu />}</View>
                <Testo variante="nota" colore="testoTenue">{giorno(t)}{come ? `\n${come}` : ''}</Testo>
                {!!contro && <View style={s.nome}>{conGemma(t) && <Gemma lato={18} />}<Testo variante="nota" style={s.stringi}>{contro}</Testo></View>}
              </View>
            </Pressable>
            {g.mio && !DA_ALLENAMENTO.includes(chiave) && <TogliTrofei g={g} quando={t.quando} vinti={persone.find((p) => p.g === g)!.vinti} onFatto={onTolto} />}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  testa: { alignItems: 'center', gap: spazi.sm },
  centrato: { textAlign: 'center' },
  livello: { gap: spazi.sm },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.sm },
  persona: { minHeight: misure.tocco, paddingVertical: spazi.s, gap: spazi.s, borderTopWidth: 1, borderTopColor: colori.linea },
  premuta: { opacity: 0.7 },
  testi: { flex: 1 },
  nome: { flexDirection: 'row', alignItems: 'center', gap: spazi.s },
  stringi: { flexShrink: 1 },
});
