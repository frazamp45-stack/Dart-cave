import type { Allenamento, Minigioco } from '@dartcave/core';
import { proveDi, recordDi } from '@dartcave/stats';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { GIOCHI, GRUPPI, inParole, minutiDi, nomeCompleto, ROUTINE, variantiDi } from '@/allenamento/catalogo';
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

/** Routine e minigiochi tra cui scegliere, e quello lasciato a metà. */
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
        <Gruppo titolo="Routine">
          {ROUTINE.map((r) => (
            <CardAzione key={r.id} titolo={r.nome} icona={r.icona} descrizione={`${r.breve} · ${minutiDi(r.passi)} min`}
              onPress={() => router.push({ pathname: '/allenamento-prepara', params: { routine: r.id } })} />
          ))}
        </Gruppo>
        {GRUPPI.map((g) => (
          <Gruppo key={g.titolo} titolo={g.titolo}>
            {g.giochi.map((gioco) => (
              <CardAzione key={gioco} titolo={GIOCHI[gioco].nome} icona={GIOCHI[gioco].icona} descrizione={sotto(gioco)}
                onPress={() => router.push({ pathname: '/allenamento-prepara', params: { gioco } })} />
            ))}
          </Gruppo>
        ))}
        <Testo variante="nota" colore="testoTenue">Gli allenamenti restano a parte: non cambiano la tua media, la classifica o il Wrapped. I trofei che vinci qui li vedono anche gli amici.</Testo>
      </View>}
    </Schermata>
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
