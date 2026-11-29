import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Clock, Home, RotateCcw, Trophy, Volume2 } from 'lucide-react-native';
import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type OperationType,
} from '../../../shared/contracts';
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

const OP_SYMBOLS: Record<OperationType, string> = {
  ADD: '+',
  SUB: '−',
  MUL: '×',
  DIV: '÷',
  SQRT: '√',
  BODMAS: '( )',
  MIXED: '★',
};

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

  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [notGivenCount, setNotGivenCount] = useState(0);
  const [marksEarned, setMarksEarned] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const allowExitRef = useRef(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countsRef = useRef({ correct: 0, wrong: 0, notGiven: 0, marks: 0 });

  // Animated moving operation icon inside game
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

  const iconTranslateY = moveAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const iconRotate = moveAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-6deg', '6deg', '-6deg'] });

  const currentQuestion = questions[index];

  // Intercept Android hardware back button & navigation back while game is active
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

  // Auto-read question aloud whenever a new question appears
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
      const delay = 1800;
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
    [finishGameRound, index, level, maxTime, operation, timerEnabled]
  );

  // Countdown interval when timerEnabled, IDLE, and not paused by exit modal
  useEffect(() => {
    if (!timerEnabled || answerState !== 'IDLE' || roundDone || exitModalOpen) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const next = Number((prev - 0.1).toFixed(1));
        if (next <= 0) {
          clearInterval(interval);
          setAnswerState('NOT_GIVEN');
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
          }, 2500);

          return 0;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [
    answerState,
    exitModalOpen,
    finishGameRound,
    index,
    level,
    maxTime,
    operation,
    roundDone,
    soundEffectsEnabled,
    timerEnabled,
  ]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      stopSpeech();
    };
  }, []);

  const handleSelectOption = (optIdx: number) => {
    if (answerState !== 'IDLE' || !currentQuestion) return;
    playClickSound(soundEffectsEnabled);
    setSelectedIdx(optIdx);

    if (optIdx === currentQuestion.correctIndex) {
      const earned = timerEnabled ? 12 : 10;
      setAnswerState('CORRECT');
      playCorrectSound(soundEffectsEnabled);
      countsRef.current.correct += 1;
      countsRef.current.marks += earned;
      setCorrectCount(countsRef.current.correct);
      setMarksEarned(countsRef.current.marks);
    } else {
      setAnswerState('WRONG');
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
    router.replace('/');
  };

  if (roundDone) {
    return (
      <SafeAreaView className="flex-1 bg-slate-950 px-5 justify-center">
        <View className="bg-slate-900 border-2 border-amber-400/50 rounded-3xl p-6 items-center">
          <Animated.View style={{ transform: [{ translateY: iconTranslateY }] }}>
            <Trophy size={54} color="#fbbf24" />
          </Animated.View>
          <Text className="text-white text-2xl font-extrabold mt-3">{t('roundComplete')}</Text>
          <Text className="text-sky-400 text-3xl font-black mt-2">+{marksEarned} Marks</Text>

          <View className="flex-row w-full mt-6 pt-4 border-t border-slate-800 justify-around">
            <View className="items-center">
              <Text className="text-emerald-400 text-2xl font-extrabold">{correctCount}</Text>
              <Text className="text-slate-400 text-xs">{t('correctCount')}</Text>
            </View>
            <View className="items-center">
              <Text className="text-rose-400 text-2xl font-extrabold">{wrongCount}</Text>
              <Text className="text-slate-400 text-xs">{t('wrongCount')}</Text>
            </View>
            <View className="items-center">
              <Text className="text-amber-400 text-2xl font-extrabold">{notGivenCount}</Text>
              <Text className="text-slate-400 text-xs">{t('notGivenCount')}</Text>
            </View>
          </View>

          <View className="w-full gap-3 mt-7">
            <Pressable
              onPress={handlePlayAgain}
              className="bg-sky-600 py-3.5 rounded-2xl flex-row items-center justify-center"
            >
              <RotateCcw size={18} color="#fff" />
              <Text className="text-white font-bold ml-2">{t('playAgain')}</Text>
            </Pressable>
            <Pressable
              onPress={handleGoHomeConfirmed}
              className="bg-slate-800 py-3.5 rounded-2xl flex-row items-center justify-center"
            >
              <Home size={18} color="#cbd5e1" />
              <Text className="text-slate-200 font-bold ml-2">{t('backHome')}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQuestion) return null;

  return (
    <SafeAreaView className="flex-1 bg-slate-950 px-4 pt-2">
      {/* Header Progress, Animated Symbol & Timer */}
      <View className="flex-row items-center justify-between mb-4">
        <View className="flex-row items-center gap-2">
          <Animated.View
            style={{ transform: [{ translateY: iconTranslateY }, { rotate: iconRotate }] }}
            className="bg-sky-500/20 border border-sky-400/50 rounded-xl px-2.5 py-1"
          >
            <Text className="text-sky-300 font-black text-base">{OP_SYMBOLS[operation]}</Text>
          </Animated.View>
          <Text className="text-slate-300 font-bold text-sm">
            {t('questionProgress', { current: index + 1, total: totalQuestions })}
          </Text>
        </View>

        {timerEnabled && (
          <View
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              timeLeft <= 5 ? 'bg-rose-950 border-rose-500' : 'bg-slate-900 border-slate-700'
            }`}
          >
            <Clock size={15} color={timeLeft <= 5 ? '#fb7185' : '#38bdf8'} />
            <Text
              className={`font-extrabold text-sm ml-1.5 ${
                timeLeft <= 5 ? 'text-rose-400' : 'text-sky-400'
              }`}
            >
              {timeLeft.toFixed(1)}s
            </Text>
          </View>
        )}
      </View>

      {/* School Blackboard Question Card with Wooden Frame & Chalk Font */}
      <View
        style={{
          backgroundColor: '#164230',
          borderColor: '#8b5a2b',
          borderWidth: 8,
          borderRadius: 22,
          padding: 20,
          marginBottom: 18,
          shadowColor: '#000',
          shadowOpacity: 0.45,
          shadowRadius: 10,
          elevation: 8,
        }}
      >
        <View className="flex-row items-center justify-between mb-3">
          <Text
            style={{ fontFamily: CHALK_FONT, color: '#fde68a' }}
            className="text-xs font-bold tracking-wider uppercase"
          >
            ✏️ {t('standard', { num: standard })} • L{level}
          </Text>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              speakQuestion(currentQuestion.prompt[lang], currentQuestion.expression, lang, true);
            }}
            className="flex-row items-center bg-white/15 px-3 py-1.5 rounded-full active:opacity-80"
          >
            <Volume2 size={15} color="#fef9c3" />
            <Text
              style={{ fontFamily: CHALK_FONT, color: '#fef9c3' }}
              className="text-xs font-bold ml-1.5"
            >
              {t('tapToListen')}
            </Text>
          </Pressable>
        </View>

        <Text
          style={{ fontFamily: CHALK_FONT, color: '#e2e8f0' }}
          className="text-base text-center mb-3"
        >
          {currentQuestion.prompt[lang]}
        </Text>

        <Text
          style={{
            fontFamily: CHALK_FONT,
            color: '#fefce8',
            textShadowColor: 'rgba(255,255,255,0.25)',
            textShadowOffset: { width: 1, height: 1 },
            textShadowRadius: 3,
          }}
          className="text-4xl font-bold text-center tracking-widest py-2"
        >
          {currentQuestion.expression}
        </Text>

        {/* Chalk Tray Accent */}
        <View className="mt-4 pt-2 border-t border-white/15 flex-row justify-end gap-2">
          <View className="w-8 h-1.5 rounded-full bg-white/80" />
          <View className="w-6 h-1.5 rounded-full bg-amber-200/80" />
        </View>
      </View>

      {/* Four 2x2 Row Answer Cards */}
      <View className="flex-row flex-wrap justify-between mb-4">
        {currentQuestion.options.map((opt, idx) => {
          const isCorrectOption = idx === currentQuestion.correctIndex;
          const isChosen = idx === selectedIdx;

          let cardStyle = 'bg-slate-900 border-sky-500/40';
          if (answerState === 'CORRECT' && isChosen) {
            cardStyle = 'bg-emerald-800 border-emerald-300';
          } else if (answerState === 'WRONG') {
            if (isChosen) cardStyle = 'bg-rose-800 border-rose-300';
            else if (isCorrectOption) cardStyle = 'bg-emerald-900/70 border-emerald-400';
          } else if (answerState === 'NOT_GIVEN' && isCorrectOption) {
            cardStyle = 'bg-amber-800 border-amber-300';
          }

          return (
            <Pressable
              key={idx}
              disabled={answerState !== 'IDLE'}
              onPress={() => handleSelectOption(idx)}
              style={{ width: '48%' }}
              className={`mb-3.5 py-6 px-3 rounded-2xl border-2 items-center justify-center shadow ${cardStyle}`}
            >
              <Text
                style={{ fontFamily: CHALK_FONT }}
                className="text-white text-2xl font-extrabold text-center"
              >
                {String(opt)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Feedback Banner */}
      {answerState !== 'IDLE' && (
        <View
          className={`p-4 rounded-2xl border ${
            answerState === 'CORRECT'
              ? 'bg-emerald-950/80 border-emerald-400'
              : answerState === 'NOT_GIVEN'
              ? 'bg-amber-950/80 border-amber-400'
              : 'bg-rose-950/80 border-rose-400'
          }`}
        >
          <Text className="text-white font-bold text-sm">
            {answerState === 'CORRECT'
              ? t('correctFeedback', { marks: timerEnabled ? 12 : 10 })
              : answerState === 'NOT_GIVEN'
              ? t('timeUpFeedback')
              : t('wrongFeedback', { answer: String(currentQuestion.correctAnswer) })}
          </Text>
          <Text className="text-slate-200 text-xs mt-1">
            {currentQuestion.explanation[lang]}
          </Text>
        </View>
      )}

      {/* Back Confirmation Modal (Go Home or Resume Game) */}
      <Modal visible={exitModalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/75 items-center justify-center px-6">
          <View
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
              borderWidth: 1.5,
            }}
            className="w-full max-w-sm rounded-3xl p-6 items-center"
          >
            <Text className="text-white text-xl font-extrabold mb-2 text-center">
              {t('leaveGameTitle')}
            </Text>
            <Text className="text-slate-300 text-xs text-center mb-6 leading-5">
              {t('leaveGameBody')}
            </Text>

            <View className="w-full gap-3">
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setExitModalOpen(false);
                }}
                className="bg-emerald-600 py-3.5 rounded-2xl items-center"
              >
                <Text className="text-white font-extrabold text-sm">{t('resumeGame')}</Text>
              </Pressable>

              <Pressable
                onPress={handleGoHomeConfirmed}
                className="bg-rose-600/85 py-3.5 rounded-2xl items-center"
              >
                <Text className="text-white font-extrabold text-sm">{t('goHome')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
