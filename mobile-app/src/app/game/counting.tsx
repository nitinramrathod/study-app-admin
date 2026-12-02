import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Image,
  type ImageSourcePropType,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Home, RotateCcw, Trash2, Trophy, Volume2, XCircle } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';

interface FruitDef {
  id: 'apple' | 'banana' | 'orange' | 'mango';
  nameEn: string;
  pluralEn: string;
  nameHi: string;
  image: ImageSourcePropType;
  accentBg: string;
}

const FRUITS: FruitDef[] = [
  {
    id: 'apple',
    nameEn: 'Apple',
    pluralEn: 'Apples',
    nameHi: 'सेब',
    image: require('../../../assets/images/fruits/apple.jpg'),
    accentBg: 'bg-rose-500/20 border-rose-400',
  },
  {
    id: 'banana',
    nameEn: 'Banana',
    pluralEn: 'Bananas',
    nameHi: 'केले',
    image: require('../../../assets/images/fruits/banana.jpg'),
    accentBg: 'bg-amber-500/20 border-amber-400',
  },
  {
    id: 'orange',
    nameEn: 'Orange',
    pluralEn: 'Oranges',
    nameHi: 'संतरे',
    image: require('../../../assets/images/fruits/orange.jpg'),
    accentBg: 'bg-orange-500/20 border-orange-400',
  },
  {
    id: 'mango',
    nameEn: 'Mango',
    pluralEn: 'Mangoes',
    nameHi: 'आम',
    image: require('../../../assets/images/fruits/mango.jpg'),
    accentBg: 'bg-yellow-500/20 border-yellow-400',
  },
];

const BOWL_IMAGE = require('../../../assets/images/fruits/bowl.jpg');
const TOTAL_QUESTIONS = 10;
const CONTAINER_FRUIT_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];

interface CountingQuestion {
  id: string;
  fruit: FruitDef;
  targetCount: number;
}

function generateCountingQuestions(): CountingQuestion[] {
  const pool: CountingQuestion[] = [];
  for (const fruit of FRUITS) {
    for (let targetCount = 1; targetCount <= 7; targetCount++) {
      pool.push({
        id: `${fruit.id}_${targetCount}`,
        fruit,
        targetCount,
      });
    }
  }
  // Fisher-Yates shuffle to guarantee 10 unique (fruit, count) questions
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, TOTAL_QUESTIONS);
}

interface DraggableFruitProps {
  fruit: FruitDef;
  disabled: boolean;
  isPointInBowl: (x: number, y: number) => boolean;
  onDropInBowl: () => void;
}

function DraggableFruit({
  fruit,
  disabled,
  isPointInBowl,
  onDropInBowl,
}: DraggableFruitProps) {
  const pan = useRef(new Animated.ValueXY()).current;
  const [dragging, setDragging] = useState(false);

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const isPointInBowlRef = useRef(isPointInBowl);
  isPointInBowlRef.current = isPointInBowl;
  const onDropRef = useRef(onDropInBowl);
  onDropRef.current = onDropInBowl;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderGrant: () => {
        setDragging(true);
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_evt, gesture) => {
        setDragging(false);
        const isTap = Math.abs(gesture.dx) < 10 && Math.abs(gesture.dy) < 10;
        if (isTap || isPointInBowlRef.current(gesture.moveX, gesture.moveY)) {
          onDropRef.current();
        }
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          friction: 6,
        }).start();
      },
      onPanResponderTerminate: () => {
        setDragging(false);
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        {
          transform: pan.getTranslateTransform(),
          zIndex: dragging ? 100 : 1,
          elevation: dragging ? 12 : 2,
        },
      ]}
      className="bg-white rounded-2xl p-1.5 border-2 border-amber-300 shadow-sm"
    >
      <Image
        source={fruit.image}
        style={{ width: 52, height: 52, borderRadius: 12 }}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

