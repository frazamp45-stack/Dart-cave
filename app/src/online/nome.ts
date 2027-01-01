import type { Giocatore } from '@dartcave/core';
import { scriviTrofei, trofeiDi } from '@dartcave/stats';
import { adotta, allineamento, collega, idDi, nomeOnline } from '@/profilo';
import { aggiornaGiocatori, elencoAllenamenti, elencoGiocatori, elencoPartite, salvaGiocatore, scegliMio, unisciGiocatori } from '@/storage';
import { chiaveNome } from '@/suoni/abbina';
import { client, operazione, type Amico, type Profilo } from './client';
import { sfideRecenti } from './gruppo';
import { presentaMio, ultimiVisti } from './presenza';
import { allineaGruppo, aspettoDi, collegaAmico, confrontaMio, doppioni, firma, leggiVisto, nuovoAmico, prendiMio, sommaTrofei, type Persona } from './profili';

const invia = (g: Giocatore) => operazione('dc_profilo', { nickname: nomeOnline(g) });

/** Crea il profilo online, o gli dà il nome del Profilo, e collega i due. */
export async function usaNomeDelProfilo(g: Giocatore, utente: string): Promise<void> {
  await invia(g);
  const { mio, ...resto } = collega(g, utente);
  // L'aspetto vuoto dice che vince questo telefono: al prossimo giro va sul server.
  await salvaGiocatore({ ...resto, mio: { ...mio, online: { ...mio!.online!, aspetto: '' } } });
}

/** Il contrario: il Profilo prende il nome che gli amici conoscono già. */
export const tieniNomeOnline = (g: Giocatore, nome: string, utente: string) => salvaGiocatore(adotta(g, nome, utente));

/** Il mio profilo sul server, letto adesso. */
async function mioSulServer(): Promise<Profilo | null> {
  const { data, error } = await client!.from('dc_profili').select('*').maybeSingle<Profilo>();
  if (error) throw new Error('Connessione non disponibile');
  return data;
}

/**
 * Telefono nuovo, account che c'è già: il Profilo si riempie da solo. Se qui
 * c'è un giocatore con lo stesso nome diventa lui, con le sue partite.
 */
export async function riprendiProfilo(utente: string): Promise<void> {
  const profilo = await mioSulServer();
  if (!profilo) throw new Error('Profilo online assente');
  const aspetto = profilo.dati ? leggiVisto(profilo.dati) : undefined;
  const tutti = await elencoGiocatori();
  const nomi = [aspetto?.nome, profilo.nome].flatMap((n) => (n ? [chiaveNome(n)] : []));
  const qui = tutti.find((g) => g.amico?.utente === utente || g.id === utente)
    ?? tutti.find((g) => !g.amico && [g.nome, g.soprannome].some((n) => n && nomi.includes(chiaveNome(n))));
  const io = qui ?? nuovoAmico({ id: utente, nome: profilo.nome }, tutti);
  // Senza aspetto sul server c'è solo il nome: il resto lo tiene chi c'era già.
  await scegliMio(aspetto ? prendiMio(io, utente, profilo.nome, aspetto) : adotta({ ...io, amico: undefined }, profilo.nome, utente));
}

/** Segna nel mio giocatore i trofei vinti qui, online e sugli altri miei telefoni. */
async function raccogliTrofei(utente: string, sulServer?: string): Promise<void> {
  const [partite, allenamenti, online] = await Promise.all([elencoPartite(), elencoAllenamenti(), sfideRecenti(utente).then((s) => s.partite, () => [])]);
  let nuovo: Giocatore | undefined;
  await aggiornaGiocatori((tutti) => {
    const io = tutti.find((g) => g.mio?.online?.utente === utente);
    if (!io) return [];
    const trofei = scriviTrofei(trofeiDi([...partite, ...online], idDi(io), sommaTrofei(io.trofei, sulServer), allenamenti).daSalvare) || undefined;
    if (trofei === io.trofei) return [];
    nuovo = { ...io, trofei };
    return [nuovo];
  });
  // Il server può non saperli ancora tenere: agli amici collegati arrivano lo stesso.
  if (nuovo) presentaMio(nuovo);
}

