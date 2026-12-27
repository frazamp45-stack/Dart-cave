import { useEffect, useRef } from 'react';
import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { caricaImpostazioniSuoni, preparaSuonoTasto, suona, type EventoSuono, type ImpostazioniSuoni, type SuonoTasto } from '@/suoni';
import type { LivelloFesta } from './Festa';

/** Quale suono personale (scelto dal telefono) va con ogni festa. */
const EVENTO: Record<LivelloFesta | 'vittoria', EventoSuono | null> = {
  vittoria: null,
  '90': null,
  '120': null,
  '140': 'alti',
  '160': 'alti',
  co70: 'checkout',
  co90: 'checkout',
  co100: 'checkout',
  co120: 'checkout',
  bigfish: 'bigfish',
  '180': '180',
};

/** Un suono personale dura al massimo quanto la sua festa, più un po'. */
const MASSIMO_MS = 10000;

/**
 * Suoni e vibrazione per le feste. Se nella schermata Suoni è stato scelto
 * un file dal telefono, suona quello; altrimenti i jingle di Dart Cave
 * (originali, in assets/suoni).
 */
export function useEffetti() {
  const scintilla = useAudioPlayer(require('../../../assets/suoni/scintilla.wav'));
  const chiusura = useAudioPlayer(require('../../../assets/suoni/chiusura.wav'));
  const fanfara = useAudioPlayer(require('../../../assets/suoni/fanfara180.wav'));
  const personali = useRef<ImpostazioniSuoni>({});

  useEffect(() => {
    void caricaImpostazioniSuoni().then((s) => (personali.current = s));
  }, []);

  return (livello: LivelloFesta | 'vittoria' | null) => {
    if (!livello) return;
    const evento = EVENTO[livello];
    const proprio = evento ? personali.current[evento] : undefined;
    if (proprio) {
      suona(proprio, { massimoMs: MASSIMO_MS });
    } else {
      const suono = {
        vittoria: fanfara,
        '90': null,
        '120': null,
        '140': scintilla,
        '160': scintilla,
        co70: chiusura,
        co90: chiusura,
        co100: chiusura,
        co120: chiusura,
        bigfish: fanfara,
        '180': fanfara,
      }[livello];
      if (suono) {
        void suono.seekTo(0).catch(() => {});
        suono.play();
      }
    }
    const vibra =
      livello === '180' || livello === 'bigfish' || livello === 'vittoria'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(livello === '90' || livello === '120' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy);
    void vibra.catch(() => {});
  };
}

/** Il suono della freccetta a ogni tiro inserito, se in Suoni è stato scelto un file. */
export function useSuonoTasto() {
  const suono = useRef<SuonoTasto | null>(null);
  useEffect(() => {
    let smontato = false;
    void caricaImpostazioniSuoni().then((s) => {
      if (!smontato && s.tasto) suono.current = preparaSuonoTasto(s.tasto);
    }).catch(() => {});
    return () => {
      smontato = true;
      suono.current?.libera();
      suono.current = null;
    };
  }, []);
  return () => suono.current?.suona();
}
