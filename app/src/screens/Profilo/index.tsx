import Feather from '@expo/vector-icons/Feather';
import type { Giocatore } from '@dartcave/core';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { client } from '@/online/client';
import { presentaMio } from '@/online/presenza';
import { useGruppo } from '@/online/useGruppo';
import { useSessione } from '@/online/useSessione';
import { giocatoreNuovo, nomeInPartita, soprannomeAccanto } from '@/profilo';
import { elencoGiocatori, eliminaGiocatore, salvaGiocatore, unisciGiocatori } from '@/storage';
import { Bottone, Collegamento } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { MagliaSponsor } from '@/ui/Sponsor';
import { Scelta } from '@/ui/Scelta';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { StessaPersona } from '@/ui/StessaPersona';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, spazi } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { sponsorValidi } from '@/sponsor';
import { ChiSei } from './ChiSei';
import { Contratto, ElencoSponsor } from './Contratto';
import { ProfiloAltro } from './ProfiloAltro';
import { Bacheca } from '../Trofei/Bacheca';
import { ModuloGiocatore } from './ModuloGiocatore';

/** Chi usa il telefono, e sotto gli altri giocatori. */
export default function ProfiloSchermata() {
  const { dati, aggiorna, stato } = useArchivio(elencoGiocatori);
  const gruppo = useGruppo(aggiorna);
  const [bozza, modifica] = useState<Giocatore>();
  const [visitato, visita] = useState<string>();
  const [cambia, cambiaGiocatore] = useState(false);
  const [errore, segnala] = useState(false);
  const [firmato, firma] = useState(false);
  const sessione = useSessione();
  const io = dati?.find((g) => g.mio);

  if (!dati) return <Schermata>{stato}</Schermata>;
  // La prima volta si è arrivati qui dalla Home: ci si torna.
  if (io && firmato) return <Contratto g={io} avanti={() => router.dismissTo('/')} />;
  if (!io || cambia) return (
    <ChiSei giocatori={dati} annulla={io && (() => cambiaGiocatore(false))} fatto={async () => {
      firma(!io);
      await aggiorna();
      cambiaGiocatore(false);
    }} />
  );

  async function salva(g: Giocatore) {
    await salvaGiocatore(g);
    await aggiorna();
    if (g.mio) {
      presentaMio(g);
      void gruppo.controlla(true);
    }
  }
  const subito = (g: Giocatore) => {
    segnala(false);
    salva(g).catch(() => segnala(true));
  };

  if (bozza) {
    const esiste = dati.some((g) => g.id === bozza.id);
    return (
      <ModuloGiocatore key={bozza.id} titolo={bozza.mio ? 'Il tuo profilo' : esiste ? 'Modifica giocatore' : 'Nuovo giocatore'} iniziale={bozza}
        chiudi={() => modifica(undefined)} salva={async (g) => { await salva(g); modifica(undefined); }}
        elimina={esiste && !bozza.mio ? async () => { await eliminaGiocatore(bozza.id); await aggiorna(); modifica(undefined); } : undefined}
        amici={esiste && !bozza.mio ? dati.filter((g) => g.amico) : []}
        unisci={async (amico) => { await unisciGiocatori(bozza.id, amico.id); await aggiorna(); modifica(undefined); }} />
    );
  }

  const altro = dati.find((g) => g.id === visitato);
  if (altro) return <ProfiloAltro key={altro.id} g={altro} chiudi={() => visita(undefined)} modifica={altro.amico ? undefined : () => modifica(altro)} />;

  const amici = dati.filter((g) => g.amico);
  const altri = dati.filter((g) => !g.mio && !g.amico);
  const riga = (g: Giocatore) => (
    <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} maglia={g.maglia} accessibilityRole="button" accessibilityLabel={`Apri il profilo di ${g.nome}`}
      onPress={() => visita(g.id)} coda={<Feather name="chevron-right" size={18} color={colori.testoTenue} />} />
  );
  const nome = nomeInPartita(io);
  const collegato = !!sessione && io.mio?.online?.utente === sessione.user.id;
  return (
    <Schermata>
      <Gruppo titolo="Il tuo profilo" azione={<Collegamento testo="Non sei tu?" onPress={() => cambiaGiocatore(true)} />}>
        <Card style={s.io}>
          <View style={s.testa}>
            <MagliaSponsor colore={io.colore ?? coloriGiocatori[0]} disegno={io.maglia?.disegno} secondo={io.maglia?.secondo} sponsor={sponsorValidi(io.sponsor)} lato={260} />
            <View style={s.nome}>
              <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
              {!!io.soprannome && <Testo colore="testoTenue" numberOfLines={1}>{soprannomeAccanto(nome, io.soprannome) ?? io.nome}</Testo>}
            </View>
          </View>
          {!!io.soprannome && <Scelta titolo="In partita mi chiamo" opzioni={['nome', 'soprannome'] as const} perRiga={2}
            valore={io.mio?.colSoprannome ? 'soprannome' : 'nome'} etichetta={(v) => (v === 'nome' ? io.nome : io.soprannome!)}
            scegli={(v) => subito({ ...io, mio: { ...io.mio, colSoprannome: v === 'soprannome' } })} />}
          <Bottone testo="Cambia maglia e nome" icona="edit-2" onPress={() => modifica(io)} />
          {errore && <Testo accessibilityRole="alert" colore="pericolo">Non sono riuscito a salvare. Riprova.</Testo>}
        </Card>
      </Gruppo>
      <Bacheca g={io} />
      <Gruppo>
        <ElencoSponsor g={io} />
        <Link href="/suoni" asChild>
          <CardAzione titolo="Suoni" descrizione={io.canzoneIngresso ? `Ingresso · ${io.canzoneIngresso.nome}` : 'Canzone di ingresso, voci e tasti'} icona="music" />
        </Link>
        {!!client && <Link href="/online" asChild>
          <CardAzione titolo="Account online" icona="wifi"
            descrizione={!sessione ? 'Entra per giocare con gli amici' : collegato ? 'Collegato: gli amici ti vedono come qui' : 'Da collegare a questo profilo'} />
        </Link>}
      </Gruppo>

      <StessaPersona {...gruppo} />
      {amici.length > 0 && <Gruppo titolo="Amici con l’account">
        {amici.map(riga)}
        <Testo variante="nota" colore="testoTenue">Il loro profilo arriva da solo: lo cambiano dal loro telefono.</Testo>
      </Gruppo>}
      <Gruppo titolo={amici.length ? 'Solo su questo telefono' : 'Altri giocatori su questo telefono'} azione={<Collegamento testo="Aggiungi" accessibilityLabel="Aggiungi giocatore" onPress={() => modifica(giocatoreNuovo(dati))} />}>
        {altri.length ? altri.map(riga) : <Testo variante="nota" colore="testoTenue">Aggiungi chi gioca con te e non ha l’account.</Testo>}
      </Gruppo>
    </Schermata>
  );
}

const s = StyleSheet.create({
  io: { gap: spazi.m },
  testa: { alignItems: 'center', gap: spazi.s },
  nome: { alignItems: 'center', alignSelf: 'stretch' },
});
