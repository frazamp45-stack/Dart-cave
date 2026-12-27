import { Link, router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useGruppo } from '@/online/useGruppo';
import { elencoGiocatori, salvaPartita } from '@/storage';
import { Bottone, Collegamento } from '@/ui/Bottone';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { StessaPersona } from '@/ui/StessaPersona';
import { Testo } from '@/ui/Testo';
import { spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { SceltaFormato, useFormato } from './Formato';
import { prepara } from './prepara';

export default function NuovaPartitaSchermata() {
  const { dati, stato, aggiorna } = useArchivio(elencoGiocatori);
  const gruppo = useGruppo(aggiorna);
  const [ordine, ordina] = useState<string[]>();
  const formato = useFormato();
  const [errore, segnala] = useState(false);
  const [attesa, attendi] = useState(false);
  const avvio = useRef(false);
  // Chi usa il telefono è già dentro, per primo: se giocano altri due si toglie con un tocco.
  const scelti = (ordine ?? dati?.filter((g) => g.mio).map((g) => g.id) ?? []).filter((id) => dati?.some((g) => g.id === id));

  async function inizia() {
    if (!dati || !scelti.length || avvio.current) return;
    avvio.current = true;
    attendi(true);
    segnala(false);
    try {
      const p = prepara(dati, scelti, formato.impostazioni);
      await salvaPartita(p);
      router.replace({ pathname: '/gioco', params: { id: p.id } });
    } catch {
      avvio.current = false;
      attendi(false);
      segnala(true);
    }
  }

  return (
    <Schermata azioni={dati && <>
      {errore && <Testo accessibilityRole="alert" colore="pericolo">Avvio non riuscito. Riprova.</Testo>}
      <Bottone testo={attesa ? 'Salvataggio…' : scelti.length === 1 ? 'Gioca da solo' : 'Inizia partita'} icona="play" disabled={!scelti.length || attesa} onPress={inizia} />
    </>}>
      {stato}
      {dati && <View style={s.sezioni}>
        <StessaPersona {...gruppo} />
        <Gruppo titolo="Ordine di lancio" azione={<Link href="/profilo" asChild><Collegamento testo="Gestisci giocatori" disabled={attesa} /></Link>}>
          {dati.map((g) => {
            const indice = scelti.indexOf(g.id);
            return (
              <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} maglia={g.maglia} posto={indice + 1} tu={!!g.mio}
                accessibilityRole="checkbox" accessibilityLabel={g.nome} accessibilityState={{ checked: indice >= 0 }} disabled={attesa}
                onPress={() => ordina(indice < 0 ? [...scelti, g.id] : scelti.filter((id) => id !== g.id))} />
            );
          })}
          {scelti.length < 2 && <Testo variante="nota" colore="testoTenue">
            {dati.length ? 'Tocca gli altri giocatori nell’ordine in cui tirano. Chi comincia si decide dopo.' : 'Crea almeno un profilo per giocare.'}
          </Testo>}
        </Gruppo>
        <SceltaFormato {...formato} />
      </View>}
    </Schermata>
  );
}

const s = StyleSheet.create({
  sezioni: { gap: spazi.l },
});
