import Feather from '@expo/vector-icons/Feather';
import type { Giocatore } from '@dartcave/core';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { client } from '@/online/client';
import { mandaNome } from '@/online/nome';
import { presentaMio } from '@/online/presenza';
import { useSessione } from '@/online/useSessione';
import { nomeInPartita, soprannomeAccanto } from '@/profilo';
import { elencoGiocatori, eliminaGiocatore, salvaGiocatore } from '@/storage';
import { BottoneIcona, Collegamento } from '@/ui/Bottone';
import { Card, CardAzione } from '@/ui/Card';
import { Scelta } from '@/ui/Scelta';
import { SceltaGiocatore } from '@/ui/SceltaGiocatore';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, spazi, testoSu } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { ChiSei } from './ChiSei';
import { ModuloGiocatore } from './ModuloGiocatore';
import { giocatoreNuovo } from './profilo';
import { SceltaColore } from './SceltaColore';

/** Chi usa il telefono, e sotto gli altri giocatori. */
export default function ProfiloSchermata() {
  const { dati, aggiorna, stato } = useArchivio(elencoGiocatori);
  const [bozza, modifica] = useState<Giocatore>();
  const [cambia, cambiaGiocatore] = useState(false);
  const [errore, segnala] = useState(false);
  const sessione = useSessione();
  const io = dati?.find((g) => g.mio);

  if (!dati) return <Schermata>{stato}</Schermata>;
  if (!io || cambia) return (
    <ChiSei giocatori={dati} annulla={io && (() => cambiaGiocatore(false))} fatto={async () => {
      // La prima volta si è arrivati qui dalla Home: ci si torna.
      if (!io) return router.dismissTo('/');
      await aggiorna();
      cambiaGiocatore(false);
    }} />
  );

  async function salva(g: Giocatore) {
    await salvaGiocatore(g);
    if (g.mio) {
      presentaMio(g);
      // Senza rete si riprova da soli la prossima volta che si apre Online.
      if (sessione) void mandaNome(g, sessione.user.id).catch(() => {});
    }
    await aggiorna();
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
        elimina={esiste && !bozza.mio ? async () => { await eliminaGiocatore(bozza.id); await aggiorna(); modifica(undefined); } : undefined} />
    );
  }

  const altri = dati.filter((g) => !g.mio);
  const nome = nomeInPartita(io);
  const collegato = !!sessione && io.mio?.online?.utente === sessione.user.id;
  return (
    <Schermata>
      <Gruppo titolo="Il tuo profilo" azione={<Collegamento testo="Non sei tu?" onPress={() => cambiaGiocatore(true)} />}>
        <Card style={s.io}>
          <View style={s.riga}>
            <View style={[s.bollo, { backgroundColor: io.colore ?? colori.superficieAlta }]}>
              <Feather name="user" size={28} color={io.colore ? testoSu(io.colore) : colori.testo} />
            </View>
            <View style={s.nome}>
              <Testo variante="titolo" numberOfLines={1} adjustsFontSizeToFit>{nome}</Testo>
              {!!io.soprannome && <Testo colore="testoTenue" numberOfLines={1}>{soprannomeAccanto(nome, io.soprannome) ?? io.nome}</Testo>}
            </View>
            <BottoneIcona icona="edit-2" etichetta="Modifica il tuo profilo" onPress={() => modifica(io)} />
          </View>
          {!!io.soprannome && <Scelta titolo="In partita mi chiamo" opzioni={['nome', 'soprannome'] as const} perRiga={2}
            valore={io.mio?.colSoprannome ? 'soprannome' : 'nome'} etichetta={(v) => (v === 'nome' ? io.nome : io.soprannome!)}
            scegli={(v) => subito({ ...io, mio: { ...io.mio, colSoprannome: v === 'soprannome' } })} />}
          <Gruppo titolo="Il mio colore">
            <SceltaColore valore={io.colore} scegli={(colore) => subito({ ...io, colore })} />
          </Gruppo>
          {errore && <Testo accessibilityRole="alert" colore="pericolo">Non sono riuscito a salvare. Riprova.</Testo>}
        </Card>
        <Link href="/suoni" asChild>
          <CardAzione titolo="Suoni" descrizione={io.canzoneIngresso ? `Ingresso · ${io.canzoneIngresso.nome}` : 'Canzone di ingresso, voci e tasti'} icona="music" />
        </Link>
        {!!client && <Link href="/online" asChild>
          <CardAzione titolo="Account online" icona="wifi"
            descrizione={!sessione ? 'Entra per giocare con gli amici' : collegato ? 'Collegato: gli amici ti vedono come qui' : 'Da collegare a questo profilo'} />
        </Link>}
      </Gruppo>

      <Gruppo titolo="Altri giocatori su questo telefono" azione={<Collegamento testo="Aggiungi" accessibilityLabel="Aggiungi giocatore" onPress={() => modifica(giocatoreNuovo(dati))} />}>
        {altri.length ? altri.map((g) => (
          <SceltaGiocatore key={g.id} nome={g.nome} soprannome={g.soprannome} colore={g.colore} accessibilityRole="button" accessibilityLabel={`Modifica ${g.nome}`}
            onPress={() => modifica(g)} coda={<Feather name="edit-2" size={18} color={colori.testoTenue} />} />
        )) : <Testo variante="nota" colore="testoTenue">Aggiungi chi gioca con te su questo telefono.</Testo>}
      </Gruppo>
    </Schermata>
  );
}

const s = StyleSheet.create({
  io: { gap: spazi.m },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.m },
  nome: { flex: 1 },
  bollo: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
