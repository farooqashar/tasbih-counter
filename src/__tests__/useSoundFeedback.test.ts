import { act, renderHook } from '@testing-library/react-native';
import { useAudioPlayer } from 'expo-audio';
import { useSoundFeedback } from '../hooks/useSoundFeedback';

it('starts playback immediately and handles rejected seek and playback promises', async () => {
  const mockPlayer = jest.mocked(useAudioPlayer);
  const tapPlayer = Object.assign(mockPlayer(), {
    seekTo: jest.fn().mockRejectedValue(new Error('Tap seek failed')),
    play: jest.fn().mockRejectedValue(new Error('Tap playback failed')),
  });
  const milestonePlayer = Object.assign(mockPlayer(), {
    seekTo: jest.fn().mockRejectedValue(new Error('Milestone seek failed')),
    play: jest.fn().mockRejectedValue(new Error('Milestone playback failed')),
  });
  mockPlayer.mockReturnValueOnce(tapPlayer).mockReturnValueOnce(milestonePlayer);
  const { result } = await renderHook(useSoundFeedback);

  await act(() => {
    result.current.playTap();
    result.current.playTap();
    result.current.playMilestone();
    expect(tapPlayer.play).toHaveBeenCalledTimes(2);
    expect(milestonePlayer.play).toHaveBeenCalledTimes(1);
  });
  expect(tapPlayer.seekTo.mock.calls).toEqual([[0], [0]]);
  expect(milestonePlayer.seekTo.mock.calls).toEqual([[0]]);
});
