import Feather from '@expo/vector-icons/Feather';
import { nuovoId, type Giocatore } from '@dartcave/core';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { elencoGiocatori, eliminaGiocatore, salvaGiocatore } from '@/storage';
import { Bottone, Fila } from '@/ui/Bottone';
import { Campo } from '@/ui/Campo';
import { CardAzione } from '@/ui/Card';
import { Dialogo } from '@/ui/Dialogo';
import { Gruppo, Schermata } from '@/ui/Schermata';
import { Intestazione } from '@/ui/Testata';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, nomiColori, spazi, testoSu } from '@/ui/tema';
import { useArchivio } from '@/ui/useArchivio';
import { aggiornaProfilo } from './profilo';

export default function GiocatoriSchermata() {
  const { dati, aggiorna, stato } = useArchivio(elencoGiocatori);
  const [bozza, modifica] = useState<Giocatore>();
  const [conferma, chiedi] = useState(false);
  const [errore, segnala] = useState('');
  const [occupato, attendi] = useState(false);
  const blocco = useRef(false);

  function apri(g?: Giocatore) {
    modifica(g);
    chiedi(false);
    segnala('');
  }

  async function registra(g: Giocatore) {
    if (blocco.current) return;
    blocco.current = true;
    attendi(true);
    try {
      if (conferma) await eliminaGiocatore(g.id);
      else {
        const profilo = aggiornaProfilo(g, g.nome, g.soprannome ?? '', g.colore);
        await salvaGiocatore(profilo);
      }
      apri();
      await aggiorna();
    } catch {
      segnala('Operazione non riuscita. Riprova.');
    } finally {
      blocco.current = false;
      attendi(false);
    }
  }

  if (bozza) {
    const esiste = dati?.some((g) => g.id === bozza.id);
    return (
      <Schermata key="modifica" azioni={
        <Fila>
          <Bottone testo="Annulla" variante="neutro" affiancato disabled={occupato} onPress={() => apri()} />
          <Bottone testo="Salva" accessibilityLabel="Salva giocatore" icona="check" affiancato disabled={occupato || !bozza.nome.trim()} onPress={() => registra(bozza)} />
        </Fila>
      }>
        <Intestazione titolo={esiste ? 'Modifica profilo' : 'Nuovo giocatore'} onIndietro={() => apri()} />
        <Campo titolo="Nome" placeholder="Nome del giocatore" value={bozza.nome} editable={!occupato}
          onChangeText={(nome) => modifica({ ...bozza, nome })} />
        <Campo titolo="Soprannome" placeholder="Facoltativo" value={bozza.soprannome ?? ''} editable={!occupato}
          onChangeText={(soprannome) => modifica({ ...bozza, soprannome })} />
        <Gruppo titolo="Colore in partita">
          <View style={s.palette}>
            {coloriGiocatori.map((colore) => (
              <Pressable key={colore} accessibilityRole="radio" disabled={occupato}
                accessibilityLabel={nomiColori[colore]}
                accessibilityState={{ checked: bozza.colore === colore }}
                style={[s.bollo, { backgroundColor: colore }]} onPress={() => modifica({ ...bozza, colore })}>
                {bozza.colore === colore && <Feather name="check" size={24} color={testoSu(colore)} />}
              </Pressable>
            ))}
          </View>
        </Gruppo>
        {bozza.canzoneIngresso && <Testo variante="nota" colore="testoTenue">Ingresso · {bozza.canzoneIngresso.nome}</Testo>}
        {esiste && <Bottone testo="Elimina profilo" variante="pericolo" icona="trash-2" disabled={occupato} onPress={() => chiedi(true)} />}
        {!!errore && !conferma && <Testo accessibilityRole="alert" colore="pericolo">{errore}</Testo>}
        {conferma && (
          <Dialogo titolo={`Eliminare ${bozza.nome}?`} testo={errore || 'Le partite restano nello storico.'} onChiudi={() => chiedi(false)}>
            <Bottone testo="No, tienilo" disabled={occupato} onPress={() => chiedi(false)} />
            <Bottone testo="Sì, elimina" icona="trash-2" variante="pericolo" disabled={occupato} onPress={() => registra(bozza)} />
          </Dialogo>
        )}
      </Schermata>
    );
  }

  return (
    <Schermata key="elenco" azioni={dati && (
      <Bottone testo="Aggiungi giocatore" icona="user-plus" onPress={() => apri({
        id: nuovoId(), nome: '', creatoIl: new Date().toISOString(),
        colore: coloriGiocatori.find((c) => !dati.some((g) => g.colore === c)) ?? coloriGiocatori[dati.length % coloriGiocatori.length],
      })} />
    )}>
      {stato}
      {dati && <>
        {!dati.length && <Testo>Crea il primo profilo per iniziare una partita.</Testo>}
        {!!dati.length && <Gruppo titolo={`Profili su questo telefono · ${dati.length}`}>
          {dati.map((g) => (
            <CardAzione key={g.id} titolo={g.nome} descrizione={g.soprannome} accessibilityLabel={`Modifica ${g.nome}`} onPress={() => apri(g)}
              figura={<View style={[s.bollo, { backgroundColor: g.colore ?? colori.superficieAlta }]}>
                <Feather name="user" size={22} color={g.colore ? testoSu(g.colore) : colori.testo} />
              </View>}
              coda={<Feather name="edit-2" color={colori.testoTenue} size={20} />} />
          ))}
        </Gruppo>}
        {!!dati.length && <Link href="/suoni" asChild><Bottone testo="Voci e canzoni di ingresso" icona="music" variante="neutro" /></Link>}
      </>}
    </Schermata>
  );
}

const s = StyleSheet.create({
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  bollo: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
