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

export function isLiveVoiceRecognitionSupported(): boolean {
  return Boolean(getWebSpeechCtor());
}

export interface VoiceListenSession {
  stop: () => void;
}

export function startVoiceListening(callbacks: {
  lang?: string;
  onTranscript: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): VoiceListenSession | null {
  const Ctor = getWebSpeechCtor();
  if (!Ctor) {
    callbacks.onError('Live microphone speech recognition is unavailable on this runtime.');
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
