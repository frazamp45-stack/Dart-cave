import Feather from '@expo/vector-icons/Feather';
import { nuovoId, type Giocatore } from '@dartcave/core';
import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { elencoGiocatori, eliminaGiocatore, salvaGiocatore } from '@/storage';
import { Bottone } from '@/ui/Bottone';
import { Card } from '@/ui/Card';
import { Schermata } from '@/ui/Schermata';
import { Testo } from '@/ui/Testo';
import { colori, coloriGiocatori, raggio, spazi, testoSu } from '@/ui/tema';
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
      <Schermata key="modifica">
        <Testo variante="sottotitolo">{esiste ? 'Modifica profilo' : 'Nuovo giocatore'}</Testo>
        {conferma ? (
          <Card>
            <Testo>Eliminare il profilo di {bozza.nome}? Le partite restano nello storico.</Testo>
            <Bottone testo="Conferma eliminazione" icona="trash-2" disabled={occupato} onPress={() => registra(bozza)} />
            <Bottone testo="Annulla" variante="neutro" disabled={occupato} onPress={() => chiedi(false)} />
          </Card>
        ) : (
          <>
            <Card>
              <Testo variante="etichetta">Nome</Testo>
              <TextInput accessibilityLabel="Nome" placeholder="Nome del giocatore" placeholderTextColor={colori.testoTenue}
                style={s.campo} value={bozza.nome} editable={!occupato}
                onChangeText={(nome) => modifica({ ...bozza, nome })} />
              <Testo variante="etichetta">Soprannome</Testo>
              <TextInput accessibilityLabel="Soprannome" placeholder="Facoltativo" placeholderTextColor={colori.testoTenue}
                style={s.campo} value={bozza.soprannome ?? ''} editable={!occupato}
                onChangeText={(soprannome) => modifica({ ...bozza, soprannome })} />
              <Testo variante="etichetta">Colore in partita</Testo>
              <View style={s.palette}>
                {coloriGiocatori.map((colore, i) => (
                  <Pressable key={colore} accessibilityRole="radio" disabled={occupato}
                    accessibilityLabel={['Arancio', 'Ambra', 'Turchese', 'Viola', 'Verde', 'Rosa'][i]}
                    accessibilityState={{ checked: bozza.colore === colore }}
                    style={[s.bollo, { backgroundColor: colore }]} onPress={() => modifica({ ...bozza, colore })}>
                    {bozza.colore === colore && <Feather name="check" size={24} color={testoSu(colore)} />}
                  </Pressable>
                ))}
              </View>
              {bozza.canzoneIngresso && <Testo variante="nota">Ingresso · {bozza.canzoneIngresso.nome}</Testo>}
            </Card>
            <Bottone testo="Salva giocatore" icona="check" disabled={occupato || !bozza.nome.trim()} onPress={() => registra(bozza)} />
            <Bottone testo="Annulla" variante="neutro" disabled={occupato} onPress={() => apri()} />
            {esiste && <Bottone testo="Elimina profilo" variante="neutro" icona="trash-2" disabled={occupato} onPress={() => chiedi(true)} />}
          </>
        )}
        {!!errore && <Testo accessibilityRole="alert">{errore}</Testo>}
      </Schermata>
    );
  }

  return (
    <Schermata key="elenco">
      {stato}
      {dati && <>
        <Bottone testo="Aggiungi giocatore" icona="user-plus" onPress={() => apri({
          id: nuovoId(), nome: '', creatoIl: new Date().toISOString(),
          colore: coloriGiocatori.find((c) => !dati.some((g) => g.colore === c)) ?? coloriGiocatori[dati.length % coloriGiocatori.length],
        })} />
        <Testo variante="etichetta" colore="testoTenue">Profili locali · {dati.length}</Testo>
        {!dati.length && <Testo>Crea il primo profilo per iniziare una partita.</Testo>}
        {dati.map((g) => (
          <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={`Modifica ${g.nome}`} onPress={() => apri(g)}>
            <Card style={s.riga}>
              <View style={[s.bollo, { backgroundColor: g.colore ?? colori.superficieAlta }]}>
                <Feather name="user" size={22} color={g.colore ? testoSu(g.colore) : colori.testo} />
              </View>
              <View style={s.nome}>
                <Testo variante="sottotitolo">{g.nome}</Testo>
                {!!g.soprannome && <Testo colore="testoTenue">{g.soprannome}</Testo>}
              </View>
              <Feather name="edit-2" color={colori.testoTenue} size={18} />
            </Card>
          </Pressable>
        ))}
        {!!dati.length && <Link href="/suoni" asChild><Bottone testo="Voci e canzoni di ingresso" icona="music" variante="neutro" /></Link>}
      </>}
    </Schermata>
  );
}

const s = StyleSheet.create({
  campo: { minHeight: 50, color: colori.testo, backgroundColor: colori.superficieAlta, borderRadius: raggio.icona, padding: spazi.sm, fontSize: 17, marginBottom: spazi.s },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: spazi.s },
  bollo: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  riga: { flexDirection: 'row', alignItems: 'center', gap: spazi.m },
  nome: { flex: 1 },
});
