import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react-native';
import type { VocabularyWordPayload } from '../../../shared/contracts';
import { getLocalDateKey } from '../../db/database';
import {
  evaluateSpokenRevisionAnswer,
  getRecapWordsByMode,
  type RevisionCheckResult,
} from '../../engine/revisionEngine';
import { useAppStore } from '../../store/useAppStore';
import { setBackgroundMusicScreenMuted } from '../../utils/backgroundMusic';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';
import {
  isLiveVoiceRecognitionSupported,
  startVoiceListening,
  type VoiceListenSession,
} from '../../utils/speechRecognizer';

type RevisionStage = 'SETUP' | 'QUIZ' | 'SUMMARY';
type RevisionMode = 'TODAY' | 'YESTERDAY' | 'CUSTOM';

interface RevisionAnswerRecord {
  word: VocabularyWordPayload;
  spokenText: string;
  result: RevisionCheckResult;
}

interface FeedbackModalState {
  type: 'CORRECT' | 'RETRY' | 'FAILED_NEXT';
  word: VocabularyWordPayload;
  spokenText: string;
  attempt: number;
}

const MAX_ATTEMPTS = 3;

export default function VocabularyRevisionScreen() {
  const router = useRouter();
  const {
    activeProfile,
    dailyVocabWords,
    learnedVocabEntries,
    soundEffectsEnabled,
    loadEnglishData,
  } = useAppStore();

  const [stage, setStage] = useState<RevisionStage>('SETUP');
  const [selectedCustomSlugs, setSelectedCustomSlugs] = useState<string[]>([]);
  const [sessionMode, setSessionMode] = useState<RevisionMode>('TODAY');
  const [queue, setQueue] = useState<VocabularyWordPayload[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answerText, setAnswerText] = useState('');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [evaluated, setEvaluated] = useState<RevisionCheckResult | null>(null);
  const [results, setResults] = useState<RevisionAnswerRecord[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState | null>(null);

  const listenSessionRef = useRef<VoiceListenSession | null>(null);
  const mountedRef = useRef(true);
  const questionTokenRef = useRef(0);
  const latestTranscriptRef = useRef('');
  const manualStopRef = useRef(false);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startListeningRef = useRef<
    (
      targetWord: VocabularyWordPayload,
      wordIdx: number,
      activeQueue: VocabularyWordPayload[],
      currentAttempt: number
    ) => void
  >(() => {});
  const micSupported = isLiveVoiceRecognitionSupported();

  const clearAutoAdvanceTimer = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const stopListeningSession = useCallback((isManual = true) => {
    manualStopRef.current = isManual;
    listenSessionRef.current?.stop();
    listenSessionRef.current = null;
    setListening(false);
    setBackgroundMusicScreenMuted(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadEnglishData();
    return () => {
      mountedRef.current = false;
      questionTokenRef.current += 1;
      clearAutoAdvanceTimer();
      manualStopRef.current = true;
      listenSessionRef.current?.stop();
      listenSessionRef.current = null;
      setBackgroundMusicScreenMuted(false);
      stopSpeech();
    };
  }, [clearAutoAdvanceTimer, loadEnglishData]);

  const todayKey = getLocalDateKey(new Date());
  const yesterdayKey = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return getLocalDateKey(d);
  }, []);

  const { todayWords, yesterdayWords, allLearnedWords } = useMemo(
    () => getRecapWordsByMode(learnedVocabEntries, dailyVocabWords, todayKey, yesterdayKey),
    [learnedVocabEntries, dailyVocabWords, todayKey, yesterdayKey]
  );

  const advanceToWordAt = useCallback(
    (nextIdx: number, activeQueue: VocabularyWordPayload[]) => {
      clearAutoAdvanceTimer();
      questionTokenRef.current += 1;
      stopListeningSession(true);
      setFeedbackModal(null);

      if (nextIdx >= activeQueue.length) {
        stopSpeech();
        setBackgroundMusicScreenMuted(false);
        setStage('SUMMARY');
        return;
      }

      const nextWord = activeQueue[nextIdx];
      setCurrentIndex(nextIdx);
      setAnswerText('');
      setMicError(null);
      setEvaluated(null);
      setAttempts(0);

      const token = questionTokenRef.current;
      speakText(`Word ${nextIdx + 1}. Please spell: ${nextWord.word}`, 'en', () => {
        if (!mountedRef.current || questionTokenRef.current !== token) return;
        if (micSupported) {
          startListeningForWord(nextWord, nextIdx, activeQueue, 0);
        }
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clearAutoAdvanceTimer, micSupported, stopListeningSession]
  );

  const evaluateAttempt = useCallback(
    (
      spoken: string,
      targetWord: VocabularyWordPayload,
      wordIdx: number,
      activeQueue: VocabularyWordPayload[],
      currentAttempt: number
    ) => {
      const check = evaluateSpokenRevisionAnswer(spoken, targetWord);
      if (check.isCorrect) {
        playCorrectSound(soundEffectsEnabled);
        setEvaluated(check);
        setResults((prev) => [
          ...prev,
          { word: targetWord, spokenText: spoken.trim(), result: check },
        ]);
        setFeedbackModal({
          type: 'CORRECT',
          word: targetWord,
          spokenText: spoken.trim(),
          attempt: currentAttempt + 1,
        });
        clearAutoAdvanceTimer();
        autoAdvanceTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          advanceToWordAt(wordIdx + 1, activeQueue);
        }, 1800);
        return;
      }

      playWrongSound(soundEffectsEnabled);
      const nextAttempt = currentAttempt + 1;
      setAttempts(nextAttempt);

      if (nextAttempt < MAX_ATTEMPTS) {
        setFeedbackModal({
          type: 'RETRY',
          word: targetWord,
          spokenText: spoken.trim(),
          attempt: nextAttempt,
        });
        clearAutoAdvanceTimer();
        autoAdvanceTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          setFeedbackModal(null);
          setAnswerText('');
          setMicError(null);
          if (micSupported) {
            startListeningRef.current(targetWord, wordIdx, activeQueue, nextAttempt);
          }
        }, 1600);
        return;
      }

      // 3rd failed attempt -> record wrong, show & speak correct spelling, then auto-advance
      setEvaluated(check);
      setResults((prev) => [
        ...prev,
        { word: targetWord, spokenText: spoken.trim(), result: check },
      ]);
      setFeedbackModal({
        type: 'FAILED_NEXT',
        word: targetWord,
        spokenText: spoken.trim(),
        attempt: nextAttempt,
      });

      clearAutoAdvanceTimer();
      questionTokenRef.current += 1;
      const failSpeakToken = questionTokenRef.current;
      const lettersToSpeak = targetWord.word
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase()
        .split('')
        .join(', ');
      const correctSpeech = lettersToSpeak
        ? `The correct spelling of ${targetWord.word} is ${lettersToSpeak}. ${targetWord.word}.`
        : `The correct word is ${targetWord.word}.`;

      speakText(correctSpeech, 'en', () => {
        if (!mountedRef.current || questionTokenRef.current !== failSpeakToken) return;
        clearAutoAdvanceTimer();
        autoAdvanceTimerRef.current = setTimeout(() => {
          if (!mountedRef.current || questionTokenRef.current !== failSpeakToken) return;
          advanceToWordAt(wordIdx + 1, activeQueue);
        }, 900);
      });
    },
    [advanceToWordAt, clearAutoAdvanceTimer, soundEffectsEnabled]
  );

  const startListeningForWord = useCallback(
    (
      targetWord: VocabularyWordPayload,
      wordIdx: number,
      activeQueue: VocabularyWordPayload[],
      currentAttempt: number
    ) => {
      stopSpeech();
      setMicError(null);
      latestTranscriptRef.current = '';
      manualStopRef.current = false;
      setListening(true);
      setBackgroundMusicScreenMuted(true);

      listenSessionRef.current = startVoiceListening({
        lang: 'en-IN',
        onTranscript: (text) => {
          latestTranscriptRef.current = text;
          setAnswerText(text);
        },
        onError: (msg) => {
          setMicError(msg);
        },
        onEnd: () => {
          if (!mountedRef.current) return;
          setListening(false);
          listenSessionRef.current = null;
          setBackgroundMusicScreenMuted(false);

          const finalSpoken = latestTranscriptRef.current.trim();
          if (!manualStopRef.current && finalSpoken.length > 0) {
            evaluateAttempt(finalSpoken, targetWord, wordIdx, activeQueue, currentAttempt);
          }
        },
      });
    },
    [evaluateAttempt]
  );

  startListeningRef.current = startListeningForWord;

  const askWordAloud = useCallback(
    (
      w: VocabularyWordPayload,
      index: number,
      activeQueue: VocabularyWordPayload[] = queue,
      currentAttempt: number = attempts
    ) => {
      questionTokenRef.current += 1;
      const token = questionTokenRef.current;
      stopListeningSession(true);
      speakText(`Word ${index + 1}. Please spell: ${w.word}`, 'en', () => {
        if (!mountedRef.current || questionTokenRef.current !== token) return;
        if (micSupported) {
          startListeningForWord(w, index, activeQueue, currentAttempt);
        }
      });
    },
    [attempts, micSupported, queue, startListeningForWord, stopListeningSession]
  );

  if (!activeProfile) return null;

  const startRevisionSession = (mode: RevisionMode, words: VocabularyWordPayload[]) => {
    if (words.length === 0) return;
    playClickSound(soundEffectsEnabled);
    clearAutoAdvanceTimer();
    setSessionMode(mode);
    setQueue(words);
    setCurrentIndex(0);
    setAnswerText('');
    setMicError(null);
    setEvaluated(null);
    setAttempts(0);
    setFeedbackModal(null);
    setResults([]);
    setStage('QUIZ');
    askWordAloud(words[0], 0, words, 0);
  };

  const toggleCustomWord = (slug: string) => {
    playClickSound(soundEffectsEnabled);
    setSelectedCustomSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const currentWord = queue[currentIndex];

  const handleToggleMic = () => {
    playClickSound(soundEffectsEnabled);
    if (!currentWord || evaluated) return;
    if (listening) {
      stopListeningSession(false);
      return;
    }
    startListeningForWord(currentWord, currentIndex, queue, attempts);
  };

  const handleCheckAnswer = () => {
    if (!currentWord || evaluated) return;
    stopListeningSession(true);
    evaluateAttempt(answerText, currentWord, currentIndex, queue, attempts);
  };

  const handleNextWord = () => {
    playClickSound(soundEffectsEnabled);
    advanceToWordAt(currentIndex + 1, queue);
  };

  const customWords = allLearnedWords.filter((w) => selectedCustomSlugs.includes(w.slug));
  const correctCount = results.filter((r) => r.result.isCorrect).length;
  const wrongCount = results.length - correctCount;
  const accuracyPct =
    results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 bg-slate-950 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {stage === 'SETUP' && (
          <View>
            <View className="bg-indigo-950 border-2 border-indigo-500/60 rounded-3xl p-4 mb-4">
              <Text className="text-indigo-200 text-xs font-extrabold uppercase tracking-wider">
                Spoken Revision • {activeProfile.name}
              </Text>
              <Text className="text-white text-xl font-black mt-1">
                Review Learned Words
              </Text>
              <Text className="text-sky-200 text-xs mt-1 leading-5">
                The app asks each word in English. Say its spelling and meaning aloud to check your recall. Revision scores are for practice only and are not added to your app stats.
              </Text>
            </View>

            {/* Today's Recap (shown only if there are words marked today) */}
            {todayWords.length > 0 && (
              <Pressable
                onPress={() => startRevisionSession('TODAY', todayWords)}
                className="bg-emerald-700 border-b-4 border-emerald-900 rounded-3xl p-4 mb-3 flex-row items-center justify-between active:opacity-90"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-emerald-100 text-[10px] font-black uppercase tracking-wider">
                    Today’s Recap
                  </Text>
                  <Text className="text-white text-lg font-black mt-0.5">
                    Revise Today’s Words ({todayWords.length})
                  </Text>
                  <Text className="text-emerald-100 text-xs mt-0.5">
                    {todayWords.slice(0, 4).map((w) => w.word).join(', ')}
                    {todayWords.length > 4 ? '...' : ''}
                  </Text>
                </View>
                <View className="bg-white/20 p-3 rounded-2xl">
                  <Sparkles size={22} color="#fde68a" />
                </View>
              </Pressable>
            )}

            {/* Yesterday's Recap */}
            <Pressable
              disabled={yesterdayWords.length === 0}
              onPress={() => startRevisionSession('YESTERDAY', yesterdayWords)}
              className={`rounded-3xl p-4 mb-4 flex-row items-center justify-between border-b-4 ${
                yesterdayWords.length > 0
                  ? 'bg-sky-700 border-sky-900 active:opacity-90'
                  : 'bg-slate-900 border-slate-800 opacity-60'
              }`}
            >
              <View className="flex-1 pr-3">
                <Text className="text-sky-200 text-[10px] font-black uppercase tracking-wider">
                  Yesterday’s Recap
                </Text>
                <Text className="text-white text-lg font-black mt-0.5">
                  Revise Yesterday’s Words ({yesterdayWords.length})
                </Text>
                <Text className="text-sky-100 text-xs mt-0.5">
                  {yesterdayWords.length > 0
                    ? `${yesterdayWords.slice(0, 4).map((w) => w.word).join(', ')}${yesterdayWords.length > 4 ? '...' : ''}`
                    : 'No words were marked yesterday.'}
                </Text>
              </View>
              <View className="bg-white/15 p-3 rounded-2xl">
                <RotateCcw size={22} color="#ffffff" />
              </View>
            </Pressable>

            {/* Custom Words Selection from Learned Words */}
            <View className="bg-slate-900 border border-slate-800 rounded-3xl p-4">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-1 pr-2">
                  <Text className="text-white font-black text-base">
                    Custom Word Selection
                  </Text>
                  <Text className="text-slate-400 text-xs">
                    Pick any learned words ({allLearnedWords.length} available)
                  </Text>
                </View>
                {allLearnedWords.length > 0 && (
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setSelectedCustomSlugs(allLearnedWords.map((w) => w.slug));
                      }}
                      className="bg-slate-800 px-2.5 py-1.5 rounded-xl"
                    >
                      <Text className="text-sky-300 text-[11px] font-bold">Select All</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setSelectedCustomSlugs([]);
                      }}
                      className="bg-slate-800 px-2.5 py-1.5 rounded-xl"
                    >
                      <Text className="text-slate-300 text-[11px] font-bold">Clear</Text>
                    </Pressable>
                  </View>
                )}
              </View>

              {allLearnedWords.length === 0 ? (
                <View className="bg-slate-950 border border-slate-800 rounded-2xl p-5 items-center">
                  <Text className="text-slate-300 text-xs font-bold text-center mb-3">
                    You have not marked any learned words yet. Learn some words in Daily Vocabulary first!
                  </Text>
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      router.replace('/english/vocab' as never);
                    }}
                    className="bg-fuchsia-600 px-4 py-2 rounded-xl"
                  >
                    <Text className="text-white text-xs font-extrabold">Go to Daily Vocabulary</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  {allLearnedWords.map((w) => {
                    const checked = selectedCustomSlugs.includes(w.slug);
                    return (
                      <Pressable
                        key={w.slug}
                        onPress={() => toggleCustomWord(w.slug)}
                        className={`rounded-2xl px-3.5 py-3 mb-2 border flex-row items-center justify-between ${
                          checked
                            ? 'bg-fuchsia-950/70 border-fuchsia-400'
                            : 'bg-slate-950 border-slate-800'
                        }`}
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-white font-black text-sm">{w.word}</Text>
                          <Text className="text-amber-300 text-xs">{w.hindiMeaning}</Text>
                        </View>
                        <View
                          className={`w-6 h-6 rounded-lg items-center justify-center border ${
                            checked
                              ? 'bg-fuchsia-500 border-fuchsia-300'
                              : 'bg-slate-900 border-slate-700'
                          }`}
                        >
                          {checked && <CheckCircle2 size={15} color="#ffffff" />}
                        </View>
                      </Pressable>
                    );
                  })}

                  <Pressable
                    disabled={customWords.length === 0}
                    onPress={() => startRevisionSession('CUSTOM', customWords)}
                    className={`mt-2 py-3.5 rounded-2xl items-center ${
                      customWords.length > 0
                        ? 'bg-fuchsia-600 border-b-4 border-fuchsia-800'
                        : 'bg-slate-800 opacity-50'
                    }`}
                  >
                    <Text className="text-white font-black text-sm">
                      Start Custom Revision ({customWords.length})
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        )}

        {stage === 'QUIZ' && currentWord && (
          <View>
            {/* Progress & Practice-Only Score Header */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
                <Text className="text-slate-200 text-xs font-extrabold">
                  {sessionMode === 'TODAY'
                    ? "Today's Recap"
                    : sessionMode === 'YESTERDAY'
                    ? "Yesterday's Recap"
                    : 'Custom Revision'}{' '}
                  • {currentIndex + 1} / {queue.length}
                </Text>
              </View>
              <View className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
                <Text className="text-emerald-300 text-xs font-black">
                  ✓ {correctCount}  <Text className="text-rose-400">✗ {wrongCount}</Text>
                </Text>
              </View>
            </View>

            {/* Spoken Prompt Card */}
            <View className="bg-slate-900 border-2 border-sky-500/50 rounded-3xl p-5 mb-4">
              <Text className="text-sky-300 text-xs font-extrabold uppercase tracking-wider text-center">
                Listen &amp; Spell Aloud
              </Text>
              <Text className="text-white text-2xl font-black text-center mt-2">
                Spell the Word
              </Text>
              <Text className="text-slate-400 text-xs text-center mt-1 mb-4">
                The mic turns on automatically after the word is asked. Attempt{' '}
                {Math.min(attempts + 1, MAX_ATTEMPTS)} of {MAX_ATTEMPTS}.
              </Text>

              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  askWordAloud(currentWord, currentIndex);
                }}
                className="bg-sky-600 border-b-4 border-sky-800 py-3 rounded-2xl flex-row items-center justify-center gap-2 mb-4"
              >
                <Volume2 size={18} color="#ffffff" />
                <Text className="text-white font-black text-sm">Repeat Word in English</Text>
              </Pressable>

              {/* Voice Microphone Button */}
              <Pressable
                disabled={Boolean(evaluated)}
                onPress={handleToggleMic}
                className={`py-4 rounded-2xl flex-row items-center justify-center gap-2 border-2 mb-3 ${
                  listening
                    ? 'bg-rose-600 border-rose-300'
                    : micSupported
                    ? 'bg-emerald-600 border-emerald-400'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                {listening ? (
                  <MicOff size={20} color="#ffffff" />
                ) : (
                  <Mic size={20} color="#ffffff" />
                )}
                <Text className="text-white font-black text-sm">
                  {listening
                    ? 'Listening... Speak Spelling Now'
                    : micSupported
                    ? 'Tap to Speak Spelling'
                    : 'Type Spelling Below'}
                </Text>
              </Pressable>

              {micError && (
                <Text className="text-amber-300 text-xs text-center mb-2">{micError}</Text>
              )}

              {/* Heard Transcript / Manual Fallback Input */}
              <Text className="text-slate-400 text-[11px] font-bold mb-1.5">
                Heard / Spoken Spelling (you can also type spelling):
              </Text>
              <TextInput
                editable={!evaluated}
                value={answerText}
                onChangeText={setAnswerText}
                placeholder={`e.g. "${currentWord.word.toLowerCase().split('').join(' ')}"`}
                placeholderTextColor="#64748b"
                multiline
                className="bg-slate-950 border border-slate-700 rounded-2xl px-3.5 py-3 text-white text-sm min-h-[70px]"
              />

              {!evaluated ? (
                <Pressable
                  onPress={handleCheckAnswer}
                  className="mt-4 py-3.5 rounded-2xl bg-fuchsia-600 border-b-4 border-fuchsia-800 items-center"
                >
                  <Text className="text-white font-black text-sm">Check Spelling</Text>
                </Pressable>
              ) : (
                <View className="mt-4">
                  <View
                    className={`rounded-2xl p-4 border-2 mb-3 ${
                      evaluated.isCorrect
                        ? 'bg-emerald-950 border-emerald-400'
                        : 'bg-rose-950 border-rose-400'
                    }`}
                  >
                    <View className="flex-row items-center gap-2 mb-1.5">
                      {evaluated.isCorrect ? (
                        <CheckCircle2 size={20} color="#34d399" />
                      ) : (
                        <XCircle size={20} color="#fb7185" />
                      )}
                      <Text className="text-white font-black text-base">
                        {evaluated.isCorrect ? 'Right Answer!' : 'Wrong Answer'}
                      </Text>
                    </View>
                    <Text className="text-slate-200 text-xs mb-2">{evaluated.feedback}</Text>
                    <View className="bg-slate-950/70 rounded-xl p-3 border border-white/10">
                      <Text className="text-sky-300 text-xs font-extrabold">
                        Word &amp; Spelling: {currentWord.word} (
                        {currentWord.word.toUpperCase().split('').join(' - ')})
                      </Text>
                      <Text className="text-amber-300 text-xs font-bold mt-1">
                        Meaning: {currentWord.hindiMeaning}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={handleNextWord}
                    className="py-3.5 rounded-2xl bg-indigo-600 border-b-4 border-indigo-800 items-center"
                  >
                    <Text className="text-white font-black text-sm">
                      {currentIndex + 1 >= queue.length ? 'Show Final Score' : 'Next Word →'}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        )}

        {stage === 'SUMMARY' && (
          <View>
            <View className="bg-slate-900 border-2 border-indigo-500/60 rounded-3xl p-5 mb-4 items-center">
              <Text className="text-4xl mb-2">{accuracyPct >= 70 ? '🏆' : '💪'}</Text>
              <Text className="text-white text-2xl font-black">Revision Complete!</Text>
              <Text className="text-indigo-200 text-xs font-bold mt-1 text-center">
                Practice score only — not added to your app score stats
              </Text>

              <View className="flex-row gap-3 mt-4 w-full">
                <View className="flex-1 bg-emerald-950 border border-emerald-500/40 rounded-2xl p-3 items-center">
                  <Text className="text-emerald-300 text-2xl font-black">{correctCount}</Text>
                  <Text className="text-emerald-200 text-[11px] font-bold">Right</Text>
                </View>
                <View className="flex-1 bg-rose-950 border border-rose-500/40 rounded-2xl p-3 items-center">
                  <Text className="text-rose-300 text-2xl font-black">{wrongCount}</Text>
                  <Text className="text-rose-200 text-[11px] font-bold">Wrong</Text>
                </View>
                <View className="flex-1 bg-sky-950 border border-sky-500/40 rounded-2xl p-3 items-center">
                  <Text className="text-sky-300 text-2xl font-black">{accuracyPct}%</Text>
                  <Text className="text-sky-200 text-[11px] font-bold">Accuracy</Text>
                </View>
              </View>
            </View>

            <Text className="text-slate-300 text-xs font-extrabold uppercase tracking-wider mb-2.5">
              Word-by-Word Review
            </Text>
            {results.map((item, idx) => (
              <View
                key={`${item.word.slug}_${idx}`}
                className={`rounded-2xl p-3.5 mb-2 border ${
                  item.result.isCorrect
                    ? 'bg-emerald-950/40 border-emerald-500/35'
                    : 'bg-rose-950/40 border-rose-500/35'
                }`}
              >
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-white font-black text-sm">{item.word.word}</Text>
                  <Text
                    className={`text-xs font-black ${
                      item.result.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {item.result.isCorrect ? '✓ Right' : '✗ Wrong'}
                  </Text>
                </View>
                <Text className="text-amber-300 text-xs">{item.word.hindiMeaning}</Text>
                {item.spokenText ? (
                  <Text className="text-slate-400 text-[11px] mt-1">
                    You said: “{item.spokenText}”
                  </Text>
                ) : null}
              </View>
            ))}

            <View className="flex-row gap-3 mt-3">
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setStage('SETUP');
                }}
                className="flex-1 py-3.5 rounded-2xl bg-indigo-600 border-b-4 border-indigo-800 items-center"
              >
                <Text className="text-white font-black text-xs">New Revision</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  router.back();
                }}
                className="flex-1 py-3.5 rounded-2xl bg-slate-800 border-b-4 border-slate-950 items-center"
              >
                <Text className="text-white font-black text-xs">Back</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Spelling Result Celebration / Retry Popup Modal */}
      <Modal
        visible={Boolean(feedbackModal)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (feedbackModal?.type === 'RETRY') {
            setFeedbackModal(null);
          }
        }}
      >
        <View className="flex-1 bg-slate-950/85 items-center justify-center px-5">
          {feedbackModal && (
            <View
              className={`w-full max-w-md rounded-3xl p-6 border-2 items-center ${
                feedbackModal.type === 'CORRECT'
                  ? 'bg-emerald-950 border-emerald-400'
                  : feedbackModal.type === 'RETRY'
                  ? 'bg-amber-950 border-amber-400'
                  : 'bg-rose-950 border-rose-400'
              }`}
            >
              <Text className="text-5xl mb-3">
                {feedbackModal.type === 'CORRECT'
                  ? '🎉🏆✨'
                  : feedbackModal.type === 'RETRY'
                  ? '😅'
                  : '😔'}
              </Text>

              <Text className="text-white text-2xl font-black text-center">
                {feedbackModal.type === 'CORRECT'
                  ? 'Congrats! You Got It Right!'
                  : feedbackModal.type === 'RETRY'
                  ? 'Oops! You Failed'
                  : 'Oops! Failed 3 Times'}
              </Text>

              <Text className="text-slate-200 text-xs font-bold text-center mt-2">
                {feedbackModal.type === 'CORRECT'
                  ? currentIndex + 1 >= queue.length
                    ? 'Awesome spelling! Showing final score...'
                    : 'Awesome spelling! Moving to next word...'
                  : feedbackModal.type === 'RETRY'
                  ? `Try again! Listening again automatically... (Attempt ${
                      feedbackModal.attempt
                    } of ${MAX_ATTEMPTS})`
                  : currentIndex + 1 >= queue.length
                  ? 'Showing your final score...'
                  : 'Moving to next question automatically...'}
              </Text>

              {feedbackModal.spokenText ? (
                <View className="bg-slate-900/80 border border-white/10 rounded-xl px-3.5 py-2 mt-3 w-full">
                  <Text className="text-slate-300 text-xs text-center">
                    You said: “{feedbackModal.spokenText}”
                  </Text>
                </View>
              ) : null}

              {feedbackModal.type !== 'RETRY' && (
                <View className="bg-slate-900/90 border-2 border-emerald-400/60 rounded-2xl p-3.5 mt-3 w-full">
                  <Text className="text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider text-center mb-1">
                    Correct Spelling
                  </Text>
                  <Text className="text-white text-base font-black text-center">
                    {feedbackModal.word.word}
                  </Text>
                  <Text className="text-sky-300 text-sm font-black tracking-widest text-center mt-0.5">
                    {feedbackModal.word.word.toUpperCase().split('').join(' - ')}
                  </Text>
                  <Text className="text-amber-300 text-xs font-bold text-center mt-1.5">
                    {feedbackModal.word.hindiMeaning}
                  </Text>
                </View>
              )}

              {feedbackModal.type === 'CORRECT' && (
                <Pressable
                  onPress={handleNextWord}
                  className="mt-5 w-full py-3.5 rounded-2xl bg-emerald-500 border-b-4 border-emerald-700 items-center"
                >
                  <Text className="text-slate-950 font-black text-sm">
                    {currentIndex + 1 >= queue.length ? 'Show Final Score' : 'Next Word →'}
                  </Text>
                </Pressable>
              )}

              {feedbackModal.type === 'RETRY' && (
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    clearAutoAdvanceTimer();
                    const target = feedbackModal.word;
                    const attemptNow = feedbackModal.attempt;
                    setFeedbackModal(null);
                    setAnswerText('');
                    setMicError(null);
                    if (micSupported) {
                      startListeningForWord(target, currentIndex, queue, attemptNow);
                    }
                  }}
                  className="mt-5 w-full py-3.5 rounded-2xl bg-amber-400 border-b-4 border-amber-600 items-center"
                >
                  <Text className="text-slate-950 font-black text-sm">Try Again 🎤</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
