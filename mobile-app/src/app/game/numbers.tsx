import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Home,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react-native';
import type { LanguageCode } from '../../../shared/contracts';
import { CountingFeedbackPopup } from '../../components/CountingFeedbackPopup';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';

const EN_1_TO_20 = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
];
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety', 'One Hundred'];

const HI_1_TO_20 = [
  '', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
];

const TILE_ACCENTS = [
  'border-sky-500/45',
  'border-emerald-500/45',
  'border-amber-500/45',
  'border-violet-500/45',
  'border-rose-500/45',
  'border-cyan-500/45',
];

function numberWordEn(n: number): string {
  if (n <= 20) return EN_1_TO_20[n];
  if (n === 100) return 'One Hundred';
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones === 0 ? EN_TENS[tens] : `${EN_TENS[tens]}-${EN_1_TO_20[ones]}`;
}

function numberLabelHi(n: number): string {
  if (n <= 20) return HI_1_TO_20[n];
  return String(n);
}

type RangeTab = '1-20' | '21-50' | '51-100';

const RANGE_TABS: { key: RangeTab; start: number; end: number; activeClass: string }[] = [
  { key: '1-20', start: 1, end: 20, activeClass: 'bg-sky-500 border-sky-300 border-b-sky-800' },
  { key: '21-50', start: 21, end: 50, activeClass: 'bg-violet-500 border-violet-300 border-b-violet-800' },
  { key: '51-100', start: 51, end: 100, activeClass: 'bg-amber-500 border-amber-300 border-b-amber-800' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function NumbersAudioScreen() {
  const router = useRouter();
  const { globalLanguage, soundEffectsEnabled, speechEnabled } = useAppStore();
  const [audioLang, setAudioLang] = useState<LanguageCode>(globalLanguage);
  const [mode, setMode] = useState<'LEARN' | 'QUIZ'>('LEARN');
  const [rangeTab, setRangeTab] = useState<RangeTab>('1-20');
  const [selectedNum, setSelectedNum] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const autoPlayRef = useRef(false);
  const autoPlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quizTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Quiz state (10 questions from 1..20)
  const [quizSeed, setQuizSeed] = useState(0);
  const quizQuestions = useMemo(() => {
    const pool = Array.from({ length: 20 }, (_, i) => i + 1);
    const targets = shuffle(pool).slice(0, 10);
    return targets.map((target) => {
      const distractors = shuffle(pool.filter((x) => x !== target)).slice(0, 3);
      return {
        target,
        options: shuffle([target, ...distractors]),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizSeed]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenNum, setChosenNum] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [quizPopup, setQuizPopup] = useState<{
    variant: 'HAPPY' | 'SAD';
    title: string;
    subtitle: string;
    badgeText?: string;
  } | null>(null);

  // Spotlight & continuous playful animations
  const popScale = useRef(new Animated.Value(1)).current;
  const popY = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  useEffect(() => {
    popScale.setValue(0.76);
    popY.setValue(-10);
    Animated.parallel([
      Animated.spring(popScale, {
        toValue: 1,
        bounciness: 14,
        speed: 18,
        useNativeDriver: true,
      }),
      Animated.spring(popY, {
        toValue: 0,
        bounciness: 12,
        speed: 18,
        useNativeDriver: true,
      }),
    ]).start();
  }, [popScale, popY, selectedNum]);

  const pulseScale = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.09] });
  const floatY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });

  const activeRange = RANGE_TABS.find((r) => r.key === rangeTab) ?? RANGE_TABS[0];
  const numbersInRange = useMemo(
    () =>
      Array.from(
        { length: activeRange.end - activeRange.start + 1 },
        (_, i) => activeRange.start + i
      ),
    [activeRange.end, activeRange.start]
  );

  const speakNumber = useCallback((num: number, lang: LanguageCode, onDone?: () => void) => {
    const text = lang === 'hi' ? numberLabelHi(num) : numberWordEn(num);
    speakText(text, lang, onDone);
  }, []);

  const stopAllTimersAndSpeech = useCallback(() => {
    autoPlayRef.current = false;
    setIsAutoPlaying(false);
    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
    if (quizTimerRef.current) {
      clearTimeout(quizTimerRef.current);
      quizTimerRef.current = null;
    }
    setQuizPopup(null);
    stopSpeech();
  }, []);

  useEffect(() => {
    return () => {
      stopAllTimersAndSpeech();
    };
  }, [stopAllTimersAndSpeech]);

  const currentQuiz = quizQuestions[quizIdx];

  useEffect(() => {
    if (mode === 'QUIZ' && !quizDone && currentQuiz && speechEnabled) {
      speakNumber(currentQuiz.target, audioLang);
    }
  }, [audioLang, currentQuiz, mode, quizDone, speakNumber, speechEnabled]);

  const togglePlayAll = () => {
    playClickSound(soundEffectsEnabled);
    if (isAutoPlaying) {
      stopAllTimersAndSpeech();
      return;
    }
    autoPlayRef.current = true;
    setIsAutoPlaying(true);

    const startIdx = Math.max(0, numbersInRange.indexOf(selectedNum));
    const playAt = (idx: number) => {
      if (!autoPlayRef.current || idx >= numbersInRange.length) {
        autoPlayRef.current = false;
        setIsAutoPlaying(false);
        return;
      }
      const num = numbersInRange[idx];
      setSelectedNum(num);
      speakNumber(num, audioLang, () => {
        if (autoPlayRef.current) {
          autoPlayTimerRef.current = setTimeout(() => playAt(idx + 1), 320);
        }
      });
    };
    playAt(startIdx);
  };

  const handleStepNumber = (delta: -1 | 1) => {
    stopAllTimersAndSpeech();
    playClickSound(soundEffectsEnabled);
    const currentPos = numbersInRange.indexOf(selectedNum);
    const nextPos =
      currentPos === -1
        ? 0
        : (currentPos + delta + numbersInRange.length) % numbersInRange.length;
    const nextNum = numbersInRange[nextPos];
    setSelectedNum(nextNum);
    speakNumber(nextNum, audioLang);
  };

  const handleSelectQuiz = (opt: number) => {
    if (chosenNum !== null || !currentQuiz) return;
    playClickSound(soundEffectsEnabled);
    setChosenNum(opt);
    const isRight = opt === currentQuiz.target;
    const targetWord =
      audioLang === 'hi' ? numberLabelHi(currentQuiz.target) : numberWordEn(currentQuiz.target);

    if (isRight) {
      playCorrectSound(soundEffectsEnabled);
      setQuizScore((s) => s + 10);
      setStreak((s) => s + 1);
      setQuizPopup({
        variant: 'HAPPY',
        title: audioLang === 'hi' ? 'शाबाश! बिल्कुल सही!' : 'Awesome Job!',
        subtitle: `${currentQuiz.target} — ${targetWord}`,
        badgeText: audioLang === 'hi' ? '+10 अंक' : '+10 Points',
      });
    } else {
      playWrongSound(soundEffectsEnabled);
      setStreak(0);
      setQuizPopup({
        variant: 'SAD',
        title: audioLang === 'hi' ? 'ओह! गलत संख्या' : 'Oops! Wrong Pick',
        subtitle:
          audioLang === 'hi'
            ? `सही संख्या ${currentQuiz.target} (${targetWord}) थी।`
            : `The right number was ${currentQuiz.target} (${targetWord}).`,
        badgeText: audioLang === 'hi' ? 'अगली बार सही होगा!' : 'Keep trying!',
      });
    }
    if (quizTimerRef.current) clearTimeout(quizTimerRef.current);
    quizTimerRef.current = setTimeout(() => {
      setQuizPopup(null);
      if (quizIdx + 1 >= quizQuestions.length) {
        setQuizDone(true);
      } else {
        setQuizIdx((i) => i + 1);
        setChosenNum(null);
      }
    }, 1450);
  };

  const quizProgressPct = Math.round(((quizIdx + 1) / quizQuestions.length) * 100);

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950 px-4 pt-2">
      {/* Kid-Friendly Mode & Audio Language Bar */}
      <View className="flex-row items-center justify-between mb-3 gap-2">
        <View className="flex-row bg-slate-900 border-2 border-slate-700 rounded-2xl p-1 flex-1">
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              stopAllTimersAndSpeech();
              setMode('LEARN');
            }}
            className={`flex-1 py-2.5 rounded-xl items-center ${
              mode === 'LEARN' ? 'bg-sky-500 border-b-2 border-sky-700' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">🔢 1–100 Learn</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              stopAllTimersAndSpeech();
              setMode('QUIZ');
            }}
            className={`flex-1 py-2.5 rounded-xl items-center ${
              mode === 'QUIZ' ? 'bg-emerald-500 border-b-2 border-emerald-700' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">🎧 Sound Quiz</Text>
          </Pressable>
        </View>

        <View className="flex-row bg-slate-900 border-2 border-slate-700 rounded-2xl p-1">
          {(['en', 'hi'] as LanguageCode[]).map((l) => (
            <Pressable
              key={l}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                stopAllTimersAndSpeech();
                setAudioLang(l);
              }}
              className={`px-3 py-2.5 rounded-xl ${
                audioLang === l ? 'bg-amber-400 border-b-2 border-amber-600' : 'bg-transparent'
              }`}
            >
              <Text
                className={`font-black text-xs ${
                  audioLang === l ? 'text-slate-950' : 'text-slate-300'
                }`}
              >
                {l === 'en' ? 'EN' : 'हिंदी'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode === 'LEARN' ? (
        <ScrollView key="num-learn" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Animated Spotlight Stage */}
          <View className="bg-indigo-600 border-2 border-sky-300 border-b-4 border-b-indigo-900 rounded-3xl p-4 mb-4 shadow-lg">
            {/* Top Controls: Play All & Listen */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="bg-slate-950/40 px-3 py-1 rounded-full flex-row items-center">
                <Sparkles size={12} color="#fde68a" />
                <Text className="text-amber-200 text-[11px] font-black ml-1">
                  {audioLang === 'hi' ? 'गिनती सीखें' : 'Tap & Hear'}
                </Text>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={togglePlayAll}
                  className={`px-3.5 py-2 rounded-2xl border-b-2 flex-row items-center active:scale-95 ${
                    isAutoPlaying
                      ? 'bg-rose-500 border-rose-700'
                      : 'bg-emerald-500 border-emerald-700'
                  }`}
                >
                  {isAutoPlaying ? (
                    <Square size={13} color="#fff" fill="#fff" />
                  ) : (
                    <Play size={13} color="#fff" fill="#fff" />
                  )}
                  <Text className="text-white font-black text-xs ml-1.5">
                    {isAutoPlaying ? 'Stop' : 'Play All'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    speakNumber(selectedNum, audioLang);
                  }}
                  className="bg-amber-400 border-b-2 border-amber-600 px-3.5 py-2 rounded-2xl flex-row items-center active:scale-95"
                >
                  <Volume2 size={15} color="#0f172a" />
                  <Text className="text-slate-950 font-black text-xs ml-1">Listen</Text>
                </Pressable>
              </View>
            </View>

            {/* Center Row: Prev Button + Bouncing Number + Next Button */}
            <View className="flex-row items-center justify-between px-1">
              <Pressable
                onPress={() => handleStepNumber(-1)}
                className="w-12 h-12 rounded-2xl bg-slate-950/35 border border-white/25 items-center justify-center active:scale-90"
              >
                <ChevronLeft size={26} color="#ffffff" strokeWidth={3} />
              </Pressable>

              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  speakNumber(selectedNum, audioLang);
                }}
                className="flex-1 items-center mx-2"
              >
                <Animated.View
                  key="num-pop-anim"
                  style={{ transform: [{ scale: popScale }, { translateY: popY }] }}
                >
                  <View className="bg-slate-950/35 border-2 border-amber-300/60 rounded-3xl px-7 py-2.5 items-center">
                    <Text className="text-white text-6xl font-black leading-[68px]">
                      {selectedNum}
                    </Text>
                  </View>
                </Animated.View>

                <View className="flex-row items-center gap-2 mt-2.5">
                  <View className="bg-amber-400 px-3 py-1 rounded-full">
                    <Text className="text-slate-950 text-sm font-black">
                      {numberWordEn(selectedNum)}
                    </Text>
                  </View>
                  <View className="bg-emerald-400 px-3 py-1 rounded-full">
                    <Text className="text-slate-950 text-sm font-black">
                      {numberLabelHi(selectedNum)}
                    </Text>
                  </View>
                </View>
              </Pressable>

              <Pressable
                onPress={() => handleStepNumber(1)}
                className="w-12 h-12 rounded-2xl bg-slate-950/35 border border-white/25 items-center justify-center active:scale-90"
              >
                <ChevronRight size={26} color="#ffffff" strokeWidth={3} />
              </Pressable>
            </View>

            {/* Visual Counting Stars (1-10) or Tens+Ones Breakdown (11-100) */}
            {selectedNum <= 10 ? (
              <Animated.View
                style={{ transform: [{ translateY: isAutoPlaying ? floatY : 0 }] }}
                className="mt-3 bg-slate-950/35 rounded-2xl py-2 px-3 items-center"
              >
                <Text className="text-xl tracking-widest">
                  {'⭐'.repeat(selectedNum)}
                </Text>
              </Animated.View>
            ) : (
              <View className="mt-3 bg-slate-950/35 rounded-2xl py-2 px-3 items-center">
                <Text className="text-sky-100 text-xs font-black">
                  🧩 {Math.floor(selectedNum / 10) * 10} + {selectedNum % 10} = {selectedNum}
                </Text>
              </View>
            )}
          </View>

          {/* Range Tabs */}
          <View className="flex-row gap-2 mb-3.5">
            {RANGE_TABS.map((r) => {
              const active = rangeTab === r.key;
              return (
                <Pressable
                  key={r.key}
                  onPress={() => {
                    stopAllTimersAndSpeech();
                    playClickSound(soundEffectsEnabled);
                    setRangeTab(r.key);
                    setSelectedNum(r.start);
                  }}
                  className={`flex-1 py-2.5 rounded-2xl border-2 border-b-4 items-center ${
                    active ? r.activeClass : 'bg-slate-900 border-slate-800 border-b-slate-950'
                  }`}
                >
                  <Text
                    className={`font-black text-xs ${
                      active && r.key === '51-100' ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {r.key}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Colorful Number Tiles */}
          <View className="flex-row flex-wrap justify-between">
            {numbersInRange.map((num, idx) => {
              const active = num === selectedNum;
              const accentBorder = TILE_ACCENTS[idx % TILE_ACCENTS.length];
              return (
                <Pressable
                  key={num}
                  onPress={() => {
                    stopAllTimersAndSpeech();
                    playClickSound(soundEffectsEnabled);
                    setSelectedNum(num);
                    speakNumber(num, audioLang);
                  }}
                  style={{ width: '23.5%' }}
                  className={`mb-2.5 py-3 px-1 rounded-2xl border-2 border-b-4 items-center active:scale-95 ${
                    active
                      ? 'bg-sky-500 border-amber-300 border-b-sky-800'
                      : `bg-slate-900 ${accentBorder} border-b-slate-800`
                  }`}
                >
                  <Text className="text-white font-black text-2xl">{num}</Text>
                  <Text
                    className={`font-bold text-[10px] ${
                      active ? 'text-amber-100' : 'text-slate-300'
                    }`}
                    numberOfLines={1}
                  >
                    {audioLang === 'hi' ? numberLabelHi(num) : numberWordEn(num)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : quizDone ? (
        <View key="num-quiz-done" className="flex-1 justify-center">
          <View className="bg-slate-900 border-4 border-emerald-400 rounded-3xl p-6 items-center shadow-2xl">
            <View className="bg-emerald-500/20 border-2 border-emerald-300/60 p-4 rounded-3xl">
              <Trophy size={54} color="#fbbf24" />
            </View>
            <Text className="text-2xl mt-3 tracking-widest">
              {quizScore >= 80 ? '⭐⭐⭐' : quizScore >= 50 ? '⭐⭐' : '⭐'}
            </Text>
            <Text className="text-white text-2xl font-black mt-1">Numbers Quiz Complete!</Text>
            <View className="mt-3 bg-emerald-500/20 border border-emerald-400/50 px-5 py-2 rounded-full">
              <Text className="text-emerald-300 text-2xl font-black">{quizScore} / 100</Text>
            </View>
            <View className="w-full gap-3 mt-6">
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setQuizIdx(0);
                  setChosenNum(null);
                  setQuizScore(0);
                  setStreak(0);
                  setQuizDone(false);
                  setQuizSeed((s) => s + 1);
                }}
                className="bg-emerald-500 border-b-4 border-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center"
              >
                <RotateCcw size={18} color="#fff" />
                <Text className="text-white font-black text-base ml-2">Play Again</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  if (router.canDismiss()) router.dismissAll();
                  else router.replace('/');
                }}
                className="bg-slate-800 border-b-4 border-slate-950 py-3.5 rounded-2xl flex-row items-center justify-center"
              >
                <Home size={18} color="#cbd5e1" />
                <Text className="text-slate-200 font-black text-sm ml-2">Back to Home</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        currentQuiz && (
          <View key="num-quiz-active" className="flex-1">
            {/* Quiz HUD */}
            <View className="flex-row justify-between items-center mb-2">
              <View key="num-q-pill" className="bg-sky-500/20 border border-sky-400/50 px-3 py-1 rounded-full">
                <Text className="text-sky-200 font-black text-xs">
                  🎧 Q {quizIdx + 1} / {quizQuestions.length}
                </Text>
              </View>
              <View key="num-stats-row" className="flex-row items-center gap-2">
                {streak >= 2 ? (
                  <View key="num-streak-pill" className="bg-orange-500/25 border border-orange-400/60 px-2.5 py-1 rounded-full flex-row items-center">
                    <Flame size={12} color="#fb923c" />
                    <Text className="text-orange-200 font-black text-xs ml-0.5">{streak}x</Text>
                  </View>
                ) : null}
                <View key="num-score-pill" className="bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 rounded-full flex-row items-center">
                  <Trophy size={12} color="#34d399" />
                  <Text className="text-emerald-300 font-black text-xs ml-1">{quizScore}</Text>
                </View>
              </View>
            </View>

            <View className="h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden mb-4">
              <View style={{ width: `${quizProgressPct}%` }} className="h-full bg-emerald-400 rounded-full" />
            </View>

            {/* Pulsing Sound Card */}
            <View className="bg-indigo-600 border-2 border-sky-300 border-b-4 border-b-indigo-900 rounded-3xl p-5 mb-5 items-center">
              <Text className="text-amber-200 text-xs font-black uppercase mb-3">
                {audioLang === 'hi'
                  ? '🔊 आवाज़ सुनें और सही संख्या चुनें'
                  : '🔊 Listen and tap the matching number!'}
              </Text>
              <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    speakNumber(currentQuiz.target, audioLang);
                  }}
                  className="bg-amber-400 border-2 border-amber-200 border-b-4 border-b-amber-600 px-7 py-4 rounded-3xl flex-row items-center active:scale-95"
                >
                  <Volume2 size={26} color="#0f172a" />
                  <Text className="text-slate-950 font-black text-base ml-2">
                    {audioLang === 'hi' ? 'संख्या सुनें' : 'Tap to Hear Number'}
                  </Text>
                </Pressable>
              </Animated.View>
            </View>

            {/* 2x2 Big 3D Option Cards */}
            <View className="flex-row flex-wrap justify-between">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt === currentQuiz.target;
                const isChosen = chosenNum === opt;
                let style = 'bg-slate-900 border-sky-500/40 border-b-slate-800';
                if (chosenNum !== null) {
                  if (isCorrect) style = 'bg-emerald-600 border-emerald-300 border-b-emerald-800';
                  else if (isChosen) style = 'bg-rose-600 border-rose-300 border-b-rose-800';
                }
                return (
                  <Pressable
                    key={opt}
                    disabled={chosenNum !== null}
                    onPress={() => handleSelectQuiz(opt)}
                    style={{ width: '48.5%' }}
                    className={`mb-3.5 py-6 rounded-3xl border-2 border-b-4 items-center active:scale-95 ${style}`}
                  >
                    <Text className="text-white font-black text-4xl">{opt}</Text>
                    <Text className="text-slate-200 font-bold text-xs mt-1">
                      {audioLang === 'hi' ? numberLabelHi(opt) : numberWordEn(opt)}
                    </Text>
                    {chosenNum !== null && isCorrect && (
                      <CheckCircle2 key="num-opt-ok" size={18} color="#ffffff" style={{ marginTop: 6 }} />
                    )}
                    {chosenNum !== null && isChosen && !isCorrect && (
                      <XCircle key="num-opt-err" size={18} color="#ffffff" style={{ marginTop: 6 }} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )
      )}
      <CountingFeedbackPopup
        visible={quizPopup !== null}
        variant={quizPopup?.variant ?? 'HAPPY'}
        title={quizPopup?.title ?? ''}
        subtitle={quizPopup?.subtitle ?? ''}
        badgeText={quizPopup?.badgeText}
        onDismiss={() => setQuizPopup(null)}
      />
    </SafeAreaView>
  );
}
