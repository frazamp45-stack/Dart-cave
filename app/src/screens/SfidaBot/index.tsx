import { Link, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { sorteggiaChiInizia } from '@dartcave/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { creaGemello, type Gemello } from '@/bot/gemello';
import { LIVELLI, NOME_GEMELLO, PERSONAGGI, CLASSICI, SPECIALI, inFrase, nomeBreve, quantoForte, type LivelloBot, type Personaggio } from '@/bot/livelli';
import { preparaControBot, ultimeSfide } from '@/bot/partita';
import { useGruppo } from '@/online/useGruppo';
import { elencoGiocatori, elencoPartite, salvaPartita } from '@/storage';
import { Bottone, Collegamento } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { FacciaBot } from '@/ui/FacciaBot';
import { Scelta } from '@/ui/Scelta';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { decimali, percentuale } from '@/ui/numeri';
import { colori, raggio, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { SceltaFormato, useFormato } from '../NuovaPartita/Formato';

const TUTTI = [...CLASSICI, ...SPECIALI];

async function leggi() {
  const [giocatori, partite] = await Promise.all([elencoGiocatori(), elencoPartite()]);
  return { giocatori, partite };
}

/** Allenamento: si sceglie chi gioca, il bot e il formato. */
export default function SfidaBotSchermata() {
  const { dati, stato, aggiorna } = useArchivio(leggi);
  useGruppo(aggiorna);
  // Da una coppa si arriva con il bot già scelto.
  const iniziali = useLocalSearchParams<{ personaggio?: string; grado?: string }>();
  const [scelto, scegli] = useState('');
  const [altri, mostraAltri] = useState(false);
  const [toccato, cambiaPersonaggio] = useState(TUTTI.find((p) => p === iniziali.personaggio));
  const [toccati, cambiaGradi] = useState<Record<string, number>>(toccato && ['1', '2', '3', '4'].includes(iniziali.grado ?? '') ? { [toccato]: Number(iniziali.grado) } : {});
  const formato = useFormato();
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);
  const avvio = useRef(false);
  const giocatori = dati?.giocatori ?? [];
  const io = giocatori.find((g) => g.mio);
  const giocatore = giocatori.find((g) => g.id === scelto) ?? io ?? (giocatori.length === 1 ? giocatori[0] : undefined);
  // Finché non si tocca altro: l'ultimo bot sfidato da chi gioca, e per ognuno l'ultimo livello.
  const ultime = useMemo(() => ultimeSfide(dati?.partite ?? [], giocatore?.id), [dati, giocatore?.id]);
  const personaggio = toccato ?? TUTTI.find((p) => p === ultime.personaggio) ?? 'turista';
  const gradoDi = (p: Personaggio) => toccati[p] ?? ultime.gradi[p] ?? 1;
  const grado = gradoDi(personaggio);
  const suoi = LIVELLI.filter((l) => l.dati.personaggio === personaggio);
  const livello = suoi.find((l) => l.dati.grado === grado);
  const gemello = useMemo(() => (dati && giocatore ? creaGemello(dati.partite, giocatore.id) : undefined), [dati, giocatore]);
  const bot = livello ?? gemello;

  async function inizia() {
    if (!giocatore || !bot || avvio.current) return;
    avvio.current = true;
    attendi(true);
    segnala(false);
    try {
      const p = sorteggiaChiInizia(preparaControBot(giocatore, bot, formato.impostazioni));
      await salvaPartita(p);
      router.replace({ pathname: '/gioco', params: { id: p.id } });
    } catch {
      avvio.current = false;
      attendi(false);
      segnala(true);
    }
  }

  const volti = (quali: Personaggio[]) => (
    <View style={s.griglia}>
      {quali.map((p) => (
        <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: p === personaggio }} accessibilityLabel={nomeBreve(p)}
          onPress={() => cambiaPersonaggio(p)} style={({ pressed }) => [s.volto, p === personaggio && s.scelto, pressed && s.premuto]}>
          <FacciaBot personaggio={p} grado={gradoDi(p)} dimensione={76} />
          <Testo variante="etichetta" numberOfLines={1} maxFontSizeMultiplier={1.15}>{nomeBreve(p)}</Testo>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Schermata azioni={dati && <>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Avvio non riuscito. Riprova.</Testo>}
      <Bottone testo={attesa ? 'Salvataggio…' : giocatore ? `Sfida ${inFrase(livello ? nomeBreve(personaggio) : NOME_GEMELLO)}` : 'Scegli chi gioca'} icona="play" disabled={!giocatore || attesa} onPress={inizia} />
    </>}>
      {stato}
      {dati && <View style={s.sezioni}>
        {io && !altri ? (
          <Gruppo titolo="Chi gioca" azione={giocatori.length > 1 && <Collegamento testo="Cambia" onPress={() => mostraAltri(true)} />}>
            <SceltaGiocatore nome={io.nome} soprannome={io.soprannome} colore={io.colore} maglia={io.maglia} posto={1} tu coda={null} disabled />
          </Gruppo>
        ) : giocatori.length ? (
          <Scelta titolo="Chi gioca" opzioni={giocatori.map((g) => g.id)} valore={giocatore?.id ?? ''} scegli={scegli}
            etichetta={(id) => giocatori.find((g) => g.id === id)!.nome} />
        ) : (
          <Gruppo titolo="Chi gioca" azione={<Link href="/profilo" asChild><Collegamento testo="Crea un giocatore" /></Link>}>
            <Testo variante="nota" colore="testoTenue">Serve almeno un profilo per giocare.</Testo>
          </Gruppo>
        )}
        <Gruppo titolo="Avversario">
          {volti(CLASSICI)}
        </Gruppo>
        <Gruppo titolo="Speciali">
          {volti(SPECIALI)}
        </Gruppo>
        {livello && <Scelta titolo="Quanto è forte" opzioni={suoi.map((l) => l.dati.grado)} valore={grado} scegli={(g) => cambiaGradi({ ...toccati, [personaggio]: g })}
          etichetta={(g) => suoi[g - 1].aggettivo.replace(/^./, (x) => x.toUpperCase())} perRiga={2} />}
        <Card accessibilityLiveRegion="polite">
          {livello ? <DettaglioLivello l={livello} motto={PERSONAGGI[personaggio as keyof typeof PERSONAGGI].motto} /> : <DettaglioGemello g={gemello} />}
        </Card>
        <SceltaFormato {...formato} />
        <Testo variante="nota" colore="testoTenue">Le partite contro i bot hanno statistiche a parte: non cambiano la tua media, la classifica o il Wrapped.</Testo>
      </View>}
    </Schermata>
  );
}

function DettaglioLivello({ l, motto }: { l: LivelloBot; motto: string }) {
  return (
    <>
      <Testo variante="sottotitolo">{l.nome}</Testo>
      <Testo colore="testoTenue">{motto}</Testo>
      <Testo variante="etichetta" colore="secondarioVivo">{quantoForte(l)}</Testo>
    </>
  );
}

function DettaglioGemello({ g }: { g?: Gemello }) {
  return (
    <>
      <Testo variante="sottotitolo">Il Tuo Gemello</Testo>
      <Testo colore="testoTenue">
        {!g ? 'Scegli chi gioca: il Gemello copia lui.'
          : g.partite === 0 ? 'Non ti conosce ancora: parte da un giocatore medio e impara dalle tue partite.'
            : `Gioca come te nelle ultime ${g.partite === 1 ? 'partite: per ora una' : `${g.partite} partite`}. Se migliori tu, migliora anche lui.`}
      </Testo>
      {g && <Testo variante="etichetta" colore="secondarioVivo">
        Prime 9 · {decimali(g.prime9)}   Doppi · {percentuale(g.doppi)}{g.doppioPreferito ? `   Cerca il D${g.doppioPreferito}` : ''}
      </Testo>}
    </>
  );
}

const s = StyleSheet.create({
  sezioni: { gap: spazi.l },
  griglia: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  volto: {
    flexGrow: 1, flexBasis: '30%', alignItems: 'center', gap: spazi.xs, paddingVertical: spazi.sm, paddingHorizontal: spazi.xs,
    borderRadius: raggio.card, borderWidth: 2, borderColor: 'transparent', backgroundColor: colori.superficie,
  },
  scelto: { borderColor: colori.secondarioVivo, backgroundColor: colori.superficieAlta },
  premuto: { opacity: 0.7 },
});
