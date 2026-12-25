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

/** Dove va un file, o null se il nome non è tra quelli previsti. */
export function abbinaFile(nomeFile: string): Abbinamento | null {
  // Via l'estensione e l'eventuale «(1)» che il telefono aggiunge ai doppioni.
  const nome = chiaveNome(nomeFile.replace(/\.[^.]+$/, '').replace(/\s*\(\d+\)\s*$/, ''));
  if (Object.hasOwn(EVENTI, nome)) return { tipo: 'evento', evento: EVENTI[nome] };
  const voce = /^(nome|inizia)-(.+)$/.exec(nome);
  return voce ? { tipo: 'voce', quale: voce[1] as 'nome' | 'inizia', chi: voce[2] } : null;
}
