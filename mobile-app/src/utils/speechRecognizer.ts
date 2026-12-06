import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { ExpoSpeechRecognitionModuleType } from 'expo-speech-recognition/build/ExpoSpeechRecognitionModule.types';

interface WebSpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type WebSpeechRecognitionCtor = new () => WebSpeechRecognitionInstance;

function getWebSpeechCtor(): WebSpeechRecognitionCtor | null {
  const g = globalThis as unknown as {
    SpeechRecognition?: WebSpeechRecognitionCtor;
    webkitSpeechRecognition?: WebSpeechRecognitionCtor;
  };
  return g.SpeechRecognition || g.webkitSpeechRecognition || null;
}

function getNativeSpeechModule(): ExpoSpeechRecognitionModuleType | null {
  if (Platform.OS === 'web') return null;
  try {
    const optionalNative = requireOptionalNativeModule('ExpoSpeechRecognition');
    if (!optionalNative) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pkg = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule?: ExpoSpeechRecognitionModuleType;
    };
    const mod = pkg?.ExpoSpeechRecognitionModule;
    if (
      mod &&
      typeof mod.start === 'function' &&
      typeof mod.isRecognitionAvailable === 'function'
    ) {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns true if live microphone speech recognition is supported in the current runtime.
 */
export function isLiveVoiceRecognitionSupported(): boolean {
  const nativeMod = getNativeSpeechModule();
  if (nativeMod) {
    try {
      return nativeMod.isRecognitionAvailable();
    } catch {
      return false;
    }
  }
  return Boolean(getWebSpeechCtor());
}

export interface VoiceListenSession {
  stop: () => void;
}

function mapSpeechErrorMessage(code?: string, fallbackMessage?: string): string {
  switch (code) {
    case 'not-allowed':
      return 'Microphone permission was denied. Please allow Microphone access in App Settings.';
    case 'no-speech':
    case 'speech-timeout':
      return 'No speech heard. Tap the mic and speak your spelling and meaning clearly.';
    case 'language-not-supported':
      return 'Speech language is not supported on this device.';
    case 'service-not-allowed':
      return 'Speech recognition service is unavailable on this device. Please ensure Google Speech Services is enabled.';
    case 'network':
      return 'Network error while recognizing speech. Please check your connection or offline speech pack.';
    case 'audio-capture':
      return 'Could not access the microphone. Make sure no other app is using it.';
    case 'aborted':
      return '';
    default:
      return fallbackMessage || 'Could not hear clearly. Please try again.';
  }
}

function startNativeVoiceListening(
  nativeMod: ExpoSpeechRecognitionModuleType,
  callbacks: {
    lang?: string;
    onTranscript: (text: string) => void;
    onError: (message: string) => void;
    onEnd: () => void;
  }
): VoiceListenSession {
  let cancelled = false;
  let ended = false;
  let started = false;
  const subscriptions: Array<{ remove: () => void }> = [];

  const cleanup = () => {
    while (subscriptions.length > 0) {
      const sub = subscriptions.pop();
      try {
        sub?.remove();
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  const finishOnce = () => {
    if (ended) return;
    ended = true;
    cleanup();
    callbacks.onEnd();
  };

  void (async () => {
    try {
      const permission = await nativeMod.requestPermissionsAsync();
      if (cancelled) {
        finishOnce();
        return;
      }
      if (!permission.granted) {
        callbacks.onError(
          'Microphone permission is required. Please allow microphone access in Settings.'
        );
        finishOnce();
        return;
      }

      if (!nativeMod.isRecognitionAvailable()) {
        callbacks.onError(
          'Speech recognition service is not available on this device. Please enable Google Speech Services.'
        );
        finishOnce();
        return;
      }

      subscriptions.push(
        nativeMod.addListener('result', (event) => {
          if (cancelled) return;
          const transcript = event.results?.[0]?.transcript?.trim();
          if (transcript) {
            callbacks.onTranscript(transcript);
          }
        })
      );

      subscriptions.push(
        nativeMod.addListener('error', (event) => {
          if (cancelled) {
            finishOnce();
            return;
          }
          const msg = mapSpeechErrorMessage(event.error, event.message);
          if (msg) {
            callbacks.onError(msg);
          }
          finishOnce();
        })
      );

      subscriptions.push(
        nativeMod.addListener('end', () => {
          finishOnce();
        })
      );

      started = true;
      nativeMod.start({
        lang: callbacks.lang || 'en-IN',
        interimResults: true,
        continuous: false,
        maxAlternatives: 3,
      });
    } catch {
      if (!cancelled) {
        callbacks.onError('Could not start microphone listening.');
      }
      finishOnce();
    }
  })();

  return {
    stop: () => {
      cancelled = true;
      if (started) {
        try {
          nativeMod.stop();
        } catch {
          finishOnce();
        }
      } else {
        finishOnce();
      }
    },
  };
}

/**
 * Starts live microphone speech-to-text listening on Android, iOS, or Web.
 */
export function startVoiceListening(callbacks: {
  lang?: string;
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): VoiceListenSession | null {
  const nativeMod = getNativeSpeechModule();
  if (nativeMod) {
    return startNativeVoiceListening(nativeMod, callbacks);
  }

  const Ctor = getWebSpeechCtor();
  if (!Ctor) {
    callbacks.onError(
      Platform.OS === 'web'
        ? 'Live microphone speech recognition is unavailable in this browser.'
        : 'Live microphone speech recognition requires a newly built APK/dev build (not available in Expo Go).'
    );
    callbacks.onEnd();
    return null;
  }

  try {
    const recognition = new Ctor();
    recognition.lang = callbacks.lang || 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result && result[0]?.transcript) {
          parts.push(result[0].transcript);
        }
      }
      const joined = parts.join(' ').trim();
      if (joined) callbacks.onTranscript(joined);
    };

    recognition.onerror = (event) => {
      callbacks.onError(event.error || 'Could not hear clearly. Please try again.');
    };

    recognition.onend = () => {
      callbacks.onEnd();
    };

    recognition.start();
    return {
      stop: () => {
        try {
          recognition.stop();
        } catch {
          // Ignore
        }
      },
    };
  } catch {
    callbacks.onError('Could not start microphone listening.');
    callbacks.onEnd();
    return null;
  }
}
