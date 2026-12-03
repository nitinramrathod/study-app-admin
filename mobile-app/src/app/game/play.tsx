import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
  Check,
  Clock,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react-native';
import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type OperationType,
} from '../../../shared/contracts';
import { CartoonBoardFace, type BoardFaceMood } from '../../components/CartoonBoardFace';
import { LeaveGameModal } from '../../components/LeaveGameModal';
import { generateQuestionBatch } from '../../engine/questionGenerator';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakQuestion,
  stopSpeech,
} from '../../utils/soundEffects';

type AnswerState = 'IDLE' | 'CORRECT' | 'WRONG' | 'NOT_GIVEN';

const TOTAL_QUESTIONS = 10;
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
  SQRT: { symbol: '√', label: 'Root', badgeClass: 'bg-cyan-500/20 border-cyan-400/60', textClass: 'text-cyan-300' },
  BODMAS: { symbol: '( )', label: 'BODMAS', badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60', textClass: 'text-fuchsia-300' },
  MIXED: { symbol: '★', label: 'All-Star', badgeClass: 'bg-sky-500/20 border-sky-400/60', textClass: 'text-sky-300' },
};

const OPTION_BADGES = [
  { letter: 'A', bg: 'bg-sky-500/25 border-sky-400/50', text: 'text-sky-200' },
  { letter: 'B', bg: 'bg-violet-500/25 border-violet-400/50', text: 'text-violet-200' },
  { letter: 'C', bg: 'bg-amber-500/25 border-amber-400/50', text: 'text-amber-200' },
  { letter: 'D', bg: 'bg-emerald-500/25 border-emerald-400/50', text: 'text-emerald-200' },
];

