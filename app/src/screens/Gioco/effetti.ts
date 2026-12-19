import { useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import type { LivelloFesta } from './Festa';

/** Suoni (jingle originali, in assets/suoni) e vibrazione per le feste. */
export function useEffetti() {
  const scintilla = useAudioPlayer(require('../../../assets/suoni/scintilla.wav'));
  const chiusura = useAudioPlayer(require('../../../assets/suoni/chiusura.wav'));
  const fanfara = useAudioPlayer(require('../../../assets/suoni/fanfara180.wav'));

  return (livello: LivelloFesta | null) => {
    if (!livello) return;
    const suono = {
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
    const vibra =
      livello === '180' || livello === 'bigfish'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(livello === '90' || livello === '120' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy);
    void vibra.catch(() => {});
  };
}
