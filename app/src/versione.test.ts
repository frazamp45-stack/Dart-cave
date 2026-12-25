import { expect, it } from 'vitest';
import { confrontaVersioni, statoVersione, VERSIONE } from './versione';

it('confronta i numeri, non il testo', () => {
  expect(VERSIONE).toMatch(/^\d+\.\d+\.\d+$/);
  expect(confrontaVersioni('1.10.0', '1.9.3')).toBeGreaterThan(0);
  expect(confrontaVersioni('1.1.0', '1.1.0')).toBe(0);
});

it('dice chi deve aggiornare', () => {
  expect(statoVersione('1.0.0', '1.1.0')).toEqual({ testo: 'v1.0.0 · deve aggiornare', allarme: true });
  expect(statoVersione('1.2.0', '1.1.0').testo).toContain('aggiorna');
  expect(statoVersione('1.1.0', '1.1.0').allarme).toBe(false);
  expect(statoVersione(undefined).allarme).toBe(false);
});
