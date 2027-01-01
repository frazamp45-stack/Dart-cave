import { useEffect, useState } from 'react';
import { apriCopia, conCartella, copiaInCartella, esportaCopia, scegliCartella, statoCopie, ultimaInCartella, type StatoCopie } from '@/copie';
import { nomeCartella, type Copia } from '@/copie/formato';
import { elencoAllenamenti, elencoGiocatori, elencoPartite, recupera } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Dialogo } from '@/ui/Dialogo';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';

const data = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const quando = (iso: string) => data.format(new Date(iso));
const partite = (n: number) => (n === 1 ? '1 partita' : `${n} partite`);

/** Una copia pronta da recuperare, con quello che manca su questo telefono. */
type Trovata = Copia & { mancanti: number };

export default function CopieSchermata() {
  const [stato, imposta] = useState<StatoCopie>({});
  const [occupato, attendi] = useState(false);
  const [esito, mostra] = useState<{ testo: string; errore?: boolean }>();
  const [trovata, proponi] = useState<Trovata>();
  useEffect(() => { void statoCopie().then(imposta); }, []);

  /** Un'azione alla volta, con il suo esito scritto sotto. */
  async function fai(azione: () => Promise<string | undefined>) {
    if (occupato) return;
    attendi(true);
    mostra(undefined);
    try {
      const testo = await azione();
      if (testo) mostra({ testo });
    } catch (e) {
      mostra({ testo: e instanceof Error ? e.message : 'Operazione non riuscita. Riprova.', errore: true });
    } finally {
      imposta(await statoCopie());
      attendi(false);
    }
  }

  async function confronta(copia: Copia): Promise<Trovata> {
    const [qui, profili, prove] = [await elencoPartite(), await elencoGiocatori(), await elencoAllenamenti()].map((l) => new Set(l.map((x) => x.id)));
    const mancanti = copia.partite.filter((p) => !qui.has(p.id)).length;
    return { ...copia, mancanti, giocatori: copia.giocatori.filter((g) => !profili.has(g.id)), allenamenti: (copia.allenamenti ?? []).filter((al) => !prove.has(al.id)) };
  }

  const cartella = () => fai(async () => {
    const nuovo = await scegliCartella();
    if (!nuovo?.cartella) return undefined;
    // App reinstallata: prima di scrivere si offre quello che c'è già, così non va perso.
    const vecchia = await ultimaInCartella(nuovo.cartella).catch(() => undefined);
    const confronto = vecchia && (await confronta(vecchia));
    if (confronto?.mancanti || confronto?.allenamenti?.length) {
      proponi(confronto);
      return undefined;
    }
    await copiaInCartella();
    return 'Cartella scelta e prima copia salvata.';
  });

  const salva = () => fai(async () => {
    if (!conCartella) {
      await esportaCopia();
      return undefined;
    }
    if (!stato.cartella) throw new Error('Scegli prima la cartella.');
    await copiaInCartella();
    return 'Copia salvata.';
  });

  const cerca = () => fai(async () => {
    const copia = await apriCopia();
    if (!copia) return undefined;
    const confronto = await confronta(copia);
    if (!confronto.mancanti && !confronto.giocatori.length && !confronto.allenamenti?.length) return 'Tutto quello che c’è nella copia è già su questo telefono.';
    proponi(confronto);
    return undefined;
  });

  const conferma = () => fai(async () => {
    const { giocatori, partite: tutte, allenamenti, mancanti } = trovata!;
    proponi(undefined);
    await recupera(giocatori, tutte, allenamenti);
    return !mancanti ? 'Copia recuperata.' : mancanti === 1 ? 'Recuperata 1 partita.' : `Recuperate ${mancanti} partite.`;
  });

  return (
    <Schermata azioni={<>
      {conCartella && !stato.cartella
        ? <Bottone testo="Scegli la cartella" icona="folder" disabled={occupato} onPress={cartella} />
        : <Bottone testo="Salva una copia adesso" icona="save" disabled={occupato} onPress={salva} />}
      <Bottone testo="Recupera da una copia" icona="rotate-ccw" variante="neutro" disabled={occupato} onPress={cerca} />
    </>}>
      {conCartella ? (
        <Card>
          <Testo variante="sottotitolo">Ogni settimana, da sola</Testo>
          <Testo>Quando apri l’app e sono passati sette giorni, salva una copia nella cartella e tiene le ultime due. La cartella resta anche se togli l’app.</Testo>
          {stato.cartella && <>
            <Testo colore="testoTenue">Cartella: {nomeCartella(stato.cartella)}</Testo>
            <Testo colore="testoTenue">Ultima copia: {stato.ultima ? quando(stato.ultima) : '–'}</Testo>
            <Bottone testo="Cambia cartella" icona="folder" variante="neutro" disabled={occupato} onPress={cartella} />
          </>}
        </Card>
      ) : (
        <Card>
          <Testo variante="sottotitolo">Una copia quando vuoi</Testo>
          <Testo>Salva la copia fuori dall’app, per esempio in File o su iCloud Drive. Se cambi telefono o reinstalli, la recuperi da lì.</Testo>
        </Card>
      )}
      <Card>
        <Testo variante="sottotitolo">Cosa c’è dentro</Testo>
        <Testo>I giocatori, le partite e gli allenamenti di questo telefono. Gli audio vanno ricaricati da Suoni. Le sfide online sono già sul server.</Testo>
      </Card>
      {esito && <Testo accessibilityRole="alert" colore={esito.errore ? 'pericolo' : 'verde'}>{esito.testo}</Testo>}
      {trovata && (
        <Dialogo titolo={trovata.mancanti ? `Recuperare ${partite(trovata.mancanti)}?` : trovata.allenamenti?.length ? 'Recuperare gli allenamenti?' : 'Recuperare i giocatori?'} onChiudi={() => proponi(undefined)}
          testo={`Copia del ${quando(trovata.creataIl)}. Quello che hai già su questo telefono non cambia.`}>
          <Bottone testo="Recupera" onPress={conferma} />
          <Bottone testo="Non ora" variante="neutro" onPress={() => proponi(undefined)} />
        </Dialogo>
      )}
    </Schermata>
  );
}
