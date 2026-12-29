import { useCallback } from 'react';
import { useAudioPlayer } from 'expo-audio';

const tapSoundAsset = require('../../assets/sounds/tap.wav');
const milestoneSoundAsset = require('../../assets/sounds/milestone.wav');

export function useSoundFeedback() {
  const tapPlayer = useAudioPlayer(tapSoundAsset);
  const milestonePlayer = useAudioPlayer(milestoneSoundAsset);

  const playTap = useCallback(() => {
    try {
      tapPlayer.seekTo(0);
      tapPlayer.play();
    } catch {
      // Ignore audio playback errors
    }
  }, [tapPlayer]);

  const playMilestone = useCallback(() => {
    try {
      milestonePlayer.seekTo(0);
      milestonePlayer.play();
    } catch {
      // Ignore audio playback errors
    }
  }, [milestonePlayer]);

  return { playTap, playMilestone };
}
