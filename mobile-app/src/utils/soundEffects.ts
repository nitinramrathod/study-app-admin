import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import type { LanguageCode } from '../../shared/contracts';

const SOUND_ASSETS = {
  click: require('../../assets/sounds/click.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
} as const;

const playerCache: Partial<Record<keyof typeof SOUND_ASSETS, AudioPlayer>> = {};

async function playAsset(type: keyof typeof SOUND_ASSETS, enabled: boolean): Promise<void> {
  if (!enabled) return;
  try {
    let player = playerCache[type];
    if (!player) {
      player = createAudioPlayer(SOUND_ASSETS[type]);
      playerCache[type] = player;
    }
    await player.seekTo(0);
    player.play();
  } catch {
    // Ignore audio errors on devices without audio output
  }
}

export function playClickSound(enabled: boolean): void {
  void playAsset('click', enabled);
}

export function playCorrectSound(enabled: boolean): void {
  void playAsset('correct', enabled);
}

export function playWrongSound(enabled: boolean): void {
  void playAsset('wrong', enabled);
}

function formatMathForSpeech(expression: string, lang: LanguageCode): string {
  if (lang === 'hi') {
    return expression
      .replace(/\+/g, ' जोड़ ')
      .replace(/−|-/g, ' घटा ')
      .replace(/×|\*/g, ' गुणा ')
      .replace(/÷|\//g, ' भाग ')
      .replace(/=/g, ' बराबर ')
      .replace(/\?/g, ' कितना ');
  }
  return expression
    .replace(/\+/g, ' plus ')
    .replace(/−|-/g, ' minus ')
    .replace(/×|\*/g, ' times ')
    .replace(/÷|\//g, ' divided by ')
    .replace(/=/g, ' equals ')
    .replace(/\?/g, ' what number ');
}

export function speakQuestion(
  prompt: string,
  expression: string,
  lang: LanguageCode,
  enabled = true
): void {
  if (!enabled) return;
  try {
    Speech.stop();
    const spokenExpr = formatMathForSpeech(expression, lang);
    Speech.speak(`${prompt} ${spokenExpr}`, {
      language: lang === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.92,
      pitch: 1.05,
    });
  } catch {
    // Ignore speech errors if TTS engine is unavailable
  }
}

export function stopSpeech(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore
  }
}

export function speakText(
  text: string,
  lang: LanguageCode,
  onDone?: () => void
): void {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: lang === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.9,
      pitch: 1.02,
      onDone,
      onStopped: onDone,
      onError: onDone,
    });
  } catch {
    onDone?.();
  }
}
