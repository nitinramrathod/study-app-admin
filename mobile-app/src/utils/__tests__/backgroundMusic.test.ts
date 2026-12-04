import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayer = {
  loop: false,
  playing: false,
  volume: 1,
  play: vi.fn(() => {
    mockPlayer.playing = true;
  }),
  pause: vi.fn(() => {
    mockPlayer.playing = false;
  }),
};

const mockSetAudioModeAsync = vi.fn().mockResolvedValue(undefined);
const mockCreateAudioPlayer = vi.fn(() => mockPlayer);
const mockIsSpeakingAsync = vi.fn().mockResolvedValue(false);
const mockSpeechStop = vi.fn();

vi.mock('expo-audio', () => ({
  createAudioPlayer: mockCreateAudioPlayer,
  setAudioModeAsync: mockSetAudioModeAsync,
}));

vi.mock('expo-speech', () => ({
  isSpeakingAsync: mockIsSpeakingAsync,
  stop: mockSpeechStop,
}));

describe('backgroundMusic controller', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPlayer.loop = false;
    mockPlayer.playing = false;
    mockPlayer.volume = 1;
    mockPlayer.play.mockClear();
    mockPlayer.pause.mockClear();
    mockSetAudioModeAsync.mockClear();
    mockCreateAudioPlayer.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  it('starts looping softly with mixWithOthers and ducks cleanly during speech', async () => {
    const bgm = await import('../backgroundMusic');
    bgm.setBackgroundMusicSourceForTesting(1);

    bgm.setBackgroundMusicAppActive(true);
    bgm.setBackgroundMusicEnabledState(true);
    await vi.runAllTimersAsync();

    expect(mockSetAudioModeAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        interruptionMode: 'mixWithOthers',
        playsInSilentMode: true,
      })
    );
    expect(mockCreateAudioPlayer).toHaveBeenCalledTimes(1);
    expect(mockPlayer.loop).toBe(true);
    expect(mockPlayer.playing).toBe(true);
    expect(mockPlayer.volume).toBe(bgm.NORMAL_BGM_VOLUME);

    // Speech starts -> background music ducks low
    const token1 = bgm.beginSpeechDuck();
    expect(mockPlayer.volume).toBe(bgm.SPEECH_DUCK_VOLUME);

    // Overlapping second speech -> prior stop callback cannot restore early
    const token2 = bgm.beginSpeechDuck();
    bgm.endSpeechDuck(token1);
    expect(mockPlayer.volume).toBe(bgm.SPEECH_DUCK_VOLUME);

    // Active speech ends -> volume restores smoothly
    bgm.endSpeechDuck(token2);
    expect(mockPlayer.volume).toBe(bgm.NORMAL_BGM_VOLUME);

    // Turning off or backgrounding pauses music cleanly
    bgm.setBackgroundMusicAppActive(false);
    await vi.runAllTimersAsync();
    expect(mockPlayer.pause).toHaveBeenCalled();
    expect(mockPlayer.playing).toBe(false);
  });

  it('ducks briefly for reward/error SFX and restores automatically', async () => {
    const bgm = await import('../backgroundMusic');
    bgm.setBackgroundMusicSourceForTesting(1);

    bgm.setBackgroundMusicAppActive(true);
    bgm.setBackgroundMusicEnabledState(true);
    await Promise.resolve();
    await Promise.resolve();

    bgm.pulseSfxDuck(500);
    expect(mockPlayer.volume).toBe(bgm.SFX_DUCK_VOLUME);

    vi.advanceTimersByTime(500);
    expect(mockPlayer.volume).toBe(bgm.NORMAL_BGM_VOLUME);
  });
});
