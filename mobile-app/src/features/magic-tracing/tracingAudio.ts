import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import type { LanguageCode } from '../../../shared/contracts';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';

let bgPlayer: AudioPlayer | null = null;
let bgTimer: ReturnType<typeof setInterval> | null = null;

export function playTraceTap(soundEnabled: boolean): void {
  playClickSound(soundEnabled);
}

export function playTraceDrawTick(soundEnabled: boolean): void {
  playClickSound(soundEnabled);
}

export function playTraceCelebration(soundEnabled: boolean): void {
  playCorrectSound(soundEnabled);
}

export function playTraceGentleRetry(soundEnabled: boolean): void {
  playWrongSound(soundEnabled);
}

export function speakTracingVoice(text: string, lang: LanguageCode = 'en', enabled = true): void {
  if (!enabled) return;
  speakText(text, lang);
}

export function stopTracingVoice(): void {
  stopSpeech();
}

/**
 * Gentle background chime loop using bundled audio asset (no network required).
 * Controlled by mute/unmute toggle.
 */
export function startBackgroundMusic(muted: boolean, soundEnabled: boolean): void {
  stopBackgroundMusic();
  if (muted || !soundEnabled) return;
  try {
    if (!bgPlayer) {
      bgPlayer = createAudioPlayer(require('../../../assets/sounds/click.wav'));
      bgPlayer.volume = 0.08;
    }
    bgTimer = setInterval(() => {
      try {
        if (bgPlayer) {
          void bgPlayer.seekTo(0);
          bgPlayer.play();
        }
      } catch {
        // Ignore
      }
    }, 3200);
  } catch {
    // Ignore audio errors
  }
}

export function stopBackgroundMusic(): void {
  if (bgTimer) {
    clearInterval(bgTimer);
    bgTimer = null;
  }
}
