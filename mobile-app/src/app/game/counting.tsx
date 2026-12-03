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
import {
  ArrowRight,
  CheckCircle2,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react-native';
import { CountingFeedbackPopup } from '../../components/CountingFeedbackPopup';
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
  cardBorder: string;
  badgeBg: string;
}

const FRUITS: FruitDef[] = [
  {
    id: 'apple',
    nameEn: 'Apple',
    pluralEn: 'Apples',
    nameHi: 'सेब',
    image: require('../../../assets/images/fruits/apple.jpg'),
    cardBorder: 'border-rose-400',
    badgeBg: 'bg-rose-500',
  },
  {
    id: 'banana',
    nameEn: 'Banana',
    pluralEn: 'Bananas',
    nameHi: 'केले',
    image: require('../../../assets/images/fruits/banana.jpg'),
    cardBorder: 'border-amber-400',
    badgeBg: 'bg-amber-500',
  },
  {
    id: 'orange',
    nameEn: 'Orange',
    pluralEn: 'Oranges',
    nameHi: 'संतरे',
    image: require('../../../assets/images/fruits/orange.jpg'),
    cardBorder: 'border-orange-400',
    badgeBg: 'bg-orange-500',
  },
  {
    id: 'mango',
    nameEn: 'Mango',
    pluralEn: 'Mangoes',
    nameHi: 'आम',
    image: require('../../../assets/images/fruits/mango.jpg'),
    cardBorder: 'border-yellow-400',
    badgeBg: 'bg-yellow-500',
  },
];

const BOWL_IMAGE = require('../../../assets/images/fruits/bowl.jpg');
const TOTAL_QUESTIONS = 10;
const FRUIT_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7];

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
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, TOTAL_QUESTIONS);
}

interface InteractiveFruitProps {
  fruit: FruitDef;
  zone: 'BASKET' | 'BOWL';
  numberBadge?: number;
  disabled: boolean;
  isPointInTarget: (x: number, y: number) => boolean;
  onDragStateChange: (dragging: boolean, hoveringTarget: boolean) => void;
  onTransfer: () => void;
}

