import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Grid,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react-native';
import type {
  MathGameType,
  MathLevelConfigPayload,
  MathQuestion,
  OperationType,
  StarRating,
} from '../../../shared/contracts';
import { generateDynamicLevelQuestionBatch } from '../../../shared/mathLevelGenerator';
import {
  calculateLevelStars,
  getTotalLevelsForGame,
  resolveMathLevelConfig,
} from '../../../shared/mathLevelPresets';
import { CartoonBoardFace, type BoardFaceMood } from '../../components/CartoonBoardFace';
import { LeaveGameModal } from '../../components/LeaveGameModal';
import { StarRatingRow } from '../../components/StarRatingRow';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakQuestion,
  stopSpeech,
} from '../../utils/soundEffects';

type AnswerState = 'IDLE' | 'CORRECT' | 'WRONG' | 'NOT_GIVEN';

const CHALK_FONT = Platform.OS === 'ios' ? 'Chalkduster' : 'casual';
const CHALK_WEIGHT: '700' = '700';
const DISPLAY_FONT = Platform.OS === 'ios' ? 'AvenirNext-Heavy' : 'sans-serif-condensed';

const OP_LOGOS: Record<
  OperationType,
  { symbol: string; label: string; badgeClass: string; textClass: string }
> = {
  ADD: { symbol: '+', label: 'Addition', badgeClass: 'bg-emerald-500/20 border-emerald-400/60', textClass: 'text-emerald-300' },
  SUB: { symbol: '−', label: 'Subtract', badgeClass: 'bg-rose-500/20 border-rose-400/60', textClass: 'text-rose-300' },
  MUL: { symbol: '×', label: 'Multiply', badgeClass: 'bg-amber-500/20 border-amber-400/60', textClass: 'text-amber-300' },
  DIV: { symbol: '÷', label: 'Divide', badgeClass: 'bg-violet-500/20 border-violet-400/60', textClass: 'text-violet-300' },
  SQUARE: { symbol: 'n²', label: 'Square', badgeClass: 'bg-indigo-500/20 border-indigo-400/60', textClass: 'text-indigo-300' },
  SQRT: { symbol: '√', label: 'Root', badgeClass: 'bg-cyan-500/20 border-cyan-400/60', textClass: 'text-cyan-300' },
  BODMAS: { symbol: '( )', label: 'BODMAS', badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60', textClass: 'text-fuchsia-300' },
  MIXED: { symbol: '★', label: 'All Together', badgeClass: 'bg-sky-500/20 border-sky-400/60', textClass: 'text-sky-300' },
};

const OPTION_BADGES = [
  { letter: 'A', bg: 'bg-sky-500/25 border-sky-400/50', text: 'text-sky-200' },
  { letter: 'B', bg: 'bg-violet-500/25 border-violet-400/50', text: 'text-violet-200' },
  { letter: 'C', bg: 'bg-amber-500/25 border-amber-400/50', text: 'text-amber-200' },
  { letter: 'D', bg: 'bg-emerald-500/25 border-emerald-400/50', text: 'text-emerald-200' },
];

export default function GamePlayScreen() {
  const params = useLocalSearchParams<{
    operation?: string;
    level?: string;
    timer?: string;
    daily?: string;
  }>();
  const key = `${params.operation || 'ADD'}_${params.level || '1'}_${params.daily || '0'}`;
  return <GamePlayInner key={key} params={params} />;
}

function GamePlayInner({
  params,
}: {
  params: {
    operation?: string;
    level?: string;
    timer?: string;
    daily?: string;
  };
}) {
  const router = useRouter();
  const navigation = useNavigation();
  const { t } = useTranslation();

  const {
    globalLanguage,
    soundEffectsEnabled,
    speechEnabled,
    mathLevelConfigs,
    loadMathLevelConfigs,
    finishMathLevelRound,
    completeDailyMath,
  } = useAppStore();

  const isDailyChallenge = params.daily === '1';
  const operation = ((params.operation as MathGameType) || 'ADD') as MathGameType;
  const level = Math.max(1, Math.min(100, Math.round(Number(params.level) || 1)));
  const timerEnabled = params.timer !== '0';
  const lang = globalLanguage;

  const [roundSeed, setRoundSeed] = useState(0);
  const [isPreparing, setIsPreparing] = useState(true);
  const [questions, setQuestions] = useState<MathQuestion[]>([]);
  const [preparedConfig, setPreparedConfig] = useState<MathLevelConfigPayload>(() =>
    resolveMathLevelConfig(mathLevelConfigs, operation, level)
  );

  const activeConfig = preparedConfig;

  const totalLevelsForGame = useMemo(
    () => getTotalLevelsForGame(mathLevelConfigs, operation),
    [mathLevelConfigs, operation]
  );

  const totalQuestions = isDailyChallenge ? 5 : activeConfig.questionsPerLevel || 10;
  const maxTime = activeConfig.timeLimitSeconds || 20;

  const [index, setIndex] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>('IDLE');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(maxTime);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsPreparing(true);

    loadMathLevelConfigs()
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        const latestConfigs = useAppStore.getState().mathLevelConfigs;
        const cfg = resolveMathLevelConfig(latestConfigs, operation, level);
        const qCount = isDailyChallenge ? 5 : cfg.questionsPerLevel || 10;
        const generated = generateDynamicLevelQuestionBatch(
          operation,
          level,
          latestConfigs,
          qCount
        );
        setPreparedConfig(cfg);
        setQuestions(generated);
        setTimeLeft(cfg.timeLimitSeconds || 20);
        setIsPreparing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [operation, level, isDailyChallenge, loadMathLevelConfigs, roundSeed]);

  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [notGivenCount, setNotGivenCount] = useState(0);
  const [marksEarned, setMarksEarned] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [savedStars, setSavedStars] = useState<0 | StarRating>(0);
  const [savedCompleted, setSavedCompleted] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const allowExitRef = useRef(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countsRef = useRef({ correct: 0, wrong: 0, notGiven: 0, marks: 0 });

  const moveAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(moveAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(moveAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [moveAnim]);

  const iconTranslateY = moveAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const iconRotate = moveAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-6deg', '6deg', '-6deg'],
  });

  const currentQuestion = questions[index];
  const opLogo = OP_LOGOS[operation] ?? OP_LOGOS.ADD;

  useEffect(() => {
    if (roundDone) return;

    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      setExitModalOpen(true);
      return true;
    });

    const unsubNav = (
      navigation as unknown as {
        addListener: (event: string, cb: (e: { preventDefault: () => void }) => void) => () => void;
      }
    ).addListener('beforeRemove', (e) => {
      if (allowExitRef.current || roundDone) return;
      e.preventDefault();
      setExitModalOpen(true);
    });

    return () => {
      backSub.remove();
      unsubNav();
    };
  }, [navigation, roundDone]);

  useEffect(() => {
    if (!isPreparing && !roundDone && !exitModalOpen && currentQuestion && speechEnabled) {
      speakQuestion(currentQuestion.prompt[lang], currentQuestion.expression, lang, true);
    }
    return () => {
      stopSpeech();
    };
  }, [currentQuestion, exitModalOpen, isPreparing, lang, roundDone, speechEnabled]);

  const finalizeRound = useCallback(
    async (nextCorrect: number, nextWrong: number, nextNotGiven: number, nextMarks: number) => {
      const accuracyPct =
        totalQuestions > 0 ? Math.round((nextCorrect / totalQuestions) * 100) : 0;
      const fallbackRating = calculateLevelStars(accuracyPct, activeConfig.passAccuracyPct);
      setSavedStars(fallbackRating.starsEarned);
      setSavedCompleted(fallbackRating.completed);
      setRoundDone(true);

      const saved = await finishMathLevelRound({
        gameType: operation,
        level,
        timerEnabled,
        totalQuestions,
        correctCount: nextCorrect,
        wrongCount: nextWrong,
        notGivenCount: nextNotGiven,
        marksEarned: nextMarks,
        passAccuracyPct: activeConfig.passAccuracyPct,
      });

      if (saved) {
        setSavedStars(saved.starsEarned);
        setSavedCompleted(saved.completed);
      }

      if (isDailyChallenge) {
        await completeDailyMath();
      }
    },
    [
      activeConfig.passAccuracyPct,
      completeDailyMath,
      finishMathLevelRound,
      isDailyChallenge,
      level,
      operation,
      timerEnabled,
      totalQuestions,
    ]
  );

  const advanceNext = useCallback(
    (nextCorrect: number, nextWrong: number, nextNotGiven: number, nextMarks: number) => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      const delay = 1050;
      advanceTimerRef.current = setTimeout(async () => {
        if (index + 1 >= totalQuestions) {
          await finalizeRound(nextCorrect, nextWrong, nextNotGiven, nextMarks);
        } else {
          setIndex((i) => i + 1);
          setAnswerState('IDLE');
          setSelectedIdx(null);
          setTimeLeft(maxTime);
        }
      }, delay);
    },
    [finalizeRound, index, maxTime, totalQuestions]
  );

  useEffect(() => {
    if (isPreparing || !timerEnabled || answerState !== 'IDLE' || roundDone || exitModalOpen) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const next = Number((prev - 0.1).toFixed(1));
        if (next <= 0) {
          clearInterval(interval);
          setAnswerState('NOT_GIVEN');
          setStreak(0);
          stopSpeech();
          playWrongSound(soundEffectsEnabled);
          countsRef.current.notGiven += 1;
          setNotGivenCount(countsRef.current.notGiven);

          if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
          advanceTimerRef.current = setTimeout(async () => {
            if (index + 1 >= totalQuestions) {
              await finalizeRound(
                countsRef.current.correct,
                countsRef.current.wrong,
                countsRef.current.notGiven,
                countsRef.current.marks
              );
            } else {
              setIndex((i) => i + 1);
              setAnswerState('IDLE');
              setSelectedIdx(null);
              setTimeLeft(maxTime);
            }
          }, 1350);

          return 0;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [
    answerState,
    exitModalOpen,
    finalizeRound,
    index,
    isPreparing,
    maxTime,
    roundDone,
    soundEffectsEnabled,
    timerEnabled,
    totalQuestions,
  ]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      stopSpeech();
    };
  }, []);

  const handleSelectOption = (optIdx: number) => {
    if (answerState !== 'IDLE' || !currentQuestion) return;
    stopSpeech();
    playClickSound(soundEffectsEnabled);
    setSelectedIdx(optIdx);

    if (optIdx === currentQuestion.correctIndex) {
      const earned = timerEnabled ? 12 : 10;
      setAnswerState('CORRECT');
      setStreak((s) => s + 1);
      playCorrectSound(soundEffectsEnabled);
      countsRef.current.correct += 1;
      countsRef.current.marks += earned;
      setCorrectCount(countsRef.current.correct);
      setMarksEarned(countsRef.current.marks);
    } else {
      setAnswerState('WRONG');
      setStreak(0);
      playWrongSound(soundEffectsEnabled);
      countsRef.current.wrong += 1;
      setWrongCount(countsRef.current.wrong);
    }

    advanceNext(
      countsRef.current.correct,
      countsRef.current.wrong,
      countsRef.current.notGiven,
      countsRef.current.marks
    );
  };

  const resetRoundState = () => {
    countsRef.current = { correct: 0, wrong: 0, notGiven: 0, marks: 0 };
    setIsPreparing(true);
    setCorrectCount(0);
    setWrongCount(0);
    setNotGivenCount(0);
    setMarksEarned(0);
    setStreak(0);
    setIndex(0);
    setAnswerState('IDLE');
    setSelectedIdx(null);
    setTimeLeft(maxTime);
    setSavedStars(0);
    setSavedCompleted(false);
    setRoundDone(false);
    setRoundSeed((s) => s + 1);
  };

  const handlePlayAgain = () => {
    playClickSound(soundEffectsEnabled);
    resetRoundState();
  };

  const handleNextLevel = () => {
    playClickSound(soundEffectsEnabled);
    allowExitRef.current = true;
    const nextLvl = Math.min(totalLevelsForGame, level + 1);
    router.replace({
      pathname: '/game/play',
      params: {
        operation,
        level: String(nextLvl),
        timer: timerEnabled ? '1' : '0',
      },
    });
  };

  const handleOpenLevels = () => {
    playClickSound(soundEffectsEnabled);
    allowExitRef.current = true;
    router.replace({
      pathname: '/game/levels',
      params: { gameType: operation },
    });
  };

  const handleGoHomeConfirmed = () => {
    playClickSound(soundEffectsEnabled);
    stopSpeech();
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    allowExitRef.current = true;
    setExitModalOpen(false);
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace('/');
    }
  };

  const handleExitToPreviousScreen = () => {
    playClickSound(soundEffectsEnabled);
    stopSpeech();
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    allowExitRef.current = true;
    setExitModalOpen(false);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(isDailyChallenge ? '/' : `/game/levels?gameType=${operation}`);
    }
  };

  if (roundDone) {
    const accuracy = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
    const hasNextLevel = !isDailyChallenge && savedCompleted && level < totalLevelsForGame;
    const headline =
      savedStars >= 2.5
        ? 'Awesome Champion!'
        : savedStars >= 1.5
          ? 'Great Effort!'
          : savedCompleted
            ? 'Level Cleared!'
            : 'Keep Practicing!';

    return (
      <SafeAreaView
        key="math-round-done"
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 px-5 justify-center"
      >
        <View className="bg-slate-900 border-4 border-amber-400 rounded-3xl p-6 items-center shadow-2xl">
          <View className="bg-amber-400/20 border-2 border-amber-300/60 p-4 rounded-3xl mb-3">
            <Animated.View style={{ transform: [{ translateY: iconTranslateY }] }}>
              <Trophy size={50} color="#fbbf24" />
            </Animated.View>
          </View>

          <StarRatingRow stars={savedStars} size={30} gap={8} />
          <Text className="text-amber-300 text-xs font-black mt-1.5">
            {savedStars > 0
              ? `${savedStars} / 3 Stars Earned`
              : `Score ≥ ${activeConfig.passAccuracyPct}% to earn 1★ & unlock Level ${level + 1}`}
          </Text>

          <Text className="text-white text-2xl font-black mt-2 text-center">{headline}</Text>
          <Text className="text-slate-400 text-xs font-bold mt-0.5 text-center">
            {isDailyChallenge
              ? t('roundComplete')
              : `${opLogo.label} • Level ${level} (${activeConfig.label})`}
          </Text>

          <View className="mt-3 bg-sky-500/20 border border-sky-400/50 px-5 py-2 rounded-full flex-row items-center">
            <Sparkles size={16} color="#38bdf8" />
            <Text
              style={{ fontFamily: DISPLAY_FONT }}
              className="text-sky-300 text-2xl font-black ml-1.5"
            >
              +{marksEarned} Marks
            </Text>
          </View>

          <View className="flex-row w-full gap-2 mt-5">
            <View className="flex-1 bg-emerald-950/70 border border-emerald-500/40 rounded-2xl py-3 items-center">
              <Text className="text-emerald-400 text-xl font-black">{correctCount}</Text>
              <Text className="text-emerald-200 text-[10px] font-bold">{t('correctCount')}</Text>
            </View>
            <View className="flex-1 bg-rose-950/70 border border-rose-500/40 rounded-2xl py-3 items-center">
              <Text className="text-rose-400 text-xl font-black">{wrongCount + notGivenCount}</Text>
              <Text className="text-rose-200 text-[10px] font-bold">Wrong / Skip</Text>
            </View>
            <View className="flex-1 bg-amber-950/70 border border-amber-500/40 rounded-2xl py-3 items-center">
              <Text className="text-amber-300 text-xl font-black">{accuracy}%</Text>
              <Text className="text-amber-200 text-[10px] font-bold">Accuracy</Text>
            </View>
          </View>

          <View className="w-full gap-2.5 mt-6">
            {hasNextLevel && (
              <Pressable
                onPress={handleNextLevel}
                className="bg-emerald-500 border-b-4 border-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
              >
                <Text className="text-white font-black text-base mr-2">
                  Next: Level {level + 1}
                </Text>
                <ArrowRight size={18} color="#fff" />
              </Pressable>
            )}

            <Pressable
              onPress={handlePlayAgain}
              className={`${
                hasNextLevel ? 'bg-sky-600 border-sky-800' : 'bg-emerald-500 border-emerald-700'
              } border-b-4 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90`}
            >
              <RotateCcw size={18} color="#fff" />
              <Text className="text-white font-black text-base ml-2">{t('playAgain')}</Text>
            </Pressable>

            {!isDailyChallenge && (
              <Pressable
                onPress={handleOpenLevels}
                className="bg-indigo-600 border-b-4 border-indigo-800 py-3 rounded-2xl flex-row items-center justify-center active:opacity-90"
              >
                <Grid size={17} color="#fff" />
                <Text className="text-white font-black text-sm ml-2">All Levels (1–100)</Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleGoHomeConfirmed}
              className="bg-slate-800 border-b-4 border-slate-950 py-3 rounded-2xl flex-row items-center justify-center active:opacity-90"
            >
              <Home size={18} color="#cbd5e1" />
              <Text className="text-slate-200 font-black text-sm ml-2">{t('backHome')}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (isPreparing || !currentQuestion) {
    return (
      <SafeAreaView
        key="math-round-loading"
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 px-6 justify-center items-center"
      >
        <View className="w-full max-w-sm bg-slate-900 border-2 border-indigo-400/50 rounded-3xl p-7 items-center shadow-2xl">
          <Animated.View
            style={{ transform: [{ translateY: iconTranslateY }] }}
            className={`w-16 h-16 rounded-2xl border-2 items-center justify-center mb-4 ${opLogo.badgeClass}`}
          >
            <Text className={`text-3xl font-black ${opLogo.textClass}`}>{opLogo.symbol}</Text>
          </Animated.View>

          <ActivityIndicator size="large" color="#38bdf8" />

          <Text className="text-white text-lg font-black mt-4 text-center">
            {lang === 'hi'
              ? `${opLogo.label} • स्तर ${level} तैयार हो रहा है...`
              : `Preparing ${opLogo.label} • Level ${level}`}
          </Text>
          <Text className="text-slate-400 text-xs font-semibold mt-1.5 text-center leading-5">
            {lang === 'hi'
              ? 'नए नियम और प्रश्न लोड हो रहे हैं...'
              : 'Loading latest rules, numbers & options...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const progressPct = Math.round(((index + 1) / totalQuestions) * 100);
  const timerUrgent = timeLeft <= 5;
  const timerWarn = timeLeft > 5 && timeLeft <= 10;
  const faceMood: BoardFaceMood =
    answerState === 'CORRECT'
      ? 'HAPPY'
      : answerState === 'WRONG' || answerState === 'NOT_GIVEN'
        ? 'SAD'
        : 'THINKING';
  const faceCaption =
    faceMood === 'HAPPY'
      ? lang === 'hi'
        ? 'शाबाश!'
        : 'Yay!'
      : faceMood === 'SAD'
        ? answerState === 'NOT_GIVEN'
          ? lang === 'hi'
            ? 'समय!'
            : 'Time!'
          : lang === 'hi'
            ? 'ओह!'
            : 'Oops!'
        : lang === 'hi'
          ? 'सोचें...'
          : 'Hmm...';

  return (
    <SafeAreaView
      key="math-round-active"
      edges={['bottom', 'left', 'right']}
      className="flex-1 bg-slate-950"
    >
      <ScrollView className="flex-1 px-4 pt-2" contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Arcade HUD Header */}
        <View className="flex-row items-center justify-between gap-2 mb-2.5">
          <View key="math-op-pill" className={`flex-row items-center px-3 py-1.5 rounded-2xl border ${opLogo.badgeClass}`}>
            <Animated.Text
              style={{ transform: [{ translateY: iconTranslateY }, { rotate: iconRotate }] }}
              className={`font-black text-base mr-1.5 ${opLogo.textClass}`}
            >
              {opLogo.symbol}
            </Animated.Text>
            <Text className="text-white font-black text-xs">{opLogo.label}</Text>
          </View>

          <View key="math-hud-stats" className="flex-row items-center gap-1.5">
            {streak >= 2 ? (
              <View key="math-streak-pill" className="bg-orange-500/25 border border-orange-400/60 px-2.5 py-1 rounded-full flex-row items-center">
                <Flame size={12} color="#fb923c" />
                <Text className="text-orange-200 font-black text-[11px] ml-0.5">{streak}x</Text>
              </View>
            ) : null}

            <View key="math-score-pill" className="bg-amber-400/20 border border-amber-400/50 px-2.5 py-1 rounded-full flex-row items-center">
              <Trophy size={12} color="#fbbf24" />
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-amber-200 font-black text-xs ml-1"
              >
                {marksEarned}
              </Text>
            </View>

            {timerEnabled ? (
              <View
                key="math-timer-pill"
                className={`flex-row items-center px-3 py-1 rounded-full border ${
                  timerUrgent
                    ? 'bg-rose-950 border-rose-400'
                    : timerWarn
                      ? 'bg-amber-950 border-amber-400'
                      : 'bg-sky-950 border-sky-400/60'
                }`}
              >
                <Clock
                  size={13}
                  color={timerUrgent ? '#fb7185' : timerWarn ? '#fbbf24' : '#38bdf8'}
                />
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`font-black text-xs ml-1 ${
                    timerUrgent
                      ? 'text-rose-300'
                      : timerWarn
                        ? 'text-amber-300'
                        : 'text-sky-300'
                  }`}
                >
                  {timeLeft.toFixed(1)}s
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Progress Bar */}
        <View className="mb-3.5">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-slate-300 font-extrabold text-[11px]">
              {t('questionProgress', { current: index + 1, total: totalQuestions })}
            </Text>
            <Text className="text-sky-300 font-black text-[11px]">
              {isDailyChallenge ? `⚡ Daily 5 • Level ${level}` : `Level ${level} / ${totalLevelsForGame}`}
            </Text>
          </View>
          <View className="h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
            <View
              style={{ width: `${progressPct}%` }}
              className="h-full bg-sky-400 rounded-full"
            />
          </View>
        </View>

        {/* Wooden-Framed School Blackboard Question Card */}
        <View
          style={{
            backgroundColor: '#14452f',
            borderColor: '#925b28',
            borderWidth: 8,
            borderRadius: 24,
            padding: 16,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOpacity: 0.45,
            shadowRadius: 10,
            elevation: 8,
          }}
        >
          <View className="flex-row items-center justify-between gap-2 mb-3">
            <View className="bg-black/30 px-3 py-1 rounded-full flex-1">
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: CHALK_FONT,
                  fontWeight: CHALK_WEIGHT,
                  fontSize: 12,
                  color: '#fde68a',
                }}
                className="tracking-wider"
              >
                ✏️ L{level} • {activeConfig.label}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                speakQuestion(currentQuestion.prompt[lang], currentQuestion.expression, lang, true);
              }}
              className="flex-row items-center bg-white/15 border border-white/25 px-3 py-1.5 rounded-full active:opacity-80 shrink-0"
            >
              <Volume2 size={15} color="#fef9c3" />
              <Text
                style={{
                  fontFamily: CHALK_FONT,
                  fontWeight: CHALK_WEIGHT,
                  fontSize: 13,
                  color: '#fef9c3',
                }}
                className="ml-1.5"
              >
                {t('tapToListen')}
              </Text>
            </Pressable>
          </View>

          <View className="flex-row items-center gap-2.5">
            <View className="bg-black/20 border border-white/15 rounded-2xl px-1 py-1.5 items-center justify-center shrink-0">
              <CartoonBoardFace mood={faceMood} caption={faceCaption} />
            </View>

            <View className="flex-1 min-w-0 justify-center items-center px-1">
              <Text
                style={{
                  width: '100%',
                  fontFamily: CHALK_FONT,
                  fontWeight: CHALK_WEIGHT,
                  fontSize: 19,
                  lineHeight: 26,
                  color: '#fef08a',
                  textShadowColor: 'rgba(254, 240, 138, 0.5)',
                  textShadowOffset: { width: 0.8, height: 0.8 },
                  textShadowRadius: 1.5,
                }}
                className="text-center mb-1.5"
              >
                {currentQuestion.prompt[lang]}
              </Text>

              {(() => {
                const expr = currentQuestion.expression.trim();
                const exprLen = expr.length;
                const exprFontSize =
                  exprLen <= 6 ? 40 : exprLen <= 10 ? 32 : exprLen <= 15 ? 25 : 21;
                const exprLineHeight = exprFontSize + 8;
                return (
                  <View style={{ width: '100%', transform: [{ rotate: '-1deg' }] }}>
                    <Text
                      numberOfLines={exprLen <= 15 ? 1 : 2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.52}
                      style={{
                        width: '100%',
                        fontFamily: CHALK_FONT,
                        fontWeight: CHALK_WEIGHT,
                        fontSize: exprFontSize,
                        lineHeight: exprLineHeight,
                        color: '#fefce8',
                        textShadowColor: 'rgba(255, 255, 255, 0.55)',
                        textShadowOffset: { width: 1, height: 1 },
                        textShadowRadius: 2,
                      }}
                      className="text-center py-1"
                    >
                      {expr}
                    </Text>
                    <View className="items-center -mt-1">
                      <Svg width={130} height={10} viewBox="0 0 130 10">
                        <Path
                          d="M4 6 Q 38 2, 68 5 T 126 4"
                          stroke="rgba(254, 249, 195, 0.65)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </Svg>
                    </View>
                  </View>
                );
              })()}
            </View>
          </View>

          <View className="mt-3 pt-2 border-t border-white/15 flex-row justify-end items-center gap-2">
            <View className="w-8 h-1.5 rounded-full bg-white/85" />
            <View className="w-6 h-1.5 rounded-full bg-amber-300/85" />
            <View className="w-5 h-1.5 rounded-full bg-sky-300/85" />
          </View>
        </View>

        {/* Four 3D 2x2 Answer Cards */}
        <View className="flex-row flex-wrap justify-between mb-3">
          {currentQuestion.options.map((opt, idx) => {
            const isCorrectOption = idx === currentQuestion.correctIndex;
            const isChosen = idx === selectedIdx;
            const badge = OPTION_BADGES[idx] ?? OPTION_BADGES[0];

            let cardStyle = 'bg-slate-900 border-sky-500/40 border-b-slate-800';
            if (answerState === 'CORRECT' && isChosen) {
              cardStyle = 'bg-emerald-600 border-emerald-300 border-b-emerald-800';
            } else if (answerState === 'WRONG') {
              if (isChosen) cardStyle = 'bg-rose-600 border-rose-300 border-b-rose-800';
              else if (isCorrectOption)
                cardStyle = 'bg-emerald-700 border-emerald-300 border-b-emerald-900';
            } else if (answerState === 'NOT_GIVEN' && isCorrectOption) {
              cardStyle = 'bg-amber-600 border-amber-300 border-b-amber-800';
            }

            return (
              <Pressable
                key={idx}
                disabled={answerState !== 'IDLE'}
                onPress={() => handleSelectOption(idx)}
                style={{ width: '48.5%' }}
                className={`mb-3 py-5 px-3 rounded-3xl border-2 border-b-4 items-center justify-center active:scale-[0.97] ${cardStyle}`}
              >
                <View className="w-full flex-row items-center justify-between mb-1">
                  <View className={`px-2 py-0.5 rounded-lg border ${badge.bg}`}>
                    <Text className={`text-[10px] font-black ${badge.text}`}>{badge.letter}</Text>
                  </View>
                  {answerState !== 'IDLE' && isCorrectOption && (
                    <View className="bg-white/25 p-1 rounded-full">
                      <Check size={12} color="#ffffff" strokeWidth={3} />
                    </View>
                  )}
                  {answerState === 'WRONG' && isChosen && !isCorrectOption && (
                    <View className="bg-white/25 p-1 rounded-full">
                      <X size={12} color="#ffffff" strokeWidth={3} />
                    </View>
                  )}
                </View>

                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.55}
                  style={{
                    width: '100%',
                    fontFamily: CHALK_FONT,
                    fontWeight: CHALK_WEIGHT,
                    fontSize: String(opt).length > 6 ? 24 : 30,
                    lineHeight: 36,
                    textShadowColor: 'rgba(255, 255, 255, 0.45)',
                    textShadowOffset: { width: 0.8, height: 0.8 },
                    textShadowRadius: 1.5,
                  }}
                  className="text-white text-center py-1"
                >
                  {String(opt)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {answerState !== 'IDLE' && (
          <View
            className={`px-4 py-3 rounded-2xl border-2 flex-row items-center ${
              answerState === 'CORRECT'
                ? 'bg-emerald-950/95 border-emerald-400'
                : answerState === 'NOT_GIVEN'
                  ? 'bg-amber-950/95 border-amber-400'
                  : 'bg-rose-950/95 border-rose-400'
            }`}
          >
            <Text className="text-2xl mr-3">
              {answerState === 'CORRECT' ? '😊' : answerState === 'NOT_GIVEN' ? '⏰' : '😢'}
            </Text>
            <View className="flex-1">
              <Text className="text-white font-black text-sm">
                {answerState === 'CORRECT'
                  ? `🎉 ${t('correctFeedback', { marks: timerEnabled ? 12 : 10 })}`
                  : answerState === 'NOT_GIVEN'
                    ? `⏰ ${t('timeUpFeedback')}`
                    : `💪 ${t('wrongFeedback', { answer: String(currentQuestion.correctAnswer) })}`}
              </Text>
              <Text className="text-slate-200 text-xs mt-0.5 leading-4">
                {currentQuestion.explanation[lang]}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      <LeaveGameModal
        visible={exitModalOpen}
        accent="sky"
        soundEffectsEnabled={soundEffectsEnabled}
        currentQuestion={index + 1}
        totalQuestions={totalQuestions}
        marksEarned={marksEarned}
        confirmIcon="back"
        confirmText={t('goBackGames')}
        onResume={() => setExitModalOpen(false)}
        onGoHome={handleExitToPreviousScreen}
      />
    </SafeAreaView>
  );
}
