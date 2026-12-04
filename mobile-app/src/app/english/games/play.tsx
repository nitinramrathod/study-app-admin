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
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Clock,
  Flame,
  Home,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react-native';
import {
  ENGLISH_LEVEL_TIMER_SECONDS,
  type EnglishGameLevel,
  type EnglishGameQuestionPayload,
  type EnglishGameType,
} from '../../../../shared/contracts';
import { LeaveGameModal } from '../../../components/LeaveGameModal';
import {
  getCloudEnglishGamesForGame,
  getCompletedEnglishQuestionKeys,
  markEnglishQuestionsCompleted,
} from '../../../db/database';
import { generateEnglishQuestionBatch } from '../../../engine/englishGameGenerator';
import { distributeEnglishQuestionOptions } from '../../../engine/optionShuffle';
import { useAppStore } from '../../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../../utils/soundEffects';

type AnswerState = 'IDLE' | 'CORRECT' | 'WRONG' | 'NOT_GIVEN';
const TOTAL_QUESTIONS = 10;
const DISPLAY_FONT = Platform.OS === 'ios' ? 'AvenirNext-Heavy' : 'sans-serif-condensed';

const GAME_LOGOS: Record<
  EnglishGameType,
  { symbol: string; label: string; badgeClass: string; textClass: string }
> = {
  MISSING_WORD: {
    symbol: '🧩',
    label: 'Missing Word',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/60',
    textClass: 'text-emerald-300',
  },
  SPELLING_MASTER: {
    symbol: '✍️',
    label: 'Spelling',
    badgeClass: 'bg-violet-500/20 border-violet-400/60',
    textClass: 'text-violet-300',
  },
  MEANING_MATCH: {
    symbol: '🔄',
    label: 'Word Match',
    badgeClass: 'bg-amber-500/20 border-amber-400/60',
    textClass: 'text-amber-300',
  },
  IMAGE_GUESS: {
    symbol: '🖼️',
    label: 'Picture',
    badgeClass: 'bg-sky-500/20 border-sky-400/60',
    textClass: 'text-sky-300',
  },
};

const OPTION_BADGES = [
  { letter: 'A', bg: 'bg-fuchsia-500/25 border-fuchsia-400/50', text: 'text-fuchsia-200' },
  { letter: 'B', bg: 'bg-sky-500/25 border-sky-400/50', text: 'text-sky-200' },
  { letter: 'C', bg: 'bg-amber-500/25 border-amber-400/50', text: 'text-amber-200' },
  { letter: 'D', bg: 'bg-emerald-500/25 border-emerald-400/50', text: 'text-emerald-200' },
];

function renderFormattedPromptText(text: string) {
  const parts = text.split(/(___+)/g);
  return parts.map((part, idx) => {
    if (/^___+$/.test(part)) {
      return (
        <Text key={idx} className="text-amber-300 underline font-black">
          {'  _____  '}
        </Text>
      );
    }
    return <Text key={idx}>{part}</Text>;
  });
}

