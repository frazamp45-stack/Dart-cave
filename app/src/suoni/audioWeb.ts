/**
 * Riproduzione nel browser (anteprima web). Un elemento <audio> nuovo per ogni
 * pezzo non va bene sui telefoni: molti browser lo bloccano se non parte
 * proprio da un tocco, e il prematch ne suona tanti in fila. Con Web Audio
 * basta un tocco qualsiasi per sbloccare tutto, e i pezzi già scaricati
 * partono subito.
 */
let contesto: AudioContext | undefined;
const pronti = new Map<string, Promise<AudioBuffer>>();

/** Se dopo tanto l'audio è ancora bloccato si va avanti senza. */
const ATTESA_SBLOCCO_MS = 1500;

function prendiContesto(): AudioContext {
  contesto ??= new AudioContext();
  return contesto;
}

if (typeof document !== 'undefined') {
  const sblocca = () => {
    if (prendiContesto().state !== 'running') void contesto!.resume().catch(() => {});
  };
  for (const evento of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(evento, sblocca, true);
}

function carica(uri: string): Promise<AudioBuffer> {
  let p = pronti.get(uri);
  if (!p) {
    p = fetch(uri)
      .then((r) => {
        if (!r.ok) throw new Error(`Audio non trovato (${r.status})`);
        return r.arrayBuffer();
      })
      .then((dati) => prendiContesto().decodeAudioData(dati));
    pronti.set(uri, p);
    // Se non riesce si potrà riprovare.
    p.catch(() => pronti.delete(uri));
  }
  return p;
}

/** Scarica in anticipo, così al momento giusto parte senza attesa. */
export function precaricaWeb(uri: string[]): void {
  uri.forEach((u) => void carica(u).catch(() => {}));
}

/**
 * Suona un pezzo e chiama `allaFine` quando finisce, o subito se non si può
 * suonare. Restituisce la funzione che lo ferma (senza chiamare `allaFine`).
 */
export function suonaWeb(uri: string, allaFine: () => void): () => void {
  let fermato = false;
  let sorgente: AudioBufferSourceNode | undefined;
  const fine = () => {
    if (!fermato) allaFine();
  };
  void (async () => {
    try {
      const c = prendiContesto();
      const pezzo = await carica(uri);
      if (c.state !== 'running') await Promise.race([c.resume(), new Promise((r) => setTimeout(r, ATTESA_SBLOCCO_MS))]);
      if (fermato) return;
      if (c.state !== 'running') return fine();
      sorgente = c.createBufferSource();
      sorgente.buffer = pezzo;
      sorgente.connect(c.destination);
      sorgente.onended = fine;
      sorgente.start();
    } catch {
      fine();
    }
  })();
  return () => {
    fermato = true;
    try {
      sorgente?.stop();
    } catch {
      // non era ancora partito
    }
  };
}
