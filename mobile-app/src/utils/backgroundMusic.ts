import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioSource,
} from 'expo-audio';
import * as Speech from 'expo-speech';

let bgMusicSource: AudioSource | null = null;

export function setBackgroundMusicSourceForTesting(source: AudioSource | null): void {
  bgMusicSource = source;
}

function getBgmSource(): AudioSource {
  if (bgMusicSource === null) {
    bgMusicSource = require('../../assets/sounds/the_path_of_curious_minds.mp3') as AudioSource;
  }
  return bgMusicSource;
}

export const NORMAL_BGM_VOLUME = 0.12;
export const SFX_DUCK_VOLUME = 0.04;
export const SPEECH_DUCK_VOLUME = 0.015;

let audioModePromise: Promise<void> | null = null;
let bgmPlayer: AudioPlayer | null = null;

let musicEnabled = false;
let screenMuted = false;
let appActive = true;

let speechGeneration = 0;
let speechDuckActive = false;
let speechWatchdogTimer: ReturnType<typeof setInterval> | null = null;
let speechDuckStartedAt = 0;

let sfxDuckActive = false;
let sfxDuckTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Configures audio to mix cleanly so background music, sound effects,
 * and TTS question reading never interrupt or pause each other.
 */
export function ensureMixedAudioMode(): Promise<void> {
  if (!audioModePromise) {
    audioModePromise = setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    }).catch(() => {
      audioModePromise = null;
    });
  }
  return audioModePromise;
}

function getTargetVolume(): number {
  if (speechDuckActive) return SPEECH_DUCK_VOLUME;
  if (sfxDuckActive) return SFX_DUCK_VOLUME;
  return NORMAL_BGM_VOLUME;
}

function applyVolume(): void {
  if (!bgmPlayer) return;
  try {
    bgmPlayer.volume = getTargetVolume();
  } catch {
    // Ignore audio errors on unsupported devices
  }
}

function clearSpeechWatchdog(): void {
  if (speechWatchdogTimer) {
    clearInterval(speechWatchdogTimer);
    speechWatchdogTimer = null;
  }
}

async function syncPlayback(): Promise<void> {
  const shouldPlay = musicEnabled && !screenMuted && appActive;
  if (!shouldPlay) {
    if (bgmPlayer) {
      try {
        if (bgmPlayer.playing) {
          bgmPlayer.pause();
        }
      } catch {
        // Ignore
      }
    }
    return;
  }

  await ensureMixedAudioMode();
  if (!musicEnabled || screenMuted || !appActive) return;

  try {
    if (!bgmPlayer) {
      bgmPlayer = createAudioPlayer(getBgmSource());
      bgmPlayer.loop = true;
    }
    bgmPlayer.volume = getTargetVolume();
    if (!bgmPlayer.playing) {
      bgmPlayer.play();
    }
  } catch {
    // Ignore audio errors on devices without audio output
  }
}

export function setBackgroundMusicEnabledState(enabled: boolean): void {
  musicEnabled = enabled;
  void syncPlayback();
}

export function setBackgroundMusicScreenMuted(muted: boolean): void {
  screenMuted = muted;
  void syncPlayback();
}

export function setBackgroundMusicAppActive(active: boolean): void {
  appActive = active;
  void syncPlayback();
}

export function ensureBackgroundMusicPlaying(): void {
  void syncPlayback();
}

/**
 * Lowers background music while TTS reads a question, word, or lesson aloud.
 * Returns a generation token so prior stop callbacks never un-duck new speech.
 */
export function beginSpeechDuck(): number {
  speechGeneration += 1;
  const token = speechGeneration;
  speechDuckActive = true;
  speechDuckStartedAt = Date.now();
  applyVolume();

  clearSpeechWatchdog();
  speechWatchdogTimer = setInterval(() => {
    if (!speechDuckActive || token !== speechGeneration) {
      clearSpeechWatchdog();
      return;
    }
    if (Date.now() - speechDuckStartedAt > 25000) {
      endSpeechDuck(token);
      return;
    }
    Speech.isSpeakingAsync()
      .then((speaking) => {
        if (!speaking && token === speechGeneration && Date.now() - speechDuckStartedAt > 450) {
          endSpeechDuck(token);
        }
      })
      .catch(() => {
        // Ignore unsupported isSpeakingAsync platforms
      });
  }, 600);

  return token;
}

export function endSpeechDuck(token?: number): void {
  if (typeof token === 'number' && token !== speechGeneration) {
    return;
  }
  speechDuckActive = false;
  clearSpeechWatchdog();
  applyVolume();
}

export function pulseSfxDuck(durationMs = 850): void {
  sfxDuckActive = true;
  applyVolume();
  if (sfxDuckTimer) {
    clearTimeout(sfxDuckTimer);
  }
  sfxDuckTimer = setTimeout(() => {
    sfxDuckTimer = null;
    sfxDuckActive = false;
    applyVolume();
  }, durationMs);
}
