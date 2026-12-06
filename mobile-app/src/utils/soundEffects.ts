import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import type { LanguageCode } from '../../shared/contracts';
import {
  beginSpeechDuck,
  endSpeechDuck,
  ensureBackgroundMusicPlaying,
  ensureMixedAudioMode,
  pulseSfxDuck,
} from './backgroundMusic';

const SOUND_ASSETS = {
  click: require('../../assets/sounds/click.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
} as const;

const playerCache: Partial<Record<keyof typeof SOUND_ASSETS, AudioPlayer>> = {};

async function playAsset(type: keyof typeof SOUND_ASSETS, enabled: boolean): Promise<void> {
  if (!enabled) return;
  try {
    await ensureMixedAudioMode();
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
  ensureBackgroundMusicPlaying();
  void playAsset('click', enabled);
}

export function playCorrectSound(enabled: boolean): void {
  if (enabled) pulseSfxDuck(900);
  void playAsset('correct', enabled);
}

export function playWrongSound(enabled: boolean): void {
  if (enabled) pulseSfxDuck(800);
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
  const token = beginSpeechDuck();
  try {
    Speech.stop();
    const spokenExpr = formatMathForSpeech(expression, lang);
    Speech.speak(`${prompt} ${spokenExpr}`, {
      language: lang === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.92,
      pitch: 1.05,
      onDone: () => endSpeechDuck(token),
      onStopped: () => endSpeechDuck(token),
      onError: () => endSpeechDuck(token),
    });
  } catch {
    endSpeechDuck(token);
  }
}

let activeSpeechSequenceId = 0;

export function stopSpeech(): void {
  activeSpeechSequenceId += 1;
  try {
    Speech.stop();
  } catch {
    // Ignore
  } finally {
    endSpeechDuck();
  }
}

export function speakText(
  text: string,
  lang: LanguageCode,
  onDone?: () => void
): void {
  const token = beginSpeechDuck();
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    endSpeechDuck(token);
    onDone?.();
  };
  try {
    Speech.stop();
    Speech.speak(text, {
      language: lang === 'hi' ? 'hi-IN' : 'en-IN',
      rate: 0.9,
      pitch: 1.02,
      onDone: finish,
      onStopped: finish,
      onError: finish,
    });
  } catch {
    finish();
  }
}

/**
 * Speaks a vocabulary word in 3 steps:
 * 1) Spells the word letter-by-letter in English
 * 2) Pronounces the word in English
 * 3) Speaks the Hindi meaning
 */
export function speakVocabularySequence(word: string, hindiMeaning: string): void {
  const seqId = ++activeSpeechSequenceId;
  const letters = word
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .split('')
    .join(', ');

  const speakMeaningStep = () => {
    if (seqId !== activeSpeechSequenceId) return;
    const trimmedMeaning = hindiMeaning.trim();
    if (!trimmedMeaning) return;
    speakText(trimmedMeaning, 'hi');
  };

  const speakWordStep = () => {
    if (seqId !== activeSpeechSequenceId) return;
    speakText(word, 'en', speakMeaningStep);
  };

  if (letters.length > 0) {
    speakText(letters, 'en', speakWordStep);
  } else {
    speakWordStep();
  }
}
