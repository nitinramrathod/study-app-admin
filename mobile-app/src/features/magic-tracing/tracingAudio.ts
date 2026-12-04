import type { LanguageCode } from '../../../shared/contracts';
import { setBackgroundMusicScreenMuted } from '../../utils/backgroundMusic';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';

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
 * Syncs Magic Tracing screen's local music mute toggle with the app's background music track.
 */
export function startBackgroundMusic(muted: boolean, _soundEnabled: boolean): void {
  setBackgroundMusicScreenMuted(muted);
}

export function stopBackgroundMusic(): void {
  setBackgroundMusicScreenMuted(false);
}