/** Il mio Profilo e quello dell'account diventano uguali. */
async function allineaMio(utente: string): Promise<boolean> {
  const profilo = await mioSulServer();
  if (!profilo) return false;
  await raccogliTrofei(utente, leggiVisto(profilo.dati).trofei);
  const io = (await elencoGiocatori()).find((g) => g.mio);
  // Non ancora collegati: prima si sceglie il nome, in Online.
  if (!io || io.mio?.online?.utente !== utente) return false;
  const vista = firma(aspettoDi(io));
  /** Scrive solo se nel frattempo il Profilo non è cambiato: altrimenti si rifà al prossimo giro. */
  const salva = async (nuovo: Giocatore) => !!(await aggiornaGiocatori((tutti) =>
    tutti.some((g) => g.id === io.id && g.mio && firma(aspettoDi(g)) === vista && g.trofei === io.trofei) ? [nuovo] : []));

  // Server prima della 1.6.2: c'è solo il nome.
  if (!('dati' in profilo)) {
    if (allineamento(io, utente, profilo.nome) !== 'manda') return false;
    await invia(io);
    return salva({ ...io, mio: { ...io.mio, online: { ...io.mio.online, nome: nomeOnline(io) } } });
  }
  const sulServer = profilo.dati ? leggiVisto(profilo.dati) : undefined;
  const passo = confrontaMio(io, sulServer);
  // Si mandano i trofei e basta, anche quando ne è sparito uno. Il resto non si tocca.
  if (passo !== 'manda' && io.trofei !== sulServer?.trofei) {
    await operazione('dc_aspetto', { nickname: profilo.nome, aspetto: { ...(profilo.dati as object), trofei: io.trofei } })
      .catch(() => {}); // Si riprova al prossimo giro: nomi e maglie si allineano comunque.
  }
  if (passo === 'niente') return false;
  if (passo === 'prendi') return salva(prendiMio(io, utente, profilo.nome, sulServer && { ...sulServer, trofei: io.trofei }));
  // Gli sponsor sorteggiati per primi restano, anche se questa versione non li conosce.
  const sponsor = (profilo.dati as { sponsor?: unknown } | null)?.sponsor ?? io.sponsor;
  await operazione('dc_aspetto', { nickname: nomeOnline(io), aspetto: { ...aspettoDi(io), sponsor } });
  return salva({ ...io, sponsor: sulServer?.sponsor ?? io.sponsor, mio: { ...io.mio, online: { utente, nome: nomeOnline(io), aspetto: vista } } });
}

/** Tutto il gruppo, oppure solo gli amici diretti se il server è prima della 1.6.2. */
async function leggiPersone(utente: string): Promise<{ persone: Persona[]; completo: boolean }> {
  const { data, error } = await client!.rpc('dc_persone');
  if (!error) return { completo: true, persone: (data as Profilo[]).map(({ id, nome, dati }) => ({ id, nome, aspetto: dati ? leggiVisto(dati) : undefined })) };
  if (error.code !== 'PGRST202') throw new Error('Connessione non disponibile');
  const [contatti, visti] = await Promise.all([client!.rpc('dc_contatti'), ultimiVisti()]);
  if (contatti.error) throw new Error('Connessione non disponibile');
  const persone = (contatti.data as Amico[]).filter((a) => a.accettata).map((a): Persona => {
    const id = a.da === utente ? a.a : a.da;
    return { id, nome: a.nome, aspetto: visti[id]?.nome ? visti[id] : undefined };
  });
  return { completo: false, persone };
}

export type Dubbio = ReturnType<typeof allineaGruppo>['dubbi'][number];
export interface Esito { cambiato: boolean; dubbi: Dubbio[] }

const PAUSA_MS = 20_000;
let ultimo: { utente: string; quando: number; esito: Promise<Esito> } | undefined;

/**
 * Allinea il mio Profilo e i giocatori del gruppo. Senza account non fa niente,
 * senza rete lascia tutto com'è: si gioca con quello che c'è già sul telefono.
 */
export async function sincronizza(subito = false): Promise<Esito> {
  const utente = (await client?.auth.getSession())?.data.session?.user.id;
  if (!utente) return { cambiato: false, dubbi: [] };
  const recente = ultimo?.utente === utente ? ultimo : undefined;
  if (recente && !subito && Date.now() - recente.quando < PAUSA_MS) return recente.esito;
  // Uno alla volta: due giri insieme creerebbero due volte lo stesso amico.
  const esito = (ultimo?.esito ?? Promise.resolve()).then(() => giro(utente), () => giro(utente));
  const questo = { utente, quando: Date.now(), esito };
  ultimo = questo;
  esito.catch(() => { if (ultimo === questo) ultimo = undefined; });
  return esito;
}

async function giro(utente: string): Promise<Esito> {
  const mio = await allineaMio(utente);
  const { persone, completo } = await leggiPersone(utente);
  let dubbi: Dubbio[] = [];
  const quanti = await aggiornaGiocatori((tutti) => {
    const fatto = allineaGruppo(tutti, persone, completo);
    dubbi = fatto.dubbi;
    return fatto.salva;
  });
  // Se si sono sfidati tra loro restano due: meglio un doppione che una partita rovinata.
  const doppi = doppioni(await elencoGiocatori());
  for (const { via, resta } of doppi) await unisciGiocatori(via, resta).catch(() => {});
  return { cambiato: mio || quanti > 0 || doppi.length > 0, dubbi };
}

/** Risposta a «È la stessa persona?»: il giocatore si collega, oppure l'amico entra come nuovo. */
export async function rispondi({ persona, giocatore }: Dubbio, stessa: boolean): Promise<void> {
  await aggiornaGiocatori((tutti) => {
    if (tutti.some((g) => g.amico?.utente === persona.id)) return [];
    const qui = stessa && tutti.find((g) => g.id === giocatore.id);
    return [qui ? collegaAmico(qui, persona) : nuovoAmico(persona, tutti)];
  });
  ultimo = undefined;
}
