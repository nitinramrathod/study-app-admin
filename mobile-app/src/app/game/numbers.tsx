import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Play, Square, Volume2 } from 'lucide-react-native';
import type { LanguageCode } from '../../../shared/contracts';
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

const RANGE_TABS: { key: RangeTab; start: number; end: number }[] = [
  { key: '1-20', start: 1, end: 20 },
  { key: '21-50', start: 21, end: 50 },
  { key: '51-100', start: 51, end: 100 },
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
  const { globalLanguage, soundEffectsEnabled } = useAppStore();
  const [audioLang, setAudioLang] = useState<LanguageCode>(globalLanguage);
  const [mode, setMode] = useState<'LEARN' | 'QUIZ'>('LEARN');
  const [rangeTab, setRangeTab] = useState<RangeTab>('1-20');
  const [selectedNum, setSelectedNum] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayRef = useRef(false);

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
  }, [quizSeed]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenNum, setChosenNum] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const activeRange = RANGE_TABS.find((r) => r.key === rangeTab) ?? RANGE_TABS[0];
  const numbersInRange = useMemo(
    () =>
      Array.from(
        { length: activeRange.end - activeRange.start + 1 },
        (_, i) => activeRange.start + i
      ),
    [activeRange.end, activeRange.start]
  );

  const speakNumber = (num: number, lang: LanguageCode, onDone?: () => void) => {
    const text = lang === 'hi' ? numberLabelHi(num) : numberWordEn(num);
    speakText(text, lang, onDone);
  };

  useEffect(() => {
    return () => {
      autoPlayRef.current = false;
      stopSpeech();
    };
  }, []);

  const togglePlayAll = () => {
    playClickSound(soundEffectsEnabled);
    if (isAutoPlaying) {
      autoPlayRef.current = false;
      setIsAutoPlaying(false);
      stopSpeech();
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
          setTimeout(() => playAt(idx + 1), 300);
        }
      });
    };
    playAt(startIdx);
  };

  const currentQuiz = quizQuestions[quizIdx];

  const handleSelectQuiz = (opt: number) => {
    if (chosenNum !== null || !currentQuiz) return;
    playClickSound(soundEffectsEnabled);
    setChosenNum(opt);
    if (opt === currentQuiz.target) {
      playCorrectSound(soundEffectsEnabled);
      setQuizScore((s) => s + 10);
    } else {
      playWrongSound(soundEffectsEnabled);
    }
    setTimeout(() => {
      if (quizIdx + 1 >= quizQuestions.length) {
        setQuizDone(true);
      } else {
        setQuizIdx((i) => i + 1);
        setChosenNum(null);
      }
    }, 1100);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-950 px-4 pt-2">
      {/* Top Mode & Audio Language Controls */}
      <View className="flex-row items-center justify-between mb-3 gap-2">
        <View className="flex-row bg-slate-900 border border-slate-700 rounded-2xl p-1 flex-1">
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              autoPlayRef.current = false;
              setIsAutoPlaying(false);
              stopSpeech();
              setMode('LEARN');
            }}
            className={`flex-1 py-2 rounded-xl items-center ${
              mode === 'LEARN' ? 'bg-sky-600' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">🔢 1–100 Audio</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              autoPlayRef.current = false;
              setIsAutoPlaying(false);
              stopSpeech();
              setMode('QUIZ');
            }}
            className={`flex-1 py-2 rounded-xl items-center ${
              mode === 'QUIZ' ? 'bg-emerald-600' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">🎧 Listen & Pick</Text>
          </Pressable>
        </View>

        <View className="flex-row bg-slate-900 border border-slate-700 rounded-2xl p-1">
          {(['en', 'hi'] as LanguageCode[]).map((l) => (
            <Pressable
              key={l}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setAudioLang(l);
              }}
              className={`px-3 py-2 rounded-xl ${
                audioLang === l ? 'bg-amber-500' : 'bg-transparent'
              }`}
            >
              <Text className="text-white font-extrabold text-xs">
                {l === 'en' ? 'EN' : 'हिंदी'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode === 'LEARN' ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Spotlight Card */}
          <View className="bg-indigo-950/80 border-2 border-sky-400/60 rounded-3xl p-5 mb-4">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-sky-300 text-xs font-extrabold uppercase">
                {audioLang === 'hi' ? 'गिनती सीखें (हिंदी)' : 'Learn Numbers (English)'}
              </Text>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={togglePlayAll}
                  className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-full flex-row items-center"
                >
                  {isAutoPlaying ? <Square size={13} color="#fff" /> : <Play size={13} color="#fff" />}
                  <Text className="text-white font-bold text-xs ml-1.5">
                    {isAutoPlaying ? 'Stop' : 'Play All'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    speakNumber(selectedNum, audioLang);
                  }}
                  className="bg-sky-600 px-3 py-1.5 rounded-full flex-row items-center"
                >
                  <Volume2 size={14} color="#fff" />
                  <Text className="text-white font-bold text-xs ml-1">Listen</Text>
                </Pressable>
              </View>
            </View>

            <Text className="text-white text-6xl font-black text-center my-1">{selectedNum}</Text>
            <Text className="text-amber-300 text-2xl font-black text-center">
              {numberWordEn(selectedNum)}
            </Text>
            <Text className="text-emerald-300 text-lg font-extrabold text-center mt-0.5">
              {numberLabelHi(selectedNum)}
            </Text>

            {selectedNum <= 10 && (
              <Text className="text-2xl text-center mt-3">
                {'⭐'.repeat(selectedNum)}
              </Text>
            )}
          </View>

          {/* Range Tabs */}
          <View className="flex-row gap-2 mb-3">
            {RANGE_TABS.map((r) => (
              <Pressable
                key={r.key}
                onPress={() => {
                  autoPlayRef.current = false;
                  setIsAutoPlaying(false);
                  playClickSound(soundEffectsEnabled);
                  setRangeTab(r.key);
                  setSelectedNum(r.start);
                }}
                className={`flex-1 py-2 rounded-xl border items-center ${
                  rangeTab === r.key
                    ? 'bg-sky-600 border-sky-300'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <Text className="text-white font-extrabold text-xs">{r.key}</Text>
              </Pressable>
            ))}
          </View>

          {/* Number Tiles */}
          <View className="flex-row flex-wrap justify-between">
            {numbersInRange.map((num) => {
              const active = num === selectedNum;
              return (
                <Pressable
                  key={num}
                  onPress={() => {
                    autoPlayRef.current = false;
                    setIsAutoPlaying(false);
                    playClickSound(soundEffectsEnabled);
                    setSelectedNum(num);
                    speakNumber(num, audioLang);
                  }}
                  style={{ width: '23.5%' }}
                  className={`mb-2.5 py-3 px-1 rounded-2xl border-2 items-center ${
                    active ? 'bg-sky-600 border-sky-300' : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <Text className="text-white font-black text-2xl">{num}</Text>
                  <Text className="text-slate-200 font-bold text-[10px]" numberOfLines={1}>
                    {audioLang === 'hi' ? numberLabelHi(num) : numberWordEn(num)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : quizDone ? (
        <View className="flex-1 justify-center">
          <View className="bg-slate-900 border-2 border-emerald-400 rounded-3xl p-6 items-center">
            <Text className="text-5xl mb-2">🌟</Text>
            <Text className="text-white text-2xl font-black">Numbers Quiz Complete!</Text>
            <Text className="text-emerald-400 text-3xl font-black mt-2">{quizScore} / 100</Text>
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setQuizIdx(0);
                setChosenNum(null);
                setQuizScore(0);
                setQuizDone(false);
                setQuizSeed((s) => s + 1);
              }}
              className="bg-emerald-600 px-6 py-3.5 rounded-2xl mt-6"
            >
              <Text className="text-white font-black text-base">Play Again</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        currentQuiz && (
          <View className="flex-1">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-slate-300 font-bold text-sm">
                Question {quizIdx + 1} of {quizQuestions.length}
              </Text>
              <Text className="text-emerald-400 font-black text-sm">★ {quizScore}</Text>
            </View>

            <View className="bg-indigo-950/70 border-2 border-sky-400/60 rounded-3xl p-6 mb-5 items-center">
              <Text className="text-sky-300 text-xs font-extrabold uppercase mb-3">
                {audioLang === 'hi'
                  ? 'आवाज़ सुनें और सही संख्या चुनें'
                  : 'Listen and tap the matching number'}
              </Text>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  speakNumber(currentQuiz.target, audioLang);
                }}
                className="bg-sky-500 px-6 py-4 rounded-2xl flex-row items-center"
              >
                <Volume2 size={24} color="#ffffff" />
                <Text className="text-white font-black text-base ml-2">
                  {audioLang === 'hi' ? 'संख्या सुनें' : 'Tap to Hear Number'}
                </Text>
              </Pressable>
            </View>

            <View className="flex-row flex-wrap justify-between">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt === currentQuiz.target;
                const isChosen = chosenNum === opt;
                let style = 'bg-slate-900 border-slate-700';
                if (chosenNum !== null) {
                  if (isCorrect) style = 'bg-emerald-800 border-emerald-300';
                  else if (isChosen) style = 'bg-rose-800 border-rose-300';
                }
                return (
                  <Pressable
                    key={opt}
                    disabled={chosenNum !== null}
                    onPress={() => handleSelectQuiz(opt)}
                    style={{ width: '48%' }}
                    className={`mb-3.5 py-6 rounded-2xl border-2 items-center ${style}`}
                  >
                    <Text className="text-white font-black text-4xl">{opt}</Text>
                    <Text className="text-slate-300 font-bold text-xs mt-1">
                      {audioLang === 'hi' ? numberLabelHi(opt) : numberWordEn(opt)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )
      )}
    </SafeAreaView>
  );
}
