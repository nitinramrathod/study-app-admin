import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Clock, Home, Lightbulb, RotateCcw, Trophy, Volume2 } from 'lucide-react-native';
import {
  ENGLISH_LEVEL_TIMER_SECONDS,
  type EnglishGameLevel,
  type EnglishGameQuestionPayload,
  type EnglishGameType,
} from '../../../../shared/contracts';
import { getCloudEnglishGames } from '../../../db/database';
import { generateEnglishQuestionBatch } from '../../../engine/englishGameGenerator';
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
  const level = (Number(params.level) || 1) as EnglishGameLevel;
  const timerEnabled = params.timer !== '0';
  const standard = activeProfile?.standard ?? 5;
  const lang = globalLanguage;
  const maxTime = ENGLISH_LEVEL_TIMER_SECONDS[level];

  const [roundSeed, setRoundSeed] = useState(0);
  const [cloudQuestions, setCloudQuestions] = useState<EnglishGameQuestionPayload[]>([]);

  useEffect(() => {
    getCloudEnglishGames(standard, level, gameType)
      .then(setCloudQuestions)
      .catch(() => setCloudQuestions([]));
  }, [standard, level, gameType, roundSeed]);

  const questions = useMemo(() => {
    const generated = generateEnglishQuestionBatch(standard, level, gameType, TOTAL_QUESTIONS);
    if (cloudQuestions.length === 0) return generated;
    const seen = new Set(cloudQuestions.map((q) => `${q.questionText}::${q.correctAnswer}`));
    const merged = [
      ...cloudQuestions.slice(0, TOTAL_QUESTIONS),
      ...generated.filter((q) => !seen.has(`${q.questionText}::${q.correctAnswer}`)),
    ];
    return merged.slice(0, TOTAL_QUESTIONS);
  }, [standard, level, gameType, roundSeed, cloudQuestions]);

  const [index, setIndex] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>('IDLE');
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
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

  const currentQuestion = questions[index];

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
      }, 1900);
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
    playClickSound(soundEffectsEnabled);
    setSelectedOpt(opt);

    if (opt === currentQuestion.correctAnswer) {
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
    router.replace('/');
  };

  if (roundDone) {
    return (
      <SafeAreaView className="flex-1 bg-slate-950 px-5 justify-center">
        <View className="bg-slate-900 border-2 border-violet-400/50 rounded-3xl p-6 items-center">
          <Trophy size={52} color="#fbbf24" />
          <Text className="text-white text-2xl font-extrabold mt-3">{t('roundComplete')}</Text>
          <Text className="text-violet-400 text-3xl font-black mt-2">+{marksEarned} Marks</Text>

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
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                countsRef.current = { correct: 0, wrong: 0, notGiven: 0, marks: 0 };
                setCorrectCount(0);
                setWrongCount(0);
                setNotGivenCount(0);
                setMarksEarned(0);
                setIndex(0);
                setAnswerState('IDLE');
                setSelectedOpt(null);
                setShowHint(false);
                setTimeLeft(maxTime);
                setRoundDone(false);
                setRoundSeed((s) => s + 1);
              }}
              className="bg-violet-600 py-3.5 rounded-2xl flex-row items-center justify-center"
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
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-slate-300 font-bold text-sm">
          {t('questionProgress', { current: index + 1, total: TOTAL_QUESTIONS })}
        </Text>
        {timerEnabled && (
          <View
            className={`flex-row items-center px-3.5 py-1.5 rounded-full border ${
              timeLeft <= 5 ? 'bg-rose-950 border-rose-500' : 'bg-slate-900 border-slate-700'
            }`}
          >
            <Clock size={15} color={timeLeft <= 5 ? '#fb7185' : '#a78bfa'} />
            <Text
              className={`font-extrabold text-sm ml-1.5 ${
                timeLeft <= 5 ? 'text-rose-400' : 'text-violet-300'
              }`}
            >
              {timeLeft.toFixed(1)}s
            </Text>
          </View>
        )}
      </View>

      {/* Question Card */}
      <View className="bg-indigo-950/60 border-2 border-violet-400/50 rounded-3xl p-5 mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-violet-300 text-xs font-extrabold">
            {currentQuestion.prompt[lang]}
          </Text>
          <View className="flex-row gap-2">
            {currentQuestion.hint && (
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setShowHint((h) => !h);
                }}
                className="bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 rounded-full flex-row items-center"
              >
                <Lightbulb size={13} color="#fbbf24" />
                <Text className="text-amber-300 text-[11px] font-bold ml-1">Hint</Text>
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
              className="bg-sky-500/20 border border-sky-400/40 px-2.5 py-1 rounded-full flex-row items-center"
            >
              <Volume2 size={13} color="#38bdf8" />
              <Text className="text-sky-300 text-[11px] font-bold ml-1">{t('tapToListen')}</Text>
            </Pressable>
          </View>
        </View>

        {currentQuestion.imageEmoji && (
          <View className="items-center justify-center bg-slate-900/80 border border-violet-400/30 rounded-2xl py-4 mb-3">
            <Text className="text-7xl">{currentQuestion.imageEmoji}</Text>
          </View>
        )}

        <Text className="text-white text-xl font-black text-center leading-8 py-1">
          {gameType === 'IMAGE_GUESS' && currentQuestion.description
            ? currentQuestion.description[lang]
            : currentQuestion.questionText}
        </Text>

        {showHint && currentQuestion.hint && (
          <View className="bg-amber-950/60 border border-amber-500/40 rounded-xl p-2.5 mt-2">
            <Text className="text-amber-200 text-xs text-center">
              💡 {currentQuestion.hint[lang]}
            </Text>
          </View>
        )}
      </View>

      {/* 2x2 Option Cards */}
      <View className="flex-row flex-wrap justify-between mb-4">
        {(currentQuestion.options ?? []).map((opt, idx) => {
          const isCorrectOption = opt === currentQuestion.correctAnswer;
          const isChosen = opt === selectedOpt;

          let cardStyle = 'bg-slate-900 border-violet-500/40';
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
              onPress={() => handleSelectOption(opt)}
              style={{ width: '48%' }}
              className={`mb-3.5 py-5 px-3 rounded-2xl border-2 items-center justify-center ${cardStyle}`}
            >
              <Text className="text-white text-base font-extrabold text-center">{opt}</Text>
            </Pressable>
          );
        })}
      </View>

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
              : t('wrongFeedback', { answer: currentQuestion.correctAnswer })}
          </Text>
          <Text className="text-slate-200 text-xs mt-1">{currentQuestion.explanation[lang]}</Text>
        </View>
      )}

      <Modal visible={exitModalOpen} animationType="fade" transparent>
        <View className="flex-1 bg-black/75 items-center justify-center px-6">
          <View className="w-full max-w-sm bg-slate-900 border border-white/20 rounded-3xl p-6 items-center">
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