function InteractiveFruit({
  fruit,
  zone,
  numberBadge,
  disabled,
  isPointInTarget,
  onDragStateChange,
  onTransfer,
}: InteractiveFruitProps) {
  const pan = useRef(new Animated.ValueXY()).current;
  const pickScale = useRef(new Animated.Value(1.32)).current;
  const pickTilt = useRef(new Animated.Value(0)).current;
  const landY = useRef(new Animated.Value(-14)).current;
  const [dragging, setDragging] = useState(false);

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const isPointInTargetRef = useRef(isPointInTarget);
  isPointInTargetRef.current = isPointInTarget;
  const onDragStateRef = useRef(onDragStateChange);
  onDragStateRef.current = onDragStateChange;
  const onTransferRef = useRef(onTransfer);
  onTransferRef.current = onTransfer;

  // Put-down bounce animation whenever fruit lands in Basket or Bowl
  useEffect(() => {
    pickScale.setValue(1.34);
    landY.setValue(-16);
    Animated.parallel([
      Animated.spring(pickScale, {
        toValue: 1,
        bounciness: 14,
        speed: 18,
        useNativeDriver: false,
      }),
      Animated.spring(landY, {
        toValue: 0,
        bounciness: 12,
        speed: 18,
        useNativeDriver: false,
      }),
    ]).start();
  }, [landY, pickScale, zone]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        setDragging(true);
        onDragStateRef.current(true, false);
        // Pick-up animation: lift up, enlarge, and tilt playfully
        Animated.parallel([
          Animated.spring(pickScale, {
            toValue: 1.24,
            bounciness: 10,
            speed: 22,
            useNativeDriver: false,
          }),
          Animated.spring(pickTilt, {
            toValue: 1,
            bounciness: 8,
            speed: 22,
            useNativeDriver: false,
          }),
          Animated.spring(landY, {
            toValue: -10,
            bounciness: 8,
            speed: 22,
            useNativeDriver: false,
          }),
        ]).start();
      },
      onPanResponderMove: (_evt, gesture) => {
        pan.setValue({ x: gesture.dx, y: gesture.dy });
        const hovering = isPointInTargetRef.current(gesture.moveX, gesture.moveY);
        onDragStateRef.current(true, hovering);
      },
      onPanResponderRelease: (_evt, gesture) => {
        setDragging(false);
        onDragStateRef.current(false, false);
        const isTap = Math.abs(gesture.dx) < 10 && Math.abs(gesture.dy) < 10;
        const droppedOnTarget = isPointInTargetRef.current(gesture.moveX, gesture.moveY);
        if (isTap || droppedOnTarget) {
          onTransferRef.current();
        }
        Animated.parallel([
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            useNativeDriver: false,
          }),
          Animated.spring(pickScale, {
            toValue: 1,
            bounciness: 10,
            useNativeDriver: false,
          }),
          Animated.spring(pickTilt, {
            toValue: 0,
            useNativeDriver: false,
          }),
          Animated.spring(landY, {
            toValue: 0,
            useNativeDriver: false,
          }),
        ]).start();
      },
      onPanResponderTerminate: () => {
        setDragging(false);
        onDragStateRef.current(false, false);
        Animated.parallel([
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }),
          Animated.spring(pickScale, { toValue: 1, useNativeDriver: false }),
          Animated.spring(pickTilt, { toValue: 0, useNativeDriver: false }),
          Animated.spring(landY, { toValue: 0, useNativeDriver: false }),
        ]).start();
      },
    })
  ).current;

  const rotate = pickTilt.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', zone === 'BASKET' ? '-8deg' : '8deg'],
  });

  const imgSize = zone === 'BASKET' ? 54 : 44;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={{
        transform: [
          { translateX: pan.x },
          { translateY: Animated.add(pan.y, landY) },
          { scale: pickScale },
          { rotate },
        ],
        zIndex: dragging ? 200 : 1,
        elevation: dragging ? 20 : 3,
        shadowColor: '#000',
        shadowOpacity: dragging ? 0.45 : 0.2,
        shadowRadius: dragging ? 10 : 4,
      }}
      className={`bg-white rounded-2xl p-1.5 border-2 border-b-4 ${
        dragging ? 'border-amber-300 border-b-amber-500' : `${fruit.cardBorder} border-b-slate-300`
      }`}
    >
      <Image
        source={fruit.image}
        style={{ width: imgSize, height: imgSize, borderRadius: 12 }}
        resizeMode="contain"
      />
      {numberBadge !== undefined && (
        <View
          className={`absolute -top-2 -right-2 w-5 h-5 rounded-full ${fruit.badgeBg} border border-white items-center justify-center`}
        >
          <Text className="text-white text-[10px] font-black">{numberBadge}</Text>
        </View>
      )}
    </Animated.View>
  );
}

