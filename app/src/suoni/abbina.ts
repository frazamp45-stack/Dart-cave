/**
 * Abbina gli audio al loro posto guardando solo il nome del
 * file, così si caricano tutti insieme: «benvenuto.m4a», «game-on.m4a»,
 * «nome-francesco.m4a», «inizia-francesco.m4a», «freccetta.mp3»...
 */
export type EventoAbbinato = 'presentazione' | 'primoSfidante' | 'avversario' | 'ancora' | 'precedenti' | 'gameOn' | 'tasto';

export type Abbinamento = { tipo: 'evento'; evento: EventoAbbinato } | { tipo: 'voce'; chi: string; quale: 'nome' | 'inizia' };

const EVENTI: Record<string, EventoAbbinato> = {
  benvenuto: 'presentazione',
  'primo-sfidante': 'primoSfidante',
  avversario: 'avversario',
  ancora: 'ancora',
  precedenti: 'precedenti',
  'game-on': 'gameOn',
  freccetta: 'tasto',
};

/** Nome senza accenti, maiuscole e spazi: «Nicolò B» e «nicolo-b» sono uguali. */
export function chiaveNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * La stessa persona scritta in un altro modo: online ci si può chiamare «Fra» o
 * «Bulletpruf» e sul telefono «Francesco». Vale il nome uguale, poi una parola
 * uguale, poi un'abbreviazione di almeno tre lettere, se indica una persona sola.
 */
export function cercaPerNome<T>(nome: string, elenco: T[], nomiDi: (x: T) => (string | undefined)[]): T | undefined {
  const cercato = chiaveNome(nome);
  if (!cercato) return undefined;
  const chiavi = elenco.map((x) => ({ x, chiavi: nomiDi(x).flatMap((n) => (n ? [chiaveNome(n)] : [])) }));
  const uguale = chiavi.find((e) => e.chiavi.includes(cercato));
  if (uguale) return uguale.x;
  const parole = (s: string) => s.split('-').filter((p) => p.length >= 3);
  const sole = (prova: (a: string, b: string) => boolean) => {
    const trovati = chiavi.filter((e) => e.chiavi.some((c) => parole(c).some((a) => parole(cercato).some((b) => prova(a, b)))));
    return trovati.length === 1 ? trovati[0].x : undefined;
  };
  return sole((a, b) => a === b) ?? sole((a, b) => a.startsWith(b) || b.startsWith(a));
}

/** Dove va un file, o null se il nome non è tra quelli previsti. */
export function abbinaFile(nomeFile: string): Abbinamento | null {
  // Via l'estensione e l'eventuale «(1)» che il telefono aggiunge ai doppioni.
  const nome = chiaveNome(nomeFile.replace(/\.[^.]+$/, '').replace(/\s*\(\d+\)\s*$/, ''));
  if (Object.hasOwn(EVENTI, nome)) return { tipo: 'evento', evento: EVENTI[nome] };
  const voce = /^(nome|inizia)-(.+)$/.exec(nome);
  return voce ? { tipo: 'voce', quale: voce[1] as 'nome' | 'inizia', chi: voce[2] } : null;
}