export default function EnglishGamePlayScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    gameType?: string;
    level?: string;
    timer?: string;
  }>();

  const {
    activeProfile,
    globalLanguage,
    soundEffectsEnabled,
    speechEnabled,
    finishEnglishGameRound,
  } = useAppStore();

  const gameType = (params.gameType as EnglishGameType) || 'MISSING_WORD';
  const level = (Number(params.level) || 2) as EnglishGameLevel;
  const timerEnabled = params.timer !== '0';
  const standard = activeProfile?.standard ?? 5;
  const lang = globalLanguage;
  const maxTime = ENGLISH_LEVEL_TIMER_SECONDS[level] ?? 20;

  const [roundSeed, setRoundSeed] = useState(0);
  const [questions, setQuestions] = useState<EnglishGameQuestionPayload[]>([]);
  const [questionsReady, setQuestionsReady] = useState(false);
  const [totalDbCount, setTotalDbCount] = useState(0);
  const [userDoneCount, setUserDoneCount] = useState(0);

  useEffect(() => {
    let active = true;
    const profileId = activeProfile?.id ?? '';
    setQuestionsReady(false);

    Promise.all([
      getCloudEnglishGamesForGame(gameType, standard),
      profileId ? getCompletedEnglishQuestionKeys(profileId, gameType) : Promise.resolve([]),
    ])
      .then(([allCloud, completedKeys]) => {
        if (!active) return;
        const completedSet = new Set(completedKeys);
        const unseenCloud = allCloud.filter((q) => !completedSet.has(q.id));
        const dbDoneCount = allCloud.filter((q) => completedSet.has(q.id)).length;
        setTotalDbCount(allCloud.length);
        setUserDoneCount(allCloud.length > 0 ? dbDoneCount : completedKeys.length);

        const pickedFromDb = unseenCloud.slice(0, TOTAL_QUESTIONS);
        if (pickedFromDb.length >= TOTAL_QUESTIONS) {
          setQuestions(distributeEnglishQuestionOptions(pickedFromDb));
        } else {
          const needed = TOTAL_QUESTIONS - pickedFromDb.length;
          const generated = generateEnglishQuestionBatch(standard, level, gameType, needed + 10);
          const seenText = new Set(
            pickedFromDb.map((q) => `${q.questionText}::${q.correctAnswer}`)
          );
          const extras = generated
            .filter((q) => !seenText.has(`${q.questionText}::${q.correctAnswer}`))
            .slice(0, needed);
          setQuestions(distributeEnglishQuestionOptions([...pickedFromDb, ...extras]));
        }
        setQuestionsReady(true);
      })
      .catch(() => {
        if (!active) return;
        setQuestions(
          distributeEnglishQuestionOptions(
            generateEnglishQuestionBatch(standard, level, gameType, TOTAL_QUESTIONS)
          )
        );
        setQuestionsReady(true);
      });

    return () => {
      active = false;
    };
  }, [activeProfile?.id, standard, level, gameType, roundSeed]);

  const [index, setIndex] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>('IDLE');
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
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
  const gameLogo = GAME_LOGOS[gameType] ?? GAME_LOGOS.MISSING_WORD;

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
      const isImageGuess = gameType === 'IMAGE_GUESS';
      const spoken =
        gameType === 'SPELLING_MASTER'
          ? currentQuestion.correctAnswer
          : isImageGuess && currentQuestion.description
            ? currentQuestion.description[lang]
            : currentQuestion.questionText.replace(/___/g, 'blank');
      speakText(spoken, isImageGuess ? lang : 'en');
    }
    return () => stopSpeech();
  }, [currentQuestion, exitModalOpen, gameType, lang, roundDone, speechEnabled]);

  const advanceNext = useCallback(
    (nextCorrect: number, nextNotGiven: number, nextMarks: number) => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(async () => {
        if (index + 1 >= TOTAL_QUESTIONS) {
          setRoundDone(true);
          await finishEnglishGameRound({
            gameType,
            standard,
            level,
            totalQuestions: TOTAL_QUESTIONS,
            correctCount: nextCorrect,
            notGivenCount: nextNotGiven,
            marksEarned: nextMarks,
          });
        } else {
          setIndex((i) => i + 1);
          setAnswerState('IDLE');
          setSelectedOpt(null);
          setShowHint(false);
          setTimeLeft(maxTime);
        }
      }, 950);
    },
    [finishEnglishGameRound, gameType, index, level, maxTime, standard]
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
            if (index + 1 >= TOTAL_QUESTIONS) {
              setRoundDone(true);
              await finishEnglishGameRound({
                gameType,
                standard,
                level,
                totalQuestions: TOTAL_QUESTIONS,
                correctCount: countsRef.current.correct,
                notGivenCount: countsRef.current.notGiven,
                marksEarned: countsRef.current.marks,
              });
            } else {
              setIndex((i) => i + 1);
              setAnswerState('IDLE');
              setSelectedOpt(null);
              setShowHint(false);
              setTimeLeft(maxTime);
            }
          }, 1300);

          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [
    answerState,
    exitModalOpen,
    finishEnglishGameRound,
    gameType,
    index,
    level,
    maxTime,
    roundDone,
    soundEffectsEnabled,
    standard,
    timerEnabled,
  ]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      stopSpeech();
    };
  }, []);

  const handleSelectOption = (opt: string) => {
    if (answerState !== 'IDLE' || !currentQuestion) return;
    stopSpeech();
    playClickSound(soundEffectsEnabled);
    setSelectedOpt(opt);

    if (activeProfile?.id) {
      const qKey =
        currentQuestion.source === 'CLOUD_OTA'
          ? currentQuestion.id
          : `${currentQuestion.questionText}::${currentQuestion.correctAnswer}`;
      void markEnglishQuestionsCompleted(activeProfile.id, gameType, [qKey]);
      if (currentQuestion.source === 'CLOUD_OTA' || totalDbCount === 0) {
        setUserDoneCount((c) => (totalDbCount > 0 ? Math.min(totalDbCount, c + 1) : c + 1));
      }
    }

    if (opt === currentQuestion.correctAnswer) {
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
      countsRef.current.notGiven,
      countsRef.current.marks
    );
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
      router.replace('/english/games');
    }
  };

  if (roundDone) {
    const accuracy = Math.round((correctCount / TOTAL_QUESTIONS) * 100);
    const stars = accuracy >= 80 ? '⭐⭐⭐' : accuracy >= 50 ? '⭐⭐' : '⭐';
    const headline =
      accuracy >= 80
        ? 'English Superstar!'
        : accuracy >= 50
          ? 'Great Effort!'
          : 'Keep Practicing!';

    return (
      <SafeAreaView
        key="eng-round-done"
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 px-5 justify-center"
      >
        <View className="bg-slate-900 border-4 border-fuchsia-400 rounded-3xl p-6 items-center shadow-2xl">
          <View className="bg-fuchsia-500/20 border-2 border-fuchsia-300/60 p-4 rounded-3xl">
            <Animated.View style={{ transform: [{ translateY: iconTranslateY }] }}>
              <Trophy size={54} color="#fbbf24" />
            </Animated.View>
          </View>

          <Text className="text-2xl mt-3 tracking-widest">{stars}</Text>
          <Text className="text-white text-2xl font-black mt-1 text-center">{headline}</Text>
          <Text className="text-slate-400 text-xs font-bold mt-0.5">{t('roundComplete')}</Text>

          <View className="mt-3 bg-fuchsia-500/20 border border-fuchsia-400/50 px-5 py-2 rounded-full flex-row items-center">
            <Sparkles size={16} color="#e879f9" />
            <Text
              style={{ fontFamily: DISPLAY_FONT }}
              className="text-fuchsia-200 text-2xl font-black ml-1.5"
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
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                countsRef.current = { correct: 0, wrong: 0, notGiven: 0, marks: 0 };
                setCorrectCount(0);
                setWrongCount(0);
                setNotGivenCount(0);
                setMarksEarned(0);
                setStreak(0);
                setIndex(0);
                setAnswerState('IDLE');
                setSelectedOpt(null);
                setShowHint(false);
                setTimeLeft(maxTime);
                setRoundDone(false);
                setRoundSeed((s) => s + 1);
              }}
              className="bg-fuchsia-600 border-b-4 border-fuchsia-800 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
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

  if (!questionsReady || !currentQuestion) {
    return (
      <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950 items-center justify-center px-6">
        <Text className="text-3xl mb-3">{gameLogo.symbol}</Text>
        <Text className="text-white text-lg font-black">Loading {gameLogo.label}...</Text>
        <Text className="text-slate-400 text-xs font-semibold mt-1">
          Preparing fresh sentences for {activeProfile?.name || 'you'}
        </Text>
      </SafeAreaView>
    );
  }

  const progressPct = Math.round(((index + 1) / TOTAL_QUESTIONS) * 100);
  const timerUrgent = timeLeft <= 5;
  const timerWarn = timeLeft > 5 && timeLeft <= 10;
  const displayPrompt =
    gameType === 'IMAGE_GUESS' && currentQuestion.description
      ? currentQuestion.description[lang]
      : currentQuestion.questionText;

  return (
    <SafeAreaView
      key="eng-round-active"
      edges={['bottom', 'left', 'right']}
      className="flex-1 bg-slate-950"
    >
      <ScrollView className="flex-1 px-4 pt-2" contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Arcade HUD Header */}
        <View className="flex-row items-center justify-between gap-2 mb-2.5">
          <View key="eng-logo-pill" className={`flex-row items-center px-3 py-1.5 rounded-2xl border ${gameLogo.badgeClass}`}>
            <Animated.Text
              style={{ transform: [{ translateY: iconTranslateY }, { rotate: iconRotate }] }}
              className="text-base mr-1.5"
            >
              {gameLogo.symbol}
            </Animated.Text>
            <Text className="text-white font-black text-xs">{gameLogo.label}</Text>
          </View>

          <View key="eng-hud-stats" className="flex-row items-center gap-1.5">
            <View className="bg-slate-900 border border-slate-700 px-2.5 py-1 rounded-full">
              <Text className="text-sky-300 font-black text-[10px]">
                {totalDbCount > 0 ? `Done ${userDoneCount}/${totalDbCount}` : `Done ${userDoneCount}`}
              </Text>
            </View>
            {streak >= 2 ? (
              <View key="eng-streak-pill" className="bg-orange-500/25 border border-orange-400/60 px-2.5 py-1 rounded-full flex-row items-center">
                <Flame size={12} color="#fb923c" />
                <Text className="text-orange-200 font-black text-[11px] ml-0.5">{streak}x</Text>
              </View>
            ) : null}

            <View key="eng-score-pill" className="bg-amber-400/20 border border-amber-400/50 px-2.5 py-1 rounded-full flex-row items-center">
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
                key="eng-timer-pill"
                className={`flex-row items-center px-3 py-1 rounded-full border ${
                  timerUrgent
                    ? 'bg-rose-950 border-rose-400'
                    : timerWarn
                      ? 'bg-amber-950 border-amber-400'
                      : 'bg-fuchsia-950 border-fuchsia-400/60'
                }`}
              >
                <Clock
                  size={13}
                  color={timerUrgent ? '#fb7185' : timerWarn ? '#fbbf24' : '#e879f9'}
                />
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`font-black text-xs ml-1 ${
                    timerUrgent
                      ? 'text-rose-300'
                      : timerWarn
                        ? 'text-amber-300'
                        : 'text-fuchsia-200'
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
              {t('questionProgress', { current: index + 1, total: TOTAL_QUESTIONS })}
            </Text>
            <Text className="text-fuchsia-300 font-black text-[11px]">
              {gameLogo.label}
            </Text>
          </View>
          <View className="h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
            <View
              style={{ width: `${progressPct}%` }}
              className="h-full bg-fuchsia-400 rounded-full"
            />
          </View>
        </View>

        {/* English Quest Stage Card */}
        <View className="bg-indigo-950/90 border-2 border-fuchsia-400/70 border-b-4 border-b-violet-900 rounded-3xl p-5 mb-4">
          <View className="flex-row items-center justify-between gap-2 mb-3">
            <View className="bg-slate-950/50 border border-violet-400/30 px-3 py-1 rounded-full flex-1">
              <Text className="text-violet-200 text-xs font-extrabold" numberOfLines={1}>
                {currentQuestion.prompt[lang]}
              </Text>
            </View>

            <View className="flex-row gap-1.5 shrink-0">
              {currentQuestion.hint && (
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    setShowHint((h) => !h);
                  }}
                  className="bg-amber-400/20 border border-amber-400/50 px-2.5 py-1.5 rounded-full flex-row items-center"
                >
                  <Lightbulb size={13} color="#fbbf24" />
                  <Text className="text-amber-200 text-[11px] font-black ml-1">Hint</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  const isImageGuess = gameType === 'IMAGE_GUESS';
                  const spoken =
                    gameType === 'SPELLING_MASTER'
                      ? currentQuestion.correctAnswer
                      : isImageGuess && currentQuestion.description
                        ? currentQuestion.description[lang]
                        : currentQuestion.questionText.replace(/___/g, 'blank');
                  speakText(spoken, isImageGuess ? lang : 'en');
                }}
                className="bg-sky-500/25 border border-sky-400/50 px-2.5 py-1.5 rounded-full flex-row items-center"
              >
                <Volume2 size={13} color="#38bdf8" />
                <Text className="text-sky-200 text-[11px] font-black ml-1">{t('tapToListen')}</Text>
              </Pressable>
            </View>
          </View>

          {currentQuestion.imageEmoji && (
            <View className="items-center justify-center bg-slate-950/75 border-2 border-fuchsia-400/40 rounded-3xl py-4 mb-3">
              <Animated.Text
                style={{ transform: [{ translateY: iconTranslateY }] }}
                className="text-7xl"
              >
                {currentQuestion.imageEmoji}
              </Animated.Text>
            </View>
          )}

          <Text
            style={{ fontFamily: DISPLAY_FONT }}
            className="text-white text-xl font-black text-center leading-8 py-2"
          >
            {renderFormattedPromptText(displayPrompt)}
          </Text>

          {showHint && currentQuestion.hint && (
            <View className="bg-amber-950/70 border border-amber-400/50 rounded-2xl p-3 mt-2">
              <Text className="text-amber-200 text-xs font-semibold text-center">
                💡 {currentQuestion.hint[lang]}
              </Text>
            </View>
          )}
        </View>

        {/* 3D 2x2 Option Cards with A/B/C/D Arcade Badges */}
        <View className="flex-row flex-wrap justify-between mb-3">
          {(currentQuestion.options ?? []).map((opt, idx) => {
            const isCorrectOption = opt === currentQuestion.correctAnswer;
            const isChosen = opt === selectedOpt;
            const badge = OPTION_BADGES[idx] ?? OPTION_BADGES[0];

            let cardStyle = 'bg-slate-900 border-violet-500/45 border-b-slate-800';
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
                onPress={() => handleSelectOption(opt)}
                style={{ width: '48.5%' }}
                className={`mb-3 py-4 px-3 rounded-3xl border-2 border-b-4 items-center justify-center active:scale-[0.97] ${cardStyle}`}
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

                <Text className="text-white text-base font-black text-center py-1">{opt}</Text>
              </Pressable>
            );
          })}
        </View>

        {answerState !== 'IDLE' && (
          <View
            className={`p-4 rounded-3xl border-2 ${
              answerState === 'CORRECT'
                ? 'bg-emerald-950/90 border-emerald-400'
                : answerState === 'NOT_GIVEN'
                  ? 'bg-amber-950/90 border-amber-400'
                  : 'bg-rose-950/90 border-rose-400'
            }`}
          >
            <Text className="text-white font-black text-sm">
              {answerState === 'CORRECT'
                ? `🎉 ${t('correctFeedback', { marks: timerEnabled ? 12 : 10 })}`
                : answerState === 'NOT_GIVEN'
                  ? `⏰ ${t('timeUpFeedback')}`
                  : `💪 ${t('wrongFeedback', { answer: currentQuestion.correctAnswer })}`}
            </Text>
            <Text className="text-slate-200 text-xs mt-1 leading-4">
              {currentQuestion.explanation[lang]}
            </Text>
          </View>
        )}
      </ScrollView>

      <LeaveGameModal
        visible={exitModalOpen}
        accent="fuchsia"
        soundEffectsEnabled={soundEffectsEnabled}
        currentQuestion={index + 1}
        totalQuestions={TOTAL_QUESTIONS}
        marksEarned={marksEarned}
        confirmIcon="back"
        confirmText={t('goBackGames')}
        onResume={() => setExitModalOpen(false)}
        onGoHome={handleExitToPreviousScreen}
      />
    </SafeAreaView>
  );
}