export default function GamePlayScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    operation?: string;
    level?: string;
    timer?: string;
    daily?: string;
  }>();

  const {
    activeProfile,
    globalLanguage,
    soundEffectsEnabled,
    speechEnabled,
    finishGameRound,
    completeDailyMath,
  } = useAppStore();

  const isDailyChallenge = params.daily === '1';
  const totalQuestions = isDailyChallenge ? 5 : TOTAL_QUESTIONS;
  const operation = (params.operation as OperationType) || 'MIXED';
  const level = (Number(params.level) || 1) as DifficultyLevel;
  const timerEnabled = params.timer !== '0';
  const standard = activeProfile?.standard ?? 5;
  const lang = globalLanguage;
  const maxTime = LEVEL_TIMER_SECONDS[level];

  const [roundSeed, setRoundSeed] = useState(0);
  const questions = useMemo(
    () => generateQuestionBatch(standard, level, operation, totalQuestions),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [standard, level, operation, totalQuestions, roundSeed]
  );

  const [index, setIndex] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>('IDLE');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(maxTime);
  const [streak, setStreak] = useState(0);

  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [notGivenCount, setNotGivenCount] = useState(0);
  const [marksEarned, setMarksEarned] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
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
  const iconRotate = moveAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-6deg', '6deg', '-6deg'] });

  const currentQuestion = questions[index];
  const opLogo = OP_LOGOS[operation] ?? OP_LOGOS.MIXED;

  useEffect(() => {
    if (roundDone) return;

    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      setExitModalOpen(true);
      return true;
    });

    const unsubNav = (navigation as unknown as {
      addListener: (event: string, cb: (e: { preventDefault: () => void }) => void) => () => void;
    }).addListener('beforeRemove', (e) => {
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
    if (!roundDone && !exitModalOpen && currentQuestion && speechEnabled) {
      speakQuestion(currentQuestion.prompt[lang], currentQuestion.expression, lang, true);
    }
    return () => {
      stopSpeech();
    };
  }, [currentQuestion, exitModalOpen, lang, roundDone, speechEnabled]);

  const advanceNext = useCallback(
    (nextCorrect: number, nextWrong: number, nextNotGiven: number, nextMarks: number) => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      const delay = 1050;
      advanceTimerRef.current = setTimeout(async () => {
        if (index + 1 >= totalQuestions) {
          setRoundDone(true);
          await finishGameRound({
            operation,
            level,
            timerEnabled,
            totalQuestions,
            correctCount: nextCorrect,
            wrongCount: nextWrong,
            notGivenCount: nextNotGiven,
            marksEarned: nextMarks,
          });
          if (isDailyChallenge) {
            await completeDailyMath();
          }
        } else {
          setIndex((i) => i + 1);
          setAnswerState('IDLE');
          setSelectedIdx(null);
          setTimeLeft(maxTime);
        }
      }, delay);
    },
    [
      completeDailyMath,
      finishGameRound,
      index,
      isDailyChallenge,
      level,
      maxTime,
      operation,
      timerEnabled,
      totalQuestions,
    ]
  );

  useEffect(() => {
    if (!timerEnabled || answerState !== 'IDLE' || roundDone || exitModalOpen) return;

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
              setRoundDone(true);
              await finishGameRound({
                operation,
                level,
                timerEnabled,
                totalQuestions,
                correctCount: countsRef.current.correct,
                wrongCount: countsRef.current.wrong,
                notGivenCount: countsRef.current.notGiven,
                marksEarned: countsRef.current.marks,
              });
              if (isDailyChallenge) {
                await completeDailyMath();
              }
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
    completeDailyMath,
    exitModalOpen,
    finishGameRound,
    index,
    isDailyChallenge,
    level,
    maxTime,
    operation,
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

  const handlePlayAgain = () => {
    playClickSound(soundEffectsEnabled);
    countsRef.current = { correct: 0, wrong: 0, notGiven: 0, marks: 0 };
    setCorrectCount(0);
    setWrongCount(0);
    setNotGivenCount(0);
    setMarksEarned(0);
    setStreak(0);
    setIndex(0);
    setAnswerState('IDLE');
    setSelectedIdx(null);
    setTimeLeft(maxTime);
    setRoundDone(false);
    setRoundSeed((s) => s + 1);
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
      router.replace(isDailyChallenge ? '/' : '/game/setup');
    }
  };

  if (roundDone) {
    const accuracy = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
    const stars = accuracy >= 80 ? '⭐⭐⭐' : accuracy >= 50 ? '⭐⭐' : '⭐';
    const headline =
      accuracy >= 80
        ? 'Awesome Champion!'
        : accuracy >= 50
          ? 'Great Effort!'
          : 'Keep Practicing!';

    return (
      <SafeAreaView
        key="math-round-done"
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 px-5 justify-center"
      >
        <View className="bg-slate-900 border-4 border-amber-400 rounded-3xl p-6 items-center shadow-2xl">
          <View className="bg-amber-400/20 border-2 border-amber-300/60 p-4 rounded-3xl">
            <Animated.View style={{ transform: [{ translateY: iconTranslateY }] }}>
              <Trophy size={54} color="#fbbf24" />
            </Animated.View>
          </View>

          <Text className="text-2xl mt-3 tracking-widest">{stars}</Text>
          <Text className="text-white text-2xl font-black mt-1 text-center">{headline}</Text>
          <Text className="text-slate-400 text-xs font-bold mt-0.5">{t('roundComplete')}</Text>

          <View className="mt-3 bg-sky-500/20 border border-sky-400/50 px-5 py-2 rounded-full flex-row items-center">
            <Sparkles size={16} color="#38bdf8" />
            <Text
              style={{ fontFamily: DISPLAY_FONT }}
              className="text-sky-300 text-2xl font-black ml-1.5"
            >
              +{marksEarned} Marks
            </Text>
          </View>

          <View className="flex-row w-full gap-2.5 mt-5">
            <View className="flex-1 bg-emerald-950/70 border border-emerald-500/40 rounded-2xl py-3 items-center">
              <Text className="text-emerald-400 text-2xl font-black">{correctCount}</Text>
              <Text className="text-emerald-200 text-[11px] font-bold">{t('correctCount')}</Text>
            </View>
            <View className="flex-1 bg-rose-950/70 border border-rose-500/40 rounded-2xl py-3 items-center">
              <Text className="text-rose-400 text-2xl font-black">{wrongCount}</Text>
              <Text className="text-rose-200 text-[11px] font-bold">{t('wrongCount')}</Text>
            </View>
            <View className="flex-1 bg-amber-950/70 border border-amber-500/40 rounded-2xl py-3 items-center">
              <Text className="text-amber-300 text-2xl font-black">{accuracy}%</Text>
              <Text className="text-amber-200 text-[11px] font-bold">Accuracy</Text>
            </View>
          </View>

          <View className="w-full gap-3 mt-6">
            <Pressable
              onPress={handlePlayAgain}
              className="bg-emerald-500 border-b-4 border-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
            >
              <RotateCcw size={18} color="#fff" />
              <Text className="text-white font-black text-base ml-2">{t('playAgain')}</Text>
            </Pressable>
            <Pressable
              onPress={handleGoHomeConfirmed}
              className="bg-slate-800 border-b-4 border-slate-950 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
            >
              <Home size={18} color="#cbd5e1" />
              <Text className="text-slate-200 font-black text-sm ml-2">{t('backHome')}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQuestion) return null;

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
          {/* Operation Logo Pill */}
          <View key="math-op-pill" className={`flex-row items-center px-3 py-1.5 rounded-2xl border ${opLogo.badgeClass}`}>
            <Animated.Text
              style={{ transform: [{ translateY: iconTranslateY }, { rotate: iconRotate }] }}
              className={`font-black text-base mr-1.5 ${opLogo.textClass}`}
            >
              {opLogo.symbol}
            </Animated.Text>
            <Text className="text-white font-black text-xs">{opLogo.label}</Text>
          </View>

          {/* Live Score & Combo Streak */}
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
              {isDailyChallenge ? '⚡ Daily 5' : `Std ${standard} • L${level}`}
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
          <View className="flex-row items-center justify-between mb-3">
            <View className="bg-black/30 px-3 py-1 rounded-full">
              <Text
                style={{
                  fontFamily: CHALK_FONT,
                  fontWeight: CHALK_WEIGHT,
                  fontSize: 13,
                  color: '#fde68a',
                }}
                className="tracking-wider"
              >
                ✏️ {t('standard', { num: standard })} • L{level}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                speakQuestion(currentQuestion.prompt[lang], currentQuestion.expression, lang, true);
              }}
              className="flex-row items-center bg-white/15 border border-white/25 px-3 py-1.5 rounded-full active:opacity-80"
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

          {/* Left Cartoon Mascot Face + Right Big Handwritten Chalk Question & Numbers */}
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
                  fontSize: 20,
                  lineHeight: 27,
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
                  exprLen <= 6 ? 40 : exprLen <= 10 ? 32 : exprLen <= 15 ? 26 : 22;
                const exprLineHeight = exprFontSize + 8;
                return (
                  <View style={{ width: '100%', transform: [{ rotate: '-1deg' }] }}>
                    <Text
                      numberOfLines={exprLen <= 15 ? 1 : 2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.55}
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
                    {/* Hand-drawn chalk underline */}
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

          {/* Chalk Tray with Colored Chalk Sticks */}
          <View className="mt-3 pt-2 border-t border-white/15 flex-row justify-end items-center gap-2">
            <View className="w-8 h-1.5 rounded-full bg-white/85" />
            <View className="w-6 h-1.5 rounded-full bg-amber-300/85" />
            <View className="w-5 h-1.5 rounded-full bg-sky-300/85" />
          </View>
        </View>

        {/* Four 3D 2x2 Answer Cards with A/B/C/D Arcade Badges */}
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
                  minimumFontScale={0.6}
                  style={{
                    width: '100%',
                    fontFamily: CHALK_FONT,
                    fontWeight: CHALK_WEIGHT,
                    fontSize: String(opt).length > 5 ? 26 : 32,
                    lineHeight: 38,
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

        {/* Inline Toast Feedback Banner */}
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