export default function CountingFruitsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeProfile,
    globalLanguage,
    soundEffectsEnabled,
    speechEnabled,
    finishGameRound,
  } = useAppStore();

  const lang = globalLanguage;
  const [roundSeed, setRoundSeed] = useState(0);
  const questions = useMemo(() => generateCountingQuestions(), [roundSeed]);

  const [index, setIndex] = useState(0);
  const [placedCount, setPlacedCount] = useState(0);
  const [checkedState, setCheckedState] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [marksEarned, setMarksEarned] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  const bowlRef = useRef<ComponentRef<typeof View> | null>(null);
  const bowlRectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const currentQ = questions[index];

  const measureBowl = useCallback(() => {
    bowlRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      if (width > 0 && height > 0) {
        bowlRectRef.current = { x, y, width, height };
      }
    });
  }, []);

  const isPointInBowl = useCallback((x: number, y: number) => {
    const rect = bowlRectRef.current;
    if (!rect) return false;
    const pad = 28;
    return (
      x >= rect.x - pad &&
      x <= rect.x + rect.width + pad &&
      y >= rect.y - pad &&
      y <= rect.y + rect.height + pad
    );
  }, []);

  const speakPrompt = useCallback(
    (q: CountingQuestion) => {
      const text =
        lang === 'hi'
          ? `कटोरे में ${q.targetCount} ${q.fruit.nameHi} रखें`
          : `Put ${q.targetCount} ${q.targetCount === 1 ? q.fruit.nameEn : q.fruit.pluralEn} into the bowl`;
      speakText(text, lang);
    },
    [lang]
  );

  useEffect(() => {
    if (!roundDone && currentQ && speechEnabled) {
      speakPrompt(currentQ);
    }
    return () => stopSpeech();
  }, [currentQ, roundDone, speakPrompt, speechEnabled]);

  const handleDropInBowl = useCallback(() => {
    if (checkedState !== 'IDLE' || placedCount >= 12) return;
    const nextCount = placedCount + 1;
    setPlacedCount(nextCount);
    playClickSound(soundEffectsEnabled);
    speakText(String(nextCount), lang);
  }, [checkedState, lang, placedCount, soundEffectsEnabled]);

  const handleRemoveOne = () => {
    if (checkedState !== 'IDLE' || placedCount <= 0) return;
    playClickSound(soundEffectsEnabled);
    setPlacedCount((c) => Math.max(0, c - 1));
  };

  const handleCheckAnswer = () => {
    if (!currentQ || checkedState !== 'IDLE') return;
    const isRight = placedCount === currentQ.targetCount;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    const nextWrong = isRight ? wrongCount : wrongCount + 1;
    const nextMarks = isRight ? marksEarned + 10 : marksEarned;

    if (isRight) {
      setCheckedState('CORRECT');
      playCorrectSound(soundEffectsEnabled);
      setCorrectCount(nextCorrect);
      setMarksEarned(nextMarks);
      speakText(
        lang === 'hi'
          ? `शाबाश! ${currentQ.targetCount} ${currentQ.fruit.nameHi}`
          : `Great job! ${currentQ.targetCount} ${currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn}`,
        lang
      );
    } else {
      setCheckedState('WRONG');
      playWrongSound(soundEffectsEnabled);
      setWrongCount(nextWrong);
      speakText(
        lang === 'hi'
          ? `ओह! हमें ${currentQ.targetCount} चाहिए थे, आपने ${placedCount} रखे`
          : `Oops! Needed ${currentQ.targetCount}, you put ${placedCount}`,
        lang
      );
    }

    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = setTimeout(async () => {
      if (index + 1 >= TOTAL_QUESTIONS) {
        setRoundDone(true);
        await finishGameRound({
          operation: 'ADD',
          level: 1,
          timerEnabled: false,
          totalQuestions: TOTAL_QUESTIONS,
          correctCount: nextCorrect,
          wrongCount: nextWrong,
          notGivenCount: 0,
          marksEarned: nextMarks,
        });
      } else {
        setIndex((i) => i + 1);
        setPlacedCount(0);
        setCheckedState('IDLE');
      }
    }, 1600);
  };

  const handleNextQuestion = async () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    playClickSound(soundEffectsEnabled);
    if (index + 1 >= TOTAL_QUESTIONS) {
      setRoundDone(true);
      await finishGameRound({
        operation: 'ADD',
        level: 1,
        timerEnabled: false,
        totalQuestions: TOTAL_QUESTIONS,
        correctCount,
        wrongCount,
        notGivenCount: 0,
        marksEarned,
      });
    } else {
      setIndex((i) => i + 1);
      setPlacedCount(0);
      setCheckedState('IDLE');
    }
  };

  const handleRestart = () => {
    playClickSound(soundEffectsEnabled);
    setIndex(0);
    setPlacedCount(0);
    setCheckedState('IDLE');
    setCorrectCount(0);
    setWrongCount(0);
    setMarksEarned(0);
    setRoundDone(false);
    setRoundSeed((s) => s + 1);
  };

  if (roundDone) {
    return (
      <SafeAreaView className="flex-1 bg-slate-950 px-5 justify-center">
        <View className="bg-slate-900 border-2 border-emerald-400/50 rounded-3xl p-6 items-center">
          <Trophy size={54} color="#fbbf24" />
          <Text className="text-white text-2xl font-black mt-3">{t('roundComplete')}</Text>
          <Text className="text-emerald-400 text-3xl font-black mt-2">+{marksEarned} Marks</Text>

          <View className="flex-row w-full mt-6 pt-4 border-t border-slate-800 justify-around">
            <View className="items-center">
              <Text className="text-emerald-400 text-2xl font-extrabold">{correctCount}</Text>
              <Text className="text-slate-400 text-xs">{t('correctCount')}</Text>
            </View>
            <View className="items-center">
              <Text className="text-rose-400 text-2xl font-extrabold">{wrongCount}</Text>
              <Text className="text-slate-400 text-xs">{t('wrongCount')}</Text>
            </View>
          </View>

          <View className="w-full gap-3 mt-7">
            <Pressable
              onPress={handleRestart}
              className="bg-emerald-600 py-3.5 rounded-2xl flex-row items-center justify-center"
            >
              <RotateCcw size={18} color="#fff" />
              <Text className="text-white font-bold ml-2">{t('playAgain')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                if (router.canDismiss()) {
                  router.dismissAll();
                } else {
                  router.replace('/');
                }
              }}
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

  if (!currentQ) return null;

  return (
    <SafeAreaView className="flex-1 bg-slate-950 px-4 pt-2">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        scrollEnabled={checkedState !== 'IDLE'}
      >
        {/* Header Bar (No Timer for Kids) */}
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-slate-300 font-extrabold text-sm">
            {t('questionProgress', { current: index + 1, total: TOTAL_QUESTIONS })}
          </Text>
          <View className="flex-row items-center gap-2">
            <View className="bg-emerald-950 border border-emerald-500/50 px-3 py-1 rounded-full">
              <Text className="text-emerald-300 font-black text-xs">★ {marksEarned}</Text>
            </View>
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                speakPrompt(currentQ);
              }}
              className="bg-sky-500/20 border border-sky-400/50 px-3 py-1 rounded-full flex-row items-center"
            >
              <Volume2 size={14} color="#38bdf8" />
              <Text className="text-sky-300 text-xs font-bold ml-1">{t('tapToListen')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Target Instruction Banner */}
        <View className="bg-indigo-950/70 border-2 border-amber-400/60 rounded-3xl p-4 mb-4 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-amber-300 text-xs font-extrabold uppercase">
              {lang === 'hi' ? 'गिनती खेल • कटोरे में फल रखें' : 'Fruit Counting • Drag to Bowl'}
            </Text>
            <Text className="text-white text-lg font-black mt-1">
              {lang === 'hi'
                ? `कटोरे में ${currentQ.targetCount} ${currentQ.fruit.nameHi} खींचकर रखें`
                : `Drag ${currentQ.targetCount} ${
                    currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn
                  } into the bowl`}
            </Text>
          </View>
          <View className="bg-amber-400 w-14 h-14 rounded-2xl items-center justify-center shadow">
            <Text className="text-slate-950 text-3xl font-black">{currentQ.targetCount}</Text>
          </View>
        </View>

        {/* Fruit Container (Drag Source) */}
        <View className="bg-slate-900 border-2 border-slate-700 rounded-3xl p-3.5 mb-4">
          <Text className="text-slate-300 text-xs font-bold text-center mb-2.5">
            {lang === 'hi'
              ? '👇 नीचे कटोरे में रखने के लिए फल को खींचें या छुएं'
              : '👇 Touch & drag fruits into the blank bowl below'}
          </Text>
          <View className="flex-row flex-wrap justify-center gap-2.5">
            {CONTAINER_FRUIT_SLOTS.map((slot) => (
              <DraggableFruit
                key={`${currentQ.id}_${slot}`}
                fruit={currentQ.fruit}
                disabled={checkedState !== 'IDLE'}
                isPointInBowl={isPointInBowl}
                onDropInBowl={handleDropInBowl}
              />
            ))}
          </View>
        </View>

        {/* Blank Bowl Drop Zone */}
        <View
          ref={bowlRef}
          onLayout={measureBowl}
          className={`rounded-3xl p-4 mb-4 border-2 items-center ${
            checkedState === 'CORRECT'
              ? 'bg-emerald-950/60 border-emerald-400'
              : checkedState === 'WRONG'
              ? 'bg-rose-950/60 border-rose-400'
              : 'bg-slate-900 border-sky-400/60'
          }`}
        >
          <View className="flex-row items-center justify-between w-full mb-2">
            <Text className="text-sky-300 font-extrabold text-xs uppercase">
              {lang === 'hi' ? '🥣 खाली कटोरा' : '🥣 Fruit Bowl'}
            </Text>
            <View className="flex-row items-center gap-2">
              {placedCount > 0 && checkedState === 'IDLE' && (
                <Pressable
                  onPress={handleRemoveOne}
                  className="bg-rose-500/20 border border-rose-400/50 px-2.5 py-1 rounded-full flex-row items-center"
                >
                  <Trash2 size={12} color="#fda4af" />
                  <Text className="text-rose-200 text-[11px] font-bold ml-1">-1</Text>
                </Pressable>
              )}
              <View className="bg-sky-500 px-3 py-1 rounded-full">
                <Text className="text-white font-black text-xs">
                  {lang === 'hi' ? `गिनती: ${placedCount}` : `Count: ${placedCount}`}
                </Text>
              </View>
            </View>
          </View>

          {/* Fruits inside the bowl */}
          <View className="min-h-[64px] w-full flex-row flex-wrap items-center justify-center gap-1.5 mb-2">
            {placedCount === 0 ? (
              <Text className="text-slate-500 text-xs font-semibold italic">
                {lang === 'hi' ? 'कटोरा अभी खाली है...' : 'Bowl is empty — drop fruits here...'}
              </Text>
            ) : (
              Array.from({ length: placedCount }).map((_, idx) => (
                <Pressable
                  key={idx}
                  onPress={handleRemoveOne}
                  className="bg-white rounded-xl p-1 border border-amber-300"
                >
                  <Image
                    source={currentQ.fruit.image}
                    style={{ width: 40, height: 40, borderRadius: 8 }}
                    resizeMode="contain"
                  />
                </Pressable>
              ))
            )}
          </View>

          <View className="bg-white rounded-2xl px-4 py-1.5 border border-amber-200">
            <Image
              source={BOWL_IMAGE}
              style={{ width: 150, height: 82 }}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Feedback Banner */}
        {checkedState !== 'IDLE' && (
          <View
            className={`p-4 rounded-2xl border mb-4 flex-row items-center ${
              checkedState === 'CORRECT'
                ? 'bg-emerald-950/80 border-emerald-400'
                : 'bg-rose-950/80 border-rose-400'
            }`}
          >
            {checkedState === 'CORRECT' ? (
              <CheckCircle2 size={24} color="#34d399" />
            ) : (
              <XCircle size={24} color="#fb7185" />
            )}
            <Text
              className={`font-extrabold text-sm ml-3 flex-1 ${
                checkedState === 'CORRECT' ? 'text-emerald-200' : 'text-rose-200'
              }`}
            >
              {checkedState === 'CORRECT'
                ? lang === 'hi'
                  ? `सही जवाब! आपने ${currentQ.targetCount} ${currentQ.fruit.nameHi} रखे। (+10 अंक)`
                  : `Correct! You put ${currentQ.targetCount} ${
                      currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn
                    }. (+10 Marks)`
                : lang === 'hi'
                ? `गलत! कटोरे में ${currentQ.targetCount} चाहिए थे, आपने ${placedCount} रखे।`
                : `Not quite! Needed ${currentQ.targetCount}, but you put ${placedCount}.`}
            </Text>
          </View>
        )}

        {/* Action Button: Check or Next */}
        {checkedState === 'IDLE' ? (
          <Pressable
            onPress={handleCheckAnswer}
            className="bg-emerald-500 border-b-4 border-emerald-700 py-4 rounded-2xl flex-row items-center justify-center active:opacity-90"
          >
            <CheckCircle2 size={20} color="#ffffff" />
            <Text className="text-white font-black text-base ml-2">
              {lang === 'hi' ? 'जांचें और आगे बढ़ें' : 'Check Answer'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleNextQuestion}
            className="bg-sky-500 border-b-4 border-sky-700 py-4 rounded-2xl flex-row items-center justify-center active:opacity-90"
          >
            <Text className="text-white font-black text-base mr-2">
              {index + 1 >= TOTAL_QUESTIONS
                ? lang === 'hi'
                  ? 'परिणाम देखें'
                  : 'Finish Round'
                : lang === 'hi'
                ? 'अगला प्रश्न'
                : 'Next Question'}
            </Text>
            <ArrowRight size={20} color="#ffffff" />
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
