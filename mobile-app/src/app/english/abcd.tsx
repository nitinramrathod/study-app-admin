import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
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

interface AbcdItem {
  letter: string;
  word: string;
  hindiWord: string;
  emoji: string;
  image?: ImageSourcePropType;
  colorClass: string;
  idleBorder: string;
}

const APPLE_IMG = require('../../../assets/images/fruits/apple.jpg');
const MANGO_IMG = require('../../../assets/images/fruits/mango.jpg');
const ORANGE_IMG = require('../../../assets/images/fruits/orange.jpg');

const ABCD_ITEMS: AbcdItem[] = [
  { letter: 'A', word: 'Apple', hindiWord: 'सेब', emoji: '🍎', image: APPLE_IMG, colorClass: 'bg-rose-600 border-rose-300 border-b-rose-900', idleBorder: 'border-rose-500/45' },
  { letter: 'B', word: 'Ball', hindiWord: 'गेंद', emoji: '⚽', colorClass: 'bg-sky-600 border-sky-300 border-b-sky-900', idleBorder: 'border-sky-500/45' },
  { letter: 'C', word: 'Cat', hindiWord: 'बिल्ली', emoji: '🐱', colorClass: 'bg-amber-600 border-amber-300 border-b-amber-900', idleBorder: 'border-amber-500/45' },
  { letter: 'D', word: 'Dog', hindiWord: 'कुत्ता', emoji: '🐶', colorClass: 'bg-emerald-600 border-emerald-300 border-b-emerald-900', idleBorder: 'border-emerald-500/45' },
  { letter: 'E', word: 'Elephant', hindiWord: 'हाथी', emoji: '🐘', colorClass: 'bg-indigo-600 border-indigo-300 border-b-indigo-900', idleBorder: 'border-indigo-500/45' },
  { letter: 'F', word: 'Fish', hindiWord: 'मछली', emoji: '🐟', colorClass: 'bg-cyan-600 border-cyan-300 border-b-cyan-900', idleBorder: 'border-cyan-500/45' },
  { letter: 'G', word: 'Grapes', hindiWord: 'अंगूर', emoji: '🍇', colorClass: 'bg-violet-600 border-violet-300 border-b-violet-900', idleBorder: 'border-violet-500/45' },
  { letter: 'H', word: 'House', hindiWord: 'घर', emoji: '🏠', colorClass: 'bg-orange-600 border-orange-300 border-b-orange-900', idleBorder: 'border-orange-500/45' },
  { letter: 'I', word: 'Ice Cream', hindiWord: 'आइसक्रीम', emoji: '🍦', colorClass: 'bg-pink-600 border-pink-300 border-b-pink-900', idleBorder: 'border-pink-500/45' },
  { letter: 'J', word: 'Jug', hindiWord: 'जग', emoji: '🏺', colorClass: 'bg-teal-600 border-teal-300 border-b-teal-900', idleBorder: 'border-teal-500/45' },
  { letter: 'K', word: 'Kite', hindiWord: 'पतंग', emoji: '🪁', colorClass: 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-900', idleBorder: 'border-fuchsia-500/45' },
  { letter: 'L', word: 'Lion', hindiWord: 'शेर', emoji: '🦁', colorClass: 'bg-yellow-600 border-yellow-300 border-b-yellow-900', idleBorder: 'border-yellow-500/45' },
  { letter: 'M', word: 'Mango', hindiWord: 'आम', emoji: '🥭', image: MANGO_IMG, colorClass: 'bg-amber-600 border-amber-300 border-b-amber-900', idleBorder: 'border-amber-500/45' },
  { letter: 'N', word: 'Nest', hindiWord: 'घोंसला', emoji: '🪺', colorClass: 'bg-lime-600 border-lime-300 border-b-lime-900', idleBorder: 'border-lime-500/45' },
  { letter: 'O', word: 'Orange', hindiWord: 'संतरा', emoji: '🍊', image: ORANGE_IMG, colorClass: 'bg-orange-600 border-orange-300 border-b-orange-900', idleBorder: 'border-orange-500/45' },
  { letter: 'P', word: 'Parrot', hindiWord: 'तोता', emoji: '🦜', colorClass: 'bg-emerald-600 border-emerald-300 border-b-emerald-900', idleBorder: 'border-emerald-500/45' },
  { letter: 'Q', word: 'Queen', hindiWord: 'रानी', emoji: '👑', colorClass: 'bg-purple-600 border-purple-300 border-b-purple-900', idleBorder: 'border-purple-500/45' },
  { letter: 'R', word: 'Rabbit', hindiWord: 'खरगोश', emoji: '🐰', colorClass: 'bg-pink-600 border-pink-300 border-b-pink-900', idleBorder: 'border-pink-500/45' },
  { letter: 'S', word: 'Sun', hindiWord: 'सूरज', emoji: '☀️', colorClass: 'bg-yellow-600 border-yellow-300 border-b-yellow-900', idleBorder: 'border-yellow-500/45' },
  { letter: 'T', word: 'Train', hindiWord: 'रेलगाड़ी', emoji: '🚂', colorClass: 'bg-blue-600 border-blue-300 border-b-blue-900', idleBorder: 'border-blue-500/45' },
  { letter: 'U', word: 'Umbrella', hindiWord: 'छाता', emoji: '☂️', colorClass: 'bg-indigo-600 border-indigo-300 border-b-indigo-900', idleBorder: 'border-indigo-500/45' },
  { letter: 'V', word: 'Van', hindiWord: 'गाड़ी', emoji: '🚐', colorClass: 'bg-cyan-600 border-cyan-300 border-b-cyan-900', idleBorder: 'border-cyan-500/45' },
  { letter: 'W', word: 'Watch', hindiWord: 'घड़ी', emoji: '⌚', colorClass: 'bg-teal-600 border-teal-300 border-b-teal-900', idleBorder: 'border-teal-500/45' },
  { letter: 'X', word: 'Xylophone', hindiWord: 'ज़ाइलोफ़ोन', emoji: '🎵', colorClass: 'bg-violet-600 border-violet-300 border-b-violet-900', idleBorder: 'border-violet-500/45' },
  { letter: 'Y', word: 'Yak', hindiWord: 'याक', emoji: '🐃', colorClass: 'bg-rose-600 border-rose-300 border-b-rose-900', idleBorder: 'border-rose-500/45' },
  { letter: 'Z', word: 'Zebra', hindiWord: 'ज़ेबरा', emoji: '🦓', colorClass: 'bg-slate-600 border-slate-300 border-b-slate-900', idleBorder: 'border-slate-500/45' },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function AbcdScreen() {
  const router = useRouter();
  const { globalLanguage, soundEffectsEnabled, speechEnabled } = useAppStore();
  const [audioLang, setAudioLang] = useState<LanguageCode>(globalLanguage);
  const [mode, setMode] = useState<'LEARN' | 'QUIZ'>('LEARN');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const autoPlayRef = useRef(false);
  const autoPlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quizTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Quiz state
  const [quizSeed, setQuizSeed] = useState(0);
  const quizQuestions = useMemo(() => {
    const picked = shuffle(ABCD_ITEMS).slice(0, 10);
    return picked.map((target) => {
      const distractors = shuffle(ABCD_ITEMS.filter((x) => x.letter !== target.letter)).slice(0, 3);
      return {
        target,
        options: shuffle([target, ...distractors]),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizSeed]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenLetter, setChosenLetter] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [quizPopup, setQuizPopup] = useState<{
    variant: 'HAPPY' | 'SAD';
    title: string;
    subtitle: string;
    badgeText?: string;
  } | null>(null);

  // Spotlight pop + playful floating animations
  const popScale = useRef(new Animated.Value(1)).current;
  const popY = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 750, useNativeDriver: true }),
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
  }, [popScale, popY, selectedIndex, quizIdx]);

  const floatY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const floatRotate = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-4deg', '4deg', '-4deg'],
  });

  const selectedItem = ABCD_ITEMS[selectedIndex];
  const currentQuiz = quizQuestions[quizIdx];

  const speakLetter = useCallback((item: AbcdItem, lang: LanguageCode, onDone?: () => void) => {
    const text =
      lang === 'hi'
        ? `${item.letter} से ${item.word}, मतलब ${item.hindiWord}`
        : `${item.letter} for ${item.word}`;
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

  useEffect(() => {
    if (mode === 'QUIZ' && !quizDone && currentQuiz && speechEnabled) {
      speakText(
        audioLang === 'hi'
          ? `${currentQuiz.target.letter} से क्या होता है?`
          : `${currentQuiz.target.letter} is for what?`,
        audioLang
      );
    }
  }, [audioLang, currentQuiz, mode, quizDone, speechEnabled]);

  const startAutoPlay = () => {
    playClickSound(soundEffectsEnabled);
    if (isAutoPlaying) {
      stopAllTimersAndSpeech();
      return;
    }
    autoPlayRef.current = true;
    setIsAutoPlaying(true);

    const playAt = (idx: number) => {
      if (!autoPlayRef.current || idx >= ABCD_ITEMS.length) {
        autoPlayRef.current = false;
        setIsAutoPlaying(false);
        return;
      }
      setSelectedIndex(idx);
      speakLetter(ABCD_ITEMS[idx], audioLang, () => {
        if (autoPlayRef.current) {
          autoPlayTimerRef.current = setTimeout(() => playAt(idx + 1), 350);
        }
      });
    };

    playAt(selectedIndex);
  };

  const handleStepLetter = (delta: -1 | 1) => {
    stopAllTimersAndSpeech();
    playClickSound(soundEffectsEnabled);
    const nextIdx = (selectedIndex + delta + ABCD_ITEMS.length) % ABCD_ITEMS.length;
    setSelectedIndex(nextIdx);
    speakLetter(ABCD_ITEMS[nextIdx], audioLang);
  };

  const handleSelectQuizOption = (opt: AbcdItem) => {
    if (chosenLetter || !currentQuiz) return;
    playClickSound(soundEffectsEnabled);
    setChosenLetter(opt.letter);
    const isRight = opt.letter === currentQuiz.target.letter;
    if (isRight) {
      playCorrectSound(soundEffectsEnabled);
      setQuizScore((s) => s + 10);
      setStreak((s) => s + 1);
      setQuizPopup({
        variant: 'HAPPY',
        title: audioLang === 'hi' ? 'शाबाश! बिल्कुल सही!' : 'Awesome Job!',
        subtitle:
          audioLang === 'hi'
            ? `${currentQuiz.target.letter} से ${currentQuiz.target.word} (${currentQuiz.target.hindiWord})!`
            : `${currentQuiz.target.letter} is for ${currentQuiz.target.word}!`,
        badgeText: audioLang === 'hi' ? '+10 अंक' : '+10 Points',
      });
    } else {
      playWrongSound(soundEffectsEnabled);
      setStreak(0);
      setQuizPopup({
        variant: 'SAD',
        title: audioLang === 'hi' ? 'ओह! गलत जवाब' : 'Oops! Wrong Pick',
        subtitle:
          audioLang === 'hi'
            ? `सही उत्तर ${currentQuiz.target.letter} से ${currentQuiz.target.word} (${currentQuiz.target.hindiWord}) था।`
            : `${currentQuiz.target.letter} is for ${currentQuiz.target.word}!`,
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
        setChosenLetter(null);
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
              mode === 'LEARN' ? 'bg-fuchsia-600 border-b-2 border-fuchsia-800' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">📖 Learn A–Z</Text>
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
            <Text className="text-white font-black text-xs">🎯 ABCD Quiz</Text>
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
        <ScrollView key="abcd-learn" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Animated Phonics Spotlight Stage */}
          <View className={`rounded-3xl p-4 mb-4 border-2 border-b-4 shadow-lg ${selectedItem.colorClass}`}>
            {/* Top Controls: Letter Badge + Play All / Listen */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="bg-slate-950/35 px-3 py-1 rounded-full flex-row items-center">
                <Sparkles size={12} color="#fde68a" />
                <Text className="text-amber-200 text-[11px] font-black ml-1">
                  {selectedIndex + 1} / {ABCD_ITEMS.length} • Phonics
                </Text>
              </View>

              <View className="flex-row gap-2">
                <Pressable
                  onPress={startAutoPlay}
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
                    speakLetter(selectedItem, audioLang);
                  }}
                  className="bg-amber-400 border-b-2 border-amber-600 px-3.5 py-2 rounded-2xl flex-row items-center active:scale-95"
                >
                  <Volume2 size={15} color="#0f172a" />
                  <Text className="text-slate-950 font-black text-xs ml-1">Listen</Text>
                </Pressable>
              </View>
            </View>

            {/* Center Row: Prev Button + Bouncing Letter & Picture + Next Button */}
            <View className="flex-row items-center justify-between gap-2 mb-3">
              <Pressable
                onPress={() => handleStepLetter(-1)}
                className="w-11 h-11 rounded-2xl bg-slate-950/35 border border-white/25 items-center justify-center active:scale-90"
              >
                <ChevronLeft size={24} color="#ffffff" strokeWidth={3} />
              </Pressable>

              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  speakLetter(selectedItem, audioLang);
                }}
                className="flex-1 bg-white/95 border-2 border-white rounded-3xl py-3 px-4 flex-row items-center justify-center gap-4 shadow"
              >
                <Animated.View
                  style={{ transform: [{ scale: popScale }, { translateY: popY }] }}
                  className="bg-slate-900 rounded-2xl px-4 py-1.5 items-center justify-center"
                >
                  <Text className="text-amber-300 text-5xl font-black leading-[54px]">
                    {selectedItem.letter}
                  </Text>
                </Animated.View>

                <Animated.View
                  style={{
                    transform: [{ translateY: floatY }, { rotate: floatRotate }],
                  }}
                >
                  {selectedItem.image ? (
                    <Image
                      source={selectedItem.image}
                      style={{ width: 82, height: 82, borderRadius: 14 }}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text className="text-7xl">{selectedItem.emoji}</Text>
                  )}
                </Animated.View>
              </Pressable>

              <Pressable
                onPress={() => handleStepLetter(1)}
                className="w-11 h-11 rounded-2xl bg-slate-950/35 border border-white/25 items-center justify-center active:scale-90"
              >
                <ChevronRight size={24} color="#ffffff" strokeWidth={3} />
              </Pressable>
            </View>

            {/* Word & Hindi Meaning Pills */}
            <View className="items-center">
              <Text className="text-white text-2xl font-black text-center">
                {selectedItem.letter} for {selectedItem.word}
              </Text>
              <View className="bg-slate-950/35 px-3.5 py-1 rounded-full mt-1">
                <Text className="text-amber-200 text-xs font-black">
                  🇮🇳 {selectedItem.hindiWord}
                </Text>
              </View>
            </View>
          </View>

          {/* Colorful A-Z Grid */}
          <View className="flex-row flex-wrap justify-between">
            {ABCD_ITEMS.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <Pressable
                  key={item.letter}
                  onPress={() => {
                    stopAllTimersAndSpeech();
                    playClickSound(soundEffectsEnabled);
                    setSelectedIndex(idx);
                    speakLetter(item, audioLang);
                  }}
                  style={{ width: '23.5%' }}
                  className={`mb-2.5 py-2.5 px-1 rounded-2xl border-2 border-b-4 items-center active:scale-95 ${
                    active
                      ? 'bg-fuchsia-600 border-amber-300 border-b-fuchsia-900'
                      : `bg-slate-900 ${item.idleBorder} border-b-slate-800`
                  }`}
                >
                  <Text className="text-white font-black text-lg">{item.letter}</Text>
                  <Text className="text-2xl my-0.5">{item.emoji}</Text>
                  <Text
                    className={`font-bold text-[10px] ${
                      active ? 'text-amber-100' : 'text-slate-300'
                    }`}
                    numberOfLines={1}
                  >
                    {item.word}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : quizDone ? (
        <View key="abcd-quiz-done" className="flex-1 justify-center">
          <View className="bg-slate-900 border-4 border-fuchsia-400 rounded-3xl p-6 items-center shadow-2xl">
            <View className="bg-fuchsia-500/20 border-2 border-fuchsia-300/60 p-4 rounded-3xl">
              <Trophy size={54} color="#fbbf24" />
            </View>
            <Text className="text-2xl mt-3 tracking-widest">
              {quizScore >= 80 ? '⭐⭐⭐' : quizScore >= 50 ? '⭐⭐' : '⭐'}
            </Text>
            <Text className="text-white text-2xl font-black mt-1">ABCD Quiz Complete!</Text>
            <View className="mt-3 bg-emerald-500/20 border border-emerald-400/50 px-5 py-2 rounded-full">
              <Text className="text-emerald-300 text-2xl font-black">{quizScore} / 100</Text>
            </View>
            <View className="w-full gap-3 mt-6">
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setQuizIdx(0);
                  setChosenLetter(null);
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
          <View key="abcd-quiz-active" className="flex-1">
            {/* Quiz HUD */}
            <View className="flex-row justify-between items-center mb-2">
              <View key="quiz-q-pill" className="bg-fuchsia-500/20 border border-fuchsia-400/50 px-3 py-1 rounded-full">
                <Text className="text-fuchsia-200 font-black text-xs">
                  🎯 Q {quizIdx + 1} / {quizQuestions.length}
                </Text>
              </View>
              <View key="quiz-stats-row" className="flex-row items-center gap-2">
                {streak >= 2 ? (
                  <View key="streak-pill" className="bg-orange-500/25 border border-orange-400/60 px-2.5 py-1 rounded-full flex-row items-center">
                    <Flame size={12} color="#fb923c" />
                    <Text className="text-orange-200 font-black text-xs ml-0.5">{streak}x</Text>
                  </View>
                ) : null}
                <View key="score-pill" className="bg-emerald-500/20 border border-emerald-400/50 px-3 py-1 rounded-full flex-row items-center">
                  <Trophy size={12} color="#34d399" />
                  <Text className="text-emerald-300 font-black text-xs ml-1">{quizScore}</Text>
                </View>
              </View>
            </View>

            <View className="h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden mb-4">
              <View style={{ width: `${quizProgressPct}%` }} className="h-full bg-fuchsia-400 rounded-full" />
            </View>

            {/* Bouncing Target Letter Card */}
            <View className="bg-indigo-600 border-2 border-fuchsia-300 border-b-4 border-b-indigo-900 rounded-3xl p-5 mb-4 items-center">
              <Text className="text-amber-200 text-xs font-black uppercase mb-2">
                {audioLang === 'hi' ? 'सही चित्र और शब्द चुनें' : 'Pick the matching picture & word!'}
              </Text>
              <Animated.View
                key="quiz-letter-anim"
                style={{ transform: [{ scale: popScale }, { translateY: popY }] }}
              >
                <View className="bg-slate-950/40 border-2 border-amber-300/60 rounded-3xl px-8 py-2 my-1">
                  <Text className="text-white text-6xl font-black leading-[68px]">
                    {currentQuiz.target.letter}
                  </Text>
                </View>
              </Animated.View>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  speakText(
                    audioLang === 'hi'
                      ? `${currentQuiz.target.letter} से क्या होता है?`
                      : `${currentQuiz.target.letter} is for what?`,
                    audioLang
                  );
                }}
                className="bg-amber-400 border-b-2 border-amber-600 px-4 py-2 rounded-full flex-row items-center mt-2.5 active:scale-95"
              >
                <Volume2 size={15} color="#0f172a" />
                <Text className="text-slate-950 text-xs font-black ml-1.5">Listen</Text>
              </Pressable>
            </View>

            {/* 2x2 Picture & Word Option Cards */}
            <View className="flex-row flex-wrap justify-between">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt.letter === currentQuiz.target.letter;
                const isChosen = chosenLetter === opt.letter;
                let style = 'bg-slate-900 border-fuchsia-500/40 border-b-slate-800';
                if (chosenLetter) {
                  if (isCorrect) style = 'bg-emerald-600 border-emerald-300 border-b-emerald-800';
                  else if (isChosen) style = 'bg-rose-600 border-rose-300 border-b-rose-800';
                }
                return (
                  <Pressable
                    key={opt.letter}
                    disabled={!!chosenLetter}
                    onPress={() => handleSelectQuizOption(opt)}
                    style={{ width: '48.5%' }}
                    className={`mb-3.5 py-4 px-3 rounded-3xl border-2 border-b-4 items-center active:scale-95 ${style}`}
                  >
                    <View className="bg-white/95 rounded-2xl p-2 mb-2">
                      {opt.image ? (
                        <Image
                          source={opt.image}
                          style={{ width: 52, height: 52, borderRadius: 10 }}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text className="text-4xl">{opt.emoji}</Text>
                      )}
                    </View>
                    <Text className="text-white font-black text-base">{opt.word}</Text>
                    <Text className="text-slate-200 text-xs font-bold">{opt.hindiWord}</Text>
                    {chosenLetter && isCorrect && (
                      <CheckCircle2 key="opt-ok" size={16} color="#ffffff" style={{ marginTop: 4 }} />
                    )}
                    {chosenLetter && isChosen && !isCorrect && (
                      <XCircle key="opt-err" size={16} color="#ffffff" style={{ marginTop: 4 }} />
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
