import type { Allenamento, Minigioco } from '@dartcave/core';
import { proveDi, recordDi } from '@dartcave/stats';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { aSorte, GIOCHI, GRUPPI, inParole, minutiDi, nomeCompleto, ROUTINE, variantiDi } from '@/allenamento/catalogo';
import { idDi } from '@/profilo';
import { elencoAllenamenti, eliminaAllenamento, mioGiocatore } from '@/storage';
import { Bottone, BottoneIcona, Fila } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';

async function leggi() {
  const [allenamenti, io] = await Promise.all([elencoAllenamenti(), mioGiocatore()]);
  return { allenamenti, io };
}

/** Il riscaldamento a sorte, i minigiochi e le routine tra cui scegliere, e quello lasciato a metà. */
export default function AllenamentoSchermata() {
  const { dati, stato, aggiorna } = useArchivio(leggi);
  const ids = dati?.io ? idDi(dati.io) : [];
  // Il record della variante che si è fatta per ultima.
  const sotto = (gioco: Minigioco) => {
    const prove = proveDi(dati?.allenamenti ?? [], ids, gioco);
    const variante = prove.at(-1)?.al.variante ?? variantiDi(gioco)[0];
    const record = recordDi(prove.filter((p) => p.al.variante === variante));
    return record ? `Record ${inParole(gioco, record.a.risultato!)}${variantiDi(gioco).length > 1 ? ` · ${GIOCHI[gioco].varianti[variante].nome}` : ''}` : GIOCHI[gioco].breve;
  };
  return (
    <Schermata>
      {stato}
      {dati && <View style={s.sezioni}>
        {dati.allenamenti.filter((al) => al.stato === 'in_corso').slice(0, 1).map((al) => <AMeta key={al.id} al={al} tolto={aggiorna} />)}
        <Riscaldamento ultimo={dati.allenamenti.filter((al) => al.stato === 'finita').sort((a, b) => b.creataIl.localeCompare(a.creataIl))[0]?.gioco} />
        {GRUPPI.map((g) => (
          <Gruppo key={g.titolo} titolo={g.titolo}>
            {g.giochi.map((gioco) => (
              <CardAzione key={gioco} titolo={GIOCHI[gioco].nome} icona={GIOCHI[gioco].icona} descrizione={sotto(gioco)}
                onPress={() => router.push({ pathname: '/allenamento-prepara', params: { gioco } })} />
            ))}
          </Gruppo>
        ))}
        <Gruppo titolo="Più giochi in fila">
          {ROUTINE.map((r) => (
            <CardAzione key={r.id} titolo={r.nome} icona={r.icona} descrizione={`${r.breve} · ${minutiDi(r.passi)} min`}
              onPress={() => router.push({ pathname: '/allenamento-prepara', params: { routine: r.id } })} />
          ))}
        </Gruppo>
        <Testo variante="nota" colore="testoTenue">Gli allenamenti restano a parte: non cambiano la tua media, la classifica o il Wrapped. I trofei che vinci qui li vedono anche gli amici.</Testo>
      </View>}
    </Schermata>
  );
}

/** Da quanto resta ogni nome che scorre: sempre di più, come una ruota che si ferma. */
const SCATTI = [60, 60, 60, 70, 80, 100, 130, 170, 230, 650];

/** Sorteggia un minigioco: i nomi scorrono, l'ultimo è quello uscito. */
function Riscaldamento({ ultimo }: { ultimo?: Minigioco }) {
  const [nome, scorri] = useState<string>();
  const attesa = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Uscendo a metà il sorteggio si ferma, tornando si può rifare.
  useFocusEffect(useCallback(() => () => { clearTimeout(attesa.current); scorri(undefined); }, []));

  function sorteggia() {
    if (nome) return;
    const uscito = aSorte(ultimo);
    const giri = [uscito.gioco];
    while (giri.length < SCATTI.length) giri.unshift(aSorte(giri[0]).gioco);
    const passo = (i: number) => {
      if (i === giri.length) return router.push({ pathname: '/allenamento-prepara', params: { gioco: uscito.gioco, uscita: uscito.variante } });
      scorri(GIOCHI[giri[i]].nome);
      void Haptics.selectionAsync().catch(() => {});
      attesa.current = setTimeout(() => passo(i + 1), SCATTI[i]);
    };
    passo(0);
  }

  return (
    <Fila>
      <CardAzione titolo={nome ?? 'Riscaldamento'} descrizione={nome ? 'Vediamo cosa esce…' : 'Esce un gioco a sorte'} icona="shuffle" accento="primario" onPress={sorteggia} />
    </Fila>
  );
}

function AMeta({ al, tolto }: { al: Allenamento; tolto: () => void }) {
  return (
    <Card style={s.card}>
      <View>
        <Testo variante="etichetta" colore="testoTenue">Lasciato a metà</Testo>
        <Testo variante="sottotitolo">{nomeCompleto(al)}</Testo>
      </View>
      <Fila>
        <Bottone testo="Riprendi" icona="play" affiancato onPress={() => router.push({ pathname: '/allenamento-gioco', params: { id: al.id } })} />
        <BottoneIcona icona="trash-2" etichetta="Cancella allenamento" variante="pericolo" onPress={() => void eliminaAllenamento(al.id).then(tolto, tolto)} />
      </Fila>
    </Card>
  );
}

const s = StyleSheet.create({
  sezioni: { gap: spazi.l },
  card: { gap: spazi.m },
});
