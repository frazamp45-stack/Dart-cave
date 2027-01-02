/**
 * Formato dati condiviso di Dart Cave.
 *
 * È il "contratto" tra le parti dell'app (core, app, stats, online).
 * Per cambiarlo: Pull Request dedicata, vedi docs/COLLABORARE.md.
 * Spiegazione in italiano semplice: docs/FORMATO-DATI.md
 */

/** Versione del formato: si alza quando si cambia la forma dei dati salvati. */
export const VERSIONE_FORMATO = 1;

/** Date salvate come testo ISO 8601, es. "2026-12-19T11:30:00.000Z". */
export type DataISO = string;

// ---------------------------------------------------------------------------
// Giocatori
// ---------------------------------------------------------------------------

export interface Giocatore {
  id: string;
  nome: string;
  creatoIl: DataISO;
  /** Colore per riconoscerlo nelle schermate, es. "#E53935". */
  colore?: string;
  /** Il disegno della sua maglia, nel secondo colore sopra il primo. Se manca, tinta unita. */
  maglia?: { disegno: string; secondo: string };
  /** Gli sponsor inventati, sorteggiati una volta sola. Sono le chiavi di `app/src/sponsor.ts`. */
  sponsor?: { marchio: string; principale: string; altri: string[] };
  /** I trofei già vinti, in un testo corto (`scriviTrofei` in stats): restano anche se le partite non sono più qui. */
  trofei?: string;
  /** Soprannome mostrato nel prematch, es. "The Queen of the Cave". */
  soprannome?: string;
  /**
   * Canzone di ingresso per il prematch: un file audio scelto dal telefono.
   * Resta solo su quel telefono (l'uri punta a un file locale).
   */
  canzoneIngresso?: AudioLocale;
  /** La voce del presentatore per questo giocatore (file locali). */
  voce?: {
    /** Il nome annunciato, es. «Francescooo!». */
    nome?: AudioLocale;
    /** «Inizia Francesco!». */
    inizia?: AudioLocale;
  };
  /**
   * Un amico con l'account online: nome, colori, maglia e sponsor li decide lui
   * e arrivano dal server. Chi non ce l'ha si modifica su questo telefono.
   */
  amico?: { utente: string; colSoprannome?: boolean };
  /** C'è solo nel giocatore di chi usa questo telefono: uno al massimo. */
  mio?: ProfiloPersonale;
}

/** Le scelte di chi usa il telefono, in più rispetto agli altri giocatori. */
export interface ProfiloPersonale {
  /** In partita e online compare il soprannome al posto del nome. */
  colSoprannome?: boolean;
  /** L'account online collegato e l'ultimo nome mandato al server. */
  online?: {
    utente: string;
    nome: string;
    /** Com'era il Profilo l'ultima volta che telefono e server erano uguali. */
    aspetto?: string;
  };
}

/** Un file audio scelto dall'utente e copiato nella memoria dell'app. */
export interface AudioLocale {
  uri: string;
  /** Nome del file, da mostrare. */
  nome: string;
}

// ---------------------------------------------------------------------------
// Freccette e turni
// ---------------------------------------------------------------------------

/** Settore colpito: 1–20, 25 = bull, 0 = fuori bersaglio. */
export type Settore = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 25;

/** 1 = singolo, 2 = doppio, 3 = triplo. Il bull (25) può essere solo 1 o 2. */
export type Moltiplicatore = 1 | 2 | 3;

export interface Freccetta {
  settore: Settore;
  moltiplicatore: Moltiplicatore;
}

/** Un turno: fino a 3 freccette dello stesso giocatore. */
export interface Turno {
  giocatoreId: string;
  /** Punti segnati nel turno (0 se bust). */
  punteggio: number;
  /** Punteggio rimasto prima del turno. */
  rimanentePrima: number;
  bust: boolean;
  /** Freccette contate per la media (1–3; meno di 3 solo se si chiude: un bust vale sempre 3). */
  freccetteLanciate: 1 | 2 | 3;
  /**
   * Le singole freccette, se inserite una per una.
   * Assente se il turno è stato inserito come totale.
   */
  freccette?: Freccetta[];
  /**
   * Freccette tirate a un doppio "chiudibile" in questo turno.
   * Serve per la % di chiusura anche quando si inserisce il totale.
   */
  freccetteAlDoppio?: number;
  /** true se questo turno ha chiuso il leg. */
  chiusura: boolean;
}

// ---------------------------------------------------------------------------
// Partita
// ---------------------------------------------------------------------------

export type PunteggioIniziale = 501 | 301 | 170;

export interface ImpostazioniPartita {
  punteggioIniziale: PunteggioIniziale;
  /** Leg da vincere per vincere un set ("primo a"). Al meglio di 5 = 3. */
  legPerSet: number;
  /** Set da vincere per vincere la partita. 1 = partita solo a leg. */
  setPerPartita: number;
  /** Come l'utente ha scelto il formato, solo per mostrarlo uguale. */
  formatoScelto: 'alMeglioDi' | 'primoA';
}

export interface Leg {
  iniziaGiocatoreId: string;
  turni: Turno[];
  vincitoreId?: string;
}

export interface SetGioco {
  legs: Leg[];
  vincitoreId?: string;
}

/** Il giocatore come era al momento della partita (il nome resta anche se poi cambia). */
export interface GiocatorePartita {
  id: string;
  nome: string;
  /** Solo se tira il telefono. Le partite con un bot hanno statistiche a parte. */
  bot?: DatiBot;
}

/** Il bot come era al momento della partita: se poi i livelli cambiano, questa resta uguale. */
export interface DatiBot {
  /** Che personaggio è, per il volto e il nome breve. */
  personaggio: string;
  /** Da 1 a 4: quanto è forte tra quelli con lo stesso personaggio. */
  grado: number;
  /** Quanto gli trema la mano, in centesimi del raggio del bersaglio: più è alto, più sbaglia. */
  tremore: number;
  /** Lo stesso, quando mira a un doppio. */
  tremoreDoppi: number;
  /** Quanto parte peggio e finisce meglio nel corso del leg (0,25 = 25%). */
  crescita?: number;
  /** Il doppio che cerca di lasciarsi (1–20). */
  doppioPreferito?: number;
  /** I tripli a cui mira per segnare, scelti a caso: uno ripetuto esce più spesso. Se manca, il 20. */
  tripli?: Settore[];
  /** I soli doppi su cui vuole chiudere, dal preferito. Pur di arrivarci allunga il giro. */
  doppiCari?: Settore[];
}

export type StatoPartita = 'in_corso' | 'finita' | 'abbandonata';

export interface Partita {
  id: string;
  versioneFormato: number;
  creataIl: DataISO;
  finitaIl?: DataISO;
  impostazioni: ImpostazioniPartita;
  /** In ordine di lancio. */
  giocatori: GiocatorePartita[];
  set: SetGioco[];
  stato: StatoPartita;
  vincitoreId?: string;
  origine: 'locale' | 'online';
}
