import { useCallback } from 'react';
import { useAudioPlayer } from 'expo-audio';

const tapSoundAsset = require('../../assets/sounds/tap.wav');
const milestoneSoundAsset = require('../../assets/sounds/milestone.wav');

export function useSoundFeedback() {
  const tapPlayer = useAudioPlayer(tapSoundAsset);
  const milestonePlayer = useAudioPlayer(milestoneSoundAsset);

  const playTap = useCallback(() => {
    try {
      void Promise.resolve(tapPlayer.seekTo(0)).catch(() => {});
      void Promise.resolve(tapPlayer.play()).catch(() => {});
    } catch {
      // Ignore audio playback errors
    }
  }, [tapPlayer]);

  const playMilestone = useCallback(() => {
    try {
      void Promise.resolve(milestonePlayer.seekTo(0)).catch(() => {});
      void Promise.resolve(milestonePlayer.play()).catch(() => {});
    } catch {
      // Ignore audio playback errors
    }
  }, [milestonePlayer]);

  return { playTap, playMilestone };
}