export default function CountingFruitsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    globalLanguage,
    soundEffectsEnabled,
    speechEnabled,
    finishGameRound,
  } = useAppStore();

  const lang = globalLanguage;
  const [roundSeed, setRoundSeed] = useState(0);
  const questions = useMemo(() => generateCountingQuestions(), [roundSeed]);

  const [index, setIndex] = useState(0);
  const [bowlSlots, setBowlSlots] = useState<number[]>([]);
  const [checkedState, setCheckedState] = useState<'IDLE' | 'CORRECT' | 'WRONG'>('IDLE');
  const [waitingAudio, setWaitingAudio] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [marksEarned, setMarksEarned] = useState(0);
  const [roundDone, setRoundDone] = useState(false);

  const [dragSource, setDragSource] = useState<'BASKET' | 'BOWL' | null>(null);
  const [hoverTarget, setHoverTarget] = useState<'BASKET' | 'BOWL' | null>(null);
  const [feedbackPopup, setFeedbackPopup] = useState<{
    variant: 'HAPPY' | 'SAD';
    title: string;
    subtitle: string;
    badgeText?: string;
  } | null>(null);

  const basketRef = useRef<ComponentRef<typeof View> | null>(null);
  const bowlRef = useRef<ComponentRef<typeof View> | null>(null);
  const basketRectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const bowlRectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeStepRef = useRef(0);
  const isMountedRef = useRef(true);

  const bowlBounce = useRef(new Animated.Value(1)).current;
  const feedbackScale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
      stopSpeech();
    };
  }, []);

  const currentQ = questions[index];
  const placedCount = bowlSlots.length;
  const bowlSlotsRef = useRef(bowlSlots);
  bowlSlotsRef.current = bowlSlots;

  const measureZones = useCallback(() => {
    basketRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      if (width > 0 && height > 0) {
        basketRectRef.current = { x, y, width, height };
      }
    });
    bowlRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      if (width > 0 && height > 0) {
        bowlRectRef.current = { x, y, width, height };
      }
    });
  }, []);

  useEffect(() => {
    const id = setTimeout(measureZones, 60);
    return () => clearTimeout(id);
  }, [bowlSlots.length, index, measureZones]);

  const isPointInRect = (
    rect: { x: number; y: number; width: number; height: number } | null,
    x: number,
    y: number
  ) => {
    if (!rect) return false;
    const pad = 28;
    return (
      x >= rect.x - pad &&
      x <= rect.x + rect.width + pad &&
      y >= rect.y - pad &&
      y <= rect.y + rect.height + pad
    );
  };

  const isPointInBowl = useCallback(
    (x: number, y: number) => isPointInRect(bowlRectRef.current, x, y),
    []
  );

  const isPointInBasket = useCallback(
    (x: number, y: number) => isPointInRect(basketRectRef.current, x, y),
    []
  );

  const triggerBowlBounce = useCallback(() => {
    bowlBounce.setValue(0.92);
    Animated.spring(bowlBounce, {
      toValue: 1.06,
      bounciness: 14,
      speed: 22,
      useNativeDriver: true,
    }).start(() => {
      Animated.spring(bowlBounce, {
        toValue: 1,
        bounciness: 10,
        useNativeDriver: true,
      }).start();
    });
  }, [bowlBounce]);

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
    activeStepRef.current += 1;
    if (!roundDone && currentQ && speechEnabled) {
      speakPrompt(currentQ);
    }
    return () => {
      stopSpeech();
    };
  }, [currentQ, roundDone, speakPrompt, speechEnabled]);

  const handleMoveToBowl = useCallback(
    (slotId: number) => {
      if (checkedState !== 'IDLE' || !currentQ) return;
      if (bowlSlotsRef.current.includes(slotId)) return;
      const next = [...bowlSlotsRef.current, slotId];
      bowlSlotsRef.current = next;
      setBowlSlots(next);
      triggerBowlBounce();

      // If child picks more fruits than needed, show animated Sad Face popup that auto-removes
      if (next.length > currentQ.targetCount) {
        playWrongSound(soundEffectsEnabled);
        if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
        setFeedbackPopup({
          variant: 'SAD',
          title: lang === 'hi' ? 'अरे, ज़्यादा हो गए!' : 'Too Many Fruits!',
          subtitle:
            lang === 'hi'
              ? `हमें सिर्फ़ ${currentQ.targetCount} चाहिए। वापस रखने के लिए कटोरे में फल को छुएं!`
              : `We only need ${currentQ.targetCount}. Tap or drag a fruit back to the basket!`,
          badgeText: lang === 'hi' ? `${next.length} रखे गए` : `${next.length} / ${currentQ.targetCount}`,
        });
        if (speechEnabled) {
          speakText(
            lang === 'hi'
              ? `ज़्यादा हो गए! सिर्फ़ ${currentQ.targetCount} चाहिए`
              : `Oops, too many! We only need ${currentQ.targetCount}`,
            lang
          );
        }
        popupTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) setFeedbackPopup(null);
        }, 1750);
      } else {
        playClickSound(soundEffectsEnabled);
        if (speechEnabled) {
          speakText(String(next.length), lang);
        }
      }
    },
    [checkedState, currentQ, lang, soundEffectsEnabled, speechEnabled, triggerBowlBounce]
  );

  const handleMoveBackToBasket = useCallback(
    (slotId: number) => {
      if (checkedState !== 'IDLE') return;
      if (!bowlSlotsRef.current.includes(slotId)) return;
      const next = bowlSlotsRef.current.filter((id) => id !== slotId);
      bowlSlotsRef.current = next;
      setBowlSlots(next);
      playClickSound(soundEffectsEnabled);
      triggerBowlBounce();
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
        popupTimerRef.current = null;
      }
      setFeedbackPopup(null);
      if (speechEnabled && next.length > 0) {
        speakText(String(next.length), lang);
      }
    },
    [checkedState, lang, soundEffectsEnabled, speechEnabled, triggerBowlBounce]
  );

  const handleRemoveLastFromBowl = () => {
    if (checkedState !== 'IDLE' || bowlSlots.length === 0) return;
    handleMoveBackToBasket(bowlSlots[bowlSlots.length - 1]);
  };

  const advanceToNextStep = useCallback(
    async (nextCorrect: number, nextWrong: number, nextMarks: number) => {
      if (!isMountedRef.current) return;
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
        popupTimerRef.current = null;
      }
      setFeedbackPopup(null);
      setWaitingAudio(false);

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
        setBowlSlots([]);
        setCheckedState('IDLE');
      }
    },
    [finishGameRound, index]
  );

  const handleCheckAnswer = () => {
    if (!currentQ || checkedState !== 'IDLE') return;
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }

    const isRight = placedCount === currentQ.targetCount;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    const nextWrong = isRight ? wrongCount : wrongCount + 1;
    const nextMarks = isRight ? marksEarned + 10 : marksEarned;

    feedbackScale.setValue(0.84);
    Animated.spring(feedbackScale, {
      toValue: 1,
      bounciness: 12,
      useNativeDriver: true,
    }).start();

    const fruitLabel =
      lang === 'hi'
        ? currentQ.fruit.nameHi
        : currentQ.targetCount === 1
          ? currentQ.fruit.nameEn
          : currentQ.fruit.pluralEn;

    if (isRight) {
      setCheckedState('CORRECT');
      playCorrectSound(soundEffectsEnabled);
      setCorrectCount(nextCorrect);
      setMarksEarned(nextMarks);
      setFeedbackPopup({
        variant: 'HAPPY',
        title: lang === 'hi' ? 'शाबाश! बिल्कुल सही!' : 'Awesome Job!',
        subtitle:
          lang === 'hi'
            ? `आपने ${currentQ.targetCount} ${fruitLabel} सही गिने!`
            : `You counted ${currentQ.targetCount} ${fruitLabel} perfectly!`,
        badgeText: lang === 'hi' ? '+10 अंक' : '+10 Marks',
      });
    } else {
      setCheckedState('WRONG');
      playWrongSound(soundEffectsEnabled);
      setWrongCount(nextWrong);
      setFeedbackPopup({
        variant: 'SAD',
        title: lang === 'hi' ? 'ओह! गलत गिनती' : 'Oops! Not Quite',
        subtitle:
          lang === 'hi'
            ? `हमें ${currentQ.targetCount} ${fruitLabel} चाहिए थे, आपने ${placedCount} रखे।`
            : `Needed ${currentQ.targetCount} ${fruitLabel}, but you put ${placedCount}.`,
        badgeText: lang === 'hi' ? 'अगली बार सही होगा!' : 'Keep trying!',
      });
    }

    const stepToken = activeStepRef.current;
    let advanced = false;
    const triggerAdvance = (delayMs: number) => {
      if (advanced || !isMountedRef.current || activeStepRef.current !== stepToken) return;
      advanced = true;
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current || activeStepRef.current !== stepToken) return;
        void advanceToNextStep(nextCorrect, nextWrong, nextMarks);
      }, delayMs);
    };

    const feedbackSpeech = isRight
      ? lang === 'hi'
        ? `शाबाश! बिल्कुल सही! ${currentQ.targetCount} ${currentQ.fruit.nameHi}`
        : `Great job! Awesome counting! ${currentQ.targetCount} ${
            currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn
          }`
      : lang === 'hi'
        ? `ओह! हमें ${currentQ.targetCount} चाहिए थे, आपने ${placedCount} रखे`
        : `Oops! Needed ${currentQ.targetCount}, you put ${placedCount}`;

    if (speechEnabled) {
      setWaitingAudio(true);
      // Wait for full greeting/feedback audio to finish before advancing
      speakText(feedbackSpeech, lang, () => {
        triggerAdvance(350);
      });
      // Safety net in case TTS engine never invokes onDone on a muted/unavailable device
      fallbackTimerRef.current = setTimeout(() => {
        triggerAdvance(0);
      }, 6500);
    } else {
      triggerAdvance(1800);
    }
  };

  const handleNextQuestion = async () => {
    activeStepRef.current += 1;
    stopSpeech();
    playClickSound(soundEffectsEnabled);
    await advanceToNextStep(correctCount, wrongCount, marksEarned);
  };

  const handleRestart = () => {
    activeStepRef.current += 1;
    stopSpeech();
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    playClickSound(soundEffectsEnabled);
    setIndex(0);
    setBowlSlots([]);
    setCheckedState('IDLE');
    setFeedbackPopup(null);
    setWaitingAudio(false);
    setCorrectCount(0);
    setWrongCount(0);
    setMarksEarned(0);
    setRoundDone(false);
    setRoundSeed((s) => s + 1);
  };

  if (roundDone) {
    const accuracy = Math.round((correctCount / TOTAL_QUESTIONS) * 100);
    const stars = accuracy >= 80 ? '⭐⭐⭐' : accuracy >= 50 ? '⭐⭐' : '⭐';
    return (
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        className="flex-1 bg-slate-950 px-5 justify-center"
      >
        <View className="bg-slate-900 border-4 border-amber-400 rounded-3xl p-6 items-center shadow-2xl">
          <View className="bg-amber-400/20 border-2 border-amber-300/60 p-4 rounded-3xl">
            <Trophy size={54} color="#fbbf24" />
          </View>
          <Text className="text-2xl mt-3 tracking-widest">{stars}</Text>
          <Text className="text-white text-2xl font-black mt-1">{t('roundComplete')}</Text>
          <View className="mt-3 bg-emerald-500/20 border border-emerald-400/50 px-5 py-2 rounded-full flex-row items-center">
            <Sparkles size={16} color="#34d399" />
            <Text className="text-emerald-300 text-2xl font-black ml-1.5">
              +{marksEarned} Marks
            </Text>
          </View>

          <View className="flex-row w-full gap-2.5 mt-5">
            <View className="flex-1 bg-emerald-950/70 border border-emerald-500/40 rounded-2xl py-3 items-center">
              <Text className="text-emerald-400 text-2xl font-black">{correctCount}</Text>
              <Text className="text-emerald-200 text-xs font-bold">{t('correctCount')}</Text>
            </View>
            <View className="flex-1 bg-rose-950/70 border border-rose-500/40 rounded-2xl py-3 items-center">
              <Text className="text-rose-400 text-2xl font-black">{wrongCount}</Text>
              <Text className="text-rose-200 text-xs font-bold">{t('wrongCount')}</Text>
            </View>
          </View>

          <View className="w-full gap-3 mt-6">
            <Pressable
              onPress={handleRestart}
              className="bg-emerald-500 border-b-4 border-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center"
            >
              <RotateCcw size={18} color="#fff" />
              <Text className="text-white font-black ml-2">{t('playAgain')}</Text>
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
              className="bg-slate-800 border-b-4 border-slate-950 py-3.5 rounded-2xl flex-row items-center justify-center"
            >
              <Home size={18} color="#cbd5e1" />
              <Text className="text-slate-200 font-black ml-2">{t('backHome')}</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQ) return null;

  const progressPct = Math.round(((index + 1) / TOTAL_QUESTIONS) * 100);
  const remainingInBasket = FRUIT_SLOTS.length - placedCount;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: 28 }}
        scrollEnabled={dragSource === null}
      >
        {/* Top Kid Arcade Header & Progress */}
        <View className="flex-row items-center justify-between mb-2">
          <View className="bg-rose-500/20 border border-rose-400/50 px-3 py-1 rounded-full flex-row items-center">
            <Text className="text-sm mr-1">🍎</Text>
            <Text className="text-rose-200 font-black text-xs">
              Q {index + 1} / {TOTAL_QUESTIONS}
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <View className="bg-amber-400/20 border border-amber-400/50 px-3 py-1 rounded-full flex-row items-center">
              <Trophy size={12} color="#fbbf24" />
              <Text className="text-amber-200 font-black text-xs ml-1">{marksEarned}</Text>
            </View>
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                speakPrompt(currentQ);
              }}
              className="bg-sky-500/25 border border-sky-400/60 px-3 py-1 rounded-full flex-row items-center"
            >
              <Volume2 size={13} color="#38bdf8" />
              <Text className="text-sky-200 text-xs font-black ml-1">{t('tapToListen')}</Text>
            </Pressable>
          </View>
        </View>

        <View className="h-2.5 bg-slate-900 border border-slate-800 rounded-full overflow-hidden mb-3">
          <View style={{ width: `${progressPct}%` }} className="h-full bg-amber-400 rounded-full" />
        </View>

        {/* Target Mission Banner */}
        <View className="bg-indigo-600 border-2 border-indigo-300 border-b-4 border-b-indigo-900 rounded-3xl p-3.5 mb-3.5 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-amber-200 text-[10px] font-black uppercase tracking-wider">
              {lang === 'hi' ? '🎯 गिनती मिशन' : '🎯 Counting Mission'}
            </Text>
            <Text className="text-white text-base font-black leading-5 mt-0.5">
              {lang === 'hi'
                ? `कटोरे में ${currentQ.targetCount} ${currentQ.fruit.nameHi} रखें`
                : `Put ${currentQ.targetCount} ${
                    currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn
                  } in the bowl!`}
            </Text>
          </View>
          <View className="bg-amber-400 border-2 border-amber-200 w-14 h-14 rounded-2xl items-center justify-center shadow">
            <Text className="text-slate-950 text-3xl font-black">{currentQ.targetCount}</Text>
          </View>
        </View>

        {/* Main Fruit Basket Container (Source & Drop-back Target) */}
        <View
          ref={basketRef}
          onLayout={measureZones}
          style={{ zIndex: dragSource === 'BASKET' ? 100 : 1, elevation: dragSource === 'BASKET' ? 16 : 2 }}
          className={`rounded-3xl p-3.5 mb-3.5 border-2 ${
            hoverTarget === 'BASKET'
              ? 'bg-emerald-950/70 border-emerald-400'
              : 'bg-amber-950/40 border-amber-400/60'
          }`}
        >
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-amber-200 text-xs font-black">
              {hoverTarget === 'BASKET'
                ? lang === 'hi'
                  ? '✨ टोकरी में वापस छोड़ें!'
                  : '✨ Drop here to put back!'
                : lang === 'hi'
                  ? '🧺 फलों की टोकरी (छुएं या खींचें)'
                  : '🧺 Fruit Basket (Tap or Drag down)'}
            </Text>
            <View className="bg-amber-400/20 border border-amber-400/40 px-2.5 py-0.5 rounded-full">
              <Text className="text-amber-200 text-[10px] font-black">
                {remainingInBasket} left
              </Text>
            </View>
          </View>

          <View className="flex-row flex-wrap justify-center gap-2.5">
            {FRUIT_SLOTS.map((slotId) => {
              const isInBowl = bowlSlots.includes(slotId);
              if (isInBowl) {
                return (
                  <View
                    key={`empty_${currentQ.id}_${slotId}`}
                    style={{ width: 68, height: 68 }}
                    className="rounded-2xl border-2 border-dashed border-amber-400/30 bg-slate-950/35 items-center justify-center"
                  >
                    <Text className="text-amber-300/35 text-xs font-black">•</Text>
                  </View>
                );
              }
              return (
                <InteractiveFruit
                  key={`basket_${currentQ.id}_${slotId}`}
                  fruit={currentQ.fruit}
                  zone="BASKET"
                  disabled={checkedState !== 'IDLE'}
                  isPointInTarget={isPointInBowl}
                  onDragStateChange={(isDragging, hovering) => {
                    const nextSource = isDragging ? 'BASKET' : null;
                    const nextHover = isDragging && hovering ? 'BOWL' : null;
                    setDragSource((prev) => (prev === nextSource ? prev : nextSource));
                    setHoverTarget((prev) => (prev === nextHover ? prev : nextHover));
                  }}
                  onTransfer={() => handleMoveToBowl(slotId)}
                />
              );
            })}
          </View>
        </View>

        {/* Bowl Drop Zone (Also allows touching or dragging fruits BACK to Basket!) */}
        <Animated.View
          ref={bowlRef}
          onLayout={measureZones}
          style={{
            transform: [{ scale: bowlBounce }],
            zIndex: dragSource === 'BOWL' ? 100 : 1,
            elevation: dragSource === 'BOWL' ? 16 : 2,
          }}
          className={`rounded-3xl p-4 mb-4 border-2 items-center ${
            checkedState === 'CORRECT'
              ? 'bg-emerald-950/75 border-emerald-400'
              : checkedState === 'WRONG'
                ? 'bg-rose-950/75 border-rose-400'
                : hoverTarget === 'BOWL'
                  ? 'bg-sky-900/70 border-amber-300'
                  : 'bg-slate-900 border-sky-400/70'
          }`}
        >
          <View className="flex-row items-center justify-between w-full mb-2.5">
            <Text className="text-sky-200 font-black text-xs">
              {hoverTarget === 'BOWL'
                ? lang === 'hi'
                  ? '🥣 यहाँ छोड़ें!'
                  : '🥣 Drop fruit right here!'
                : lang === 'hi'
                  ? '🥣 कटोरा (वापस रखने के लिए छुएं/खींचें)'
                  : '🥣 Bowl (Tap or Drag up to return)'}
            </Text>

            <View className="flex-row items-center gap-1.5">
              {placedCount > 0 && checkedState === 'IDLE' && (
                <Pressable
                  onPress={handleRemoveLastFromBowl}
                  className="bg-rose-500/25 border border-rose-400/60 px-2.5 py-1 rounded-full flex-row items-center"
                >
                  <RotateCcw size={11} color="#fda4af" />
                  <Text className="text-rose-200 text-[11px] font-black ml-1">-1</Text>
                </Pressable>
              )}
              <View className="bg-sky-500 border border-sky-300 px-3 py-1 rounded-full">
                <Text className="text-white font-black text-xs">
                  {lang === 'hi' ? `गिनती: ${placedCount}` : `Count: ${placedCount}`}
                </Text>
              </View>
            </View>
          </View>

          {/* Interactive Fruits inside the Bowl */}
          <View className="min-h-[76px] w-full flex-row flex-wrap items-center justify-center gap-2.5 mb-2.5 px-1">
            {placedCount === 0 ? (
              <View className="border-2 border-dashed border-slate-700 rounded-2xl px-4 py-4 w-full items-center">
                <Text className="text-slate-400 text-xs font-bold">
                  {lang === 'hi'
                    ? 'ऊपर से फल खींचकर या छूकर यहाँ रखें'
                    : 'Tap or drag fruits from basket into the bowl!'}
                </Text>
              </View>
            ) : (
              bowlSlots.map((slotId, orderIdx) => (
                <InteractiveFruit
                  key={`bowl_${currentQ.id}_${slotId}`}
                  fruit={currentQ.fruit}
                  zone="BOWL"
                  numberBadge={orderIdx + 1}
                  disabled={checkedState !== 'IDLE'}
                  isPointInTarget={isPointInBasket}
                  onDragStateChange={(isDragging, hovering) => {
                    const nextSource = isDragging ? 'BOWL' : null;
                    const nextHover = isDragging && hovering ? 'BASKET' : null;
                    setDragSource((prev) => (prev === nextSource ? prev : nextSource));
                    setHoverTarget((prev) => (prev === nextHover ? prev : nextHover));
                  }}
                  onTransfer={() => handleMoveBackToBasket(slotId)}
                />
              ))
            )}
          </View>

          <View className="bg-white rounded-2xl px-5 py-1.5 border-2 border-amber-200 shadow">
            <Image
              source={BOWL_IMAGE}
              style={{ width: 148, height: 76 }}
              resizeMode="contain"
            />
          </View>
        </Animated.View>

        {/* Animated Feedback Banner */}
        {checkedState !== 'IDLE' && (
          <Animated.View
            style={{ transform: [{ scale: feedbackScale }] }}
            className={`p-4 rounded-3xl border-2 mb-4 flex-row items-center ${
              checkedState === 'CORRECT'
                ? 'bg-emerald-950/90 border-emerald-400'
                : 'bg-rose-950/90 border-rose-400'
            }`}
          >
            {checkedState === 'CORRECT' ? (
              <CheckCircle2 size={26} color="#34d399" />
            ) : (
              <XCircle size={26} color="#fb7185" />
            )}
            <View className="ml-3 flex-1">
              <Text
                className={`font-black text-sm ${
                  checkedState === 'CORRECT' ? 'text-emerald-200' : 'text-rose-200'
                }`}
              >
                {checkedState === 'CORRECT'
                  ? lang === 'hi'
                    ? `🎉 शाबाश! ${currentQ.targetCount} ${currentQ.fruit.nameHi}! (+10 अंक)`
                    : `🎉 Awesome! ${currentQ.targetCount} ${
                        currentQ.targetCount === 1 ? currentQ.fruit.nameEn : currentQ.fruit.pluralEn
                      }! (+10 Marks)`
                  : lang === 'hi'
                    ? `💪 ओह! ${currentQ.targetCount} चाहिए थे, आपने ${placedCount} रखे।`
                    : `💪 Oops! Needed ${currentQ.targetCount}, you put ${placedCount}.`}
              </Text>
              {waitingAudio && (
                <Text className="text-amber-200 text-[11px] font-bold mt-0.5">
                  🔊 {lang === 'hi' ? 'बोलने के बाद अगला प्रश्न खुलेगा...' : 'Moving to next after voice finishes...'}
                </Text>
              )}
            </View>
          </Animated.View>
        )}

        {/* Action Button */}
        {checkedState === 'IDLE' ? (
          <Pressable
            onPress={handleCheckAnswer}
            className="bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 py-4 rounded-3xl flex-row items-center justify-center active:opacity-90"
          >
            <CheckCircle2 size={22} color="#ffffff" />
            <Text className="text-white font-black text-base ml-2">
              {lang === 'hi' ? 'जांचें और आगे बढ़ें' : 'Check Answer'}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleNextQuestion}
            className="bg-sky-500 border-2 border-sky-300 border-b-4 border-b-sky-800 py-4 rounded-3xl flex-row items-center justify-center active:opacity-90"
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

      <CountingFeedbackPopup
        visible={feedbackPopup !== null}
        variant={feedbackPopup?.variant ?? 'HAPPY'}
        title={feedbackPopup?.title ?? ''}
        subtitle={feedbackPopup?.subtitle ?? ''}
        badgeText={feedbackPopup?.badgeText}
        onDismiss={() => setFeedbackPopup(null)}
      />
    </SafeAreaView>
  );
}
