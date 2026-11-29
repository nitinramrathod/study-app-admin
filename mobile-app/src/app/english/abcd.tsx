import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, type ImageSourcePropType, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, Play, Square, Volume2, XCircle } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  speakText,
  stopSpeech,
} from '../../utils/soundEffects';
import type { LanguageCode } from '../../../shared/contracts';

interface AbcdItem {
  letter: string;
  word: string;
  hindiWord: string;
  emoji: string;
  image?: ImageSourcePropType;
  colorClass: string;
}

const APPLE_IMG = require('../../../assets/images/fruits/apple.jpg');
const MANGO_IMG = require('../../../assets/images/fruits/mango.jpg');
const ORANGE_IMG = require('../../../assets/images/fruits/orange.jpg');

const ABCD_ITEMS: AbcdItem[] = [
  { letter: 'A', word: 'Apple', hindiWord: 'सेब', emoji: '🍎', image: APPLE_IMG, colorClass: 'bg-rose-600 border-rose-300' },
  { letter: 'B', word: 'Ball', hindiWord: 'गेंद', emoji: '⚽', colorClass: 'bg-sky-600 border-sky-300' },
  { letter: 'C', word: 'Cat', hindiWord: 'बिल्ली', emoji: '🐱', colorClass: 'bg-amber-600 border-amber-300' },
  { letter: 'D', word: 'Dog', hindiWord: 'कुत्ता', emoji: '🐶', colorClass: 'bg-emerald-600 border-emerald-300' },
  { letter: 'E', word: 'Elephant', hindiWord: 'हाथी', emoji: '🐘', colorClass: 'bg-indigo-600 border-indigo-300' },
  { letter: 'F', word: 'Fish', hindiWord: 'मछली', emoji: '🐟', colorClass: 'bg-cyan-600 border-cyan-300' },
  { letter: 'G', word: 'Grapes', hindiWord: 'अंगूर', emoji: '🍇', colorClass: 'bg-violet-600 border-violet-300' },
  { letter: 'H', word: 'House', hindiWord: 'घर', emoji: '🏠', colorClass: 'bg-orange-600 border-orange-300' },
  { letter: 'I', word: 'Ice Cream', hindiWord: 'आइसक्रीम', emoji: '🍦', colorClass: 'bg-pink-600 border-pink-300' },
  { letter: 'J', word: 'Jug', hindiWord: 'जग', emoji: '🏺', colorClass: 'bg-teal-600 border-teal-300' },
  { letter: 'K', word: 'Kite', hindiWord: 'पतंग', emoji: '🪁', colorClass: 'bg-fuchsia-600 border-fuchsia-300' },
  { letter: 'L', word: 'Lion', hindiWord: 'शेर', emoji: '🦁', colorClass: 'bg-yellow-600 border-yellow-300' },
  { letter: 'M', word: 'Mango', hindiWord: 'आम', emoji: '🥭', image: MANGO_IMG, colorClass: 'bg-amber-600 border-amber-300' },
  { letter: 'N', word: 'Nest', hindiWord: 'घोंसला', emoji: '🪺', colorClass: 'bg-lime-600 border-lime-300' },
  { letter: 'O', word: 'Orange', hindiWord: 'संतरा', emoji: '🍊', image: ORANGE_IMG, colorClass: 'bg-orange-600 border-orange-300' },
  { letter: 'P', word: 'Parrot', hindiWord: 'तोता', emoji: '🦜', colorClass: 'bg-emerald-600 border-emerald-300' },
  { letter: 'Q', word: 'Queen', hindiWord: 'रानी', emoji: '👑', colorClass: 'bg-purple-600 border-purple-300' },
  { letter: 'R', word: 'Rabbit', hindiWord: 'खरगोश', emoji: '🐰', colorClass: 'bg-pink-600 border-pink-300' },
  { letter: 'S', word: 'Sun', hindiWord: 'सूरज', emoji: '☀️', colorClass: 'bg-yellow-600 border-yellow-300' },
  { letter: 'T', word: 'Train', hindiWord: 'रेलगाड़ी', emoji: '🚂', colorClass: 'bg-blue-600 border-blue-300' },
  { letter: 'U', word: 'Umbrella', hindiWord: 'छाता', emoji: '☂️', colorClass: 'bg-indigo-600 border-indigo-300' },
  { letter: 'V', word: 'Van', hindiWord: 'गाड़ी', emoji: '🚐', colorClass: 'bg-cyan-600 border-cyan-300' },
  { letter: 'W', word: 'Watch', hindiWord: 'घड़ी', emoji: '⌚', colorClass: 'bg-teal-600 border-teal-300' },
  { letter: 'X', word: 'Xylophone', hindiWord: 'ज़ाइलोफ़ोन', emoji: '🎵', colorClass: 'bg-violet-600 border-violet-300' },
  { letter: 'Y', word: 'Yak', hindiWord: 'याक', emoji: '🐃', colorClass: 'bg-rose-600 border-rose-300' },
  { letter: 'Z', word: 'Zebra', hindiWord: 'ज़ेबरा', emoji: '🦓', colorClass: 'bg-slate-600 border-slate-300' },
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
  const { globalLanguage, soundEffectsEnabled } = useAppStore();
  const [audioLang, setAudioLang] = useState<LanguageCode>(globalLanguage);
  const [mode, setMode] = useState<'LEARN' | 'QUIZ'>('LEARN');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const autoPlayRef = useRef(false);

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
  }, [quizSeed]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [chosenLetter, setChosenLetter] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const selectedItem = ABCD_ITEMS[selectedIndex];
  const currentQuiz = quizQuestions[quizIdx];

  const speakLetter = (item: AbcdItem, lang: LanguageCode, onDone?: () => void) => {
    const text =
      lang === 'hi'
        ? `${item.letter} से ${item.word}, मतलब ${item.hindiWord}`
        : `${item.letter} for ${item.word}`;
    speakText(text, lang, onDone);
  };

  useEffect(() => {
    return () => {
      autoPlayRef.current = false;
      stopSpeech();
    };
  }, []);

  const startAutoPlay = () => {
    playClickSound(soundEffectsEnabled);
    if (isAutoPlaying) {
      autoPlayRef.current = false;
      setIsAutoPlaying(false);
      stopSpeech();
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
          setTimeout(() => playAt(idx + 1), 350);
        }
      });
    };

    playAt(selectedIndex);
  };

  const handleSelectQuizOption = (opt: AbcdItem) => {
    if (chosenLetter || !currentQuiz) return;
    playClickSound(soundEffectsEnabled);
    setChosenLetter(opt.letter);
    if (opt.letter === currentQuiz.target.letter) {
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
        setChosenLetter(null);
      }
    }, 1200);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-950 px-4 pt-2">
      {/* Mode & Audio Language Bar */}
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
              mode === 'LEARN' ? 'bg-fuchsia-600' : 'bg-transparent'
            }`}
          >
            <Text className="text-white font-black text-xs">📖 Learn A–Z</Text>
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
            <Text className="text-white font-black text-xs">🎯 ABCD Quiz</Text>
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
                audioLang === l ? 'bg-sky-600' : 'bg-transparent'
              }`}
            >
              <Text className="text-white font-extrabold text-xs">
                {l === 'en' ? 'EN' : 'हिं'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {mode === 'LEARN' ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Spotlight Card */}
          <View className={`rounded-3xl p-5 mb-4 border-2 ${selectedItem.colorClass}`}>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-white text-5xl font-black">{selectedItem.letter}</Text>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={startAutoPlay}
                  className="bg-slate-950/40 px-3 py-2 rounded-full flex-row items-center"
                >
                  {isAutoPlaying ? <Square size={14} color="#fff" /> : <Play size={14} color="#fff" />}
                  <Text className="text-white font-bold text-xs ml-1.5">
                    {isAutoPlaying ? 'Stop' : 'Play All'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    speakLetter(selectedItem, audioLang);
                  }}
                  className="bg-slate-950/40 px-3 py-2 rounded-full flex-row items-center"
                >
                  <Volume2 size={15} color="#fff" />
                  <Text className="text-white font-bold text-xs ml-1">Listen</Text>
                </Pressable>
              </View>
            </View>

            <View className="items-center justify-center bg-white/95 rounded-2xl py-4 mb-3">
              {selectedItem.image ? (
                <Image
                  source={selectedItem.image}
                  style={{ width: 96, height: 96, borderRadius: 16 }}
                  resizeMode="contain"
                />
              ) : (
                <Text className="text-7xl">{selectedItem.emoji}</Text>
              )}
            </View>

            <Text className="text-white text-2xl font-black text-center">
              {selectedItem.letter} for {selectedItem.word}
            </Text>
            <Text className="text-white/90 text-sm font-bold text-center mt-1">
              {selectedItem.hindiWord}
            </Text>
          </View>

          {/* A-Z Grid */}
          <View className="flex-row flex-wrap justify-between">
            {ABCD_ITEMS.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <Pressable
                  key={item.letter}
                  onPress={() => {
                    autoPlayRef.current = false;
                    setIsAutoPlaying(false);
                    playClickSound(soundEffectsEnabled);
                    setSelectedIndex(idx);
                    speakLetter(item, audioLang);
                  }}
                  style={{ width: '23.5%' }}
                  className={`mb-2.5 py-2.5 px-1 rounded-2xl border-2 items-center ${
                    active ? 'bg-fuchsia-700 border-fuchsia-300' : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <Text className="text-white font-black text-lg">{item.letter}</Text>
                  <Text className="text-2xl my-0.5">{item.emoji}</Text>
                  <Text className="text-slate-200 font-bold text-[10px]" numberOfLines={1}>
                    {item.word}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : quizDone ? (
        <View className="flex-1 justify-center">
          <View className="bg-slate-900 border-2 border-emerald-400 rounded-3xl p-6 items-center">
            <Text className="text-5xl mb-2">🎉</Text>
            <Text className="text-white text-2xl font-black">ABCD Quiz Complete!</Text>
            <Text className="text-emerald-400 text-3xl font-black mt-2">{quizScore} / 100</Text>
            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setQuizIdx(0);
                setChosenLetter(null);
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

            <View className="bg-indigo-950/70 border-2 border-fuchsia-400/60 rounded-3xl p-5 mb-4 items-center">
              <Text className="text-fuchsia-300 text-xs font-extrabold uppercase mb-1">
                {audioLang === 'hi' ? 'सही चित्र और शब्द चुनें' : 'Pick the matching picture & word'}
              </Text>
              <Text className="text-white text-6xl font-black my-2">{currentQuiz.target.letter}</Text>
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
                className="bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 rounded-full flex-row items-center mt-1"
              >
                <Volume2 size={14} color="#38bdf8" />
                <Text className="text-sky-300 text-xs font-bold ml-1.5">Listen</Text>
              </Pressable>
            </View>

            <View className="flex-row flex-wrap justify-between">
              {currentQuiz.options.map((opt) => {
                const isCorrect = opt.letter === currentQuiz.target.letter;
                const isChosen = chosenLetter === opt.letter;
                let style = 'bg-slate-900 border-slate-700';
                if (chosenLetter) {
                  if (isCorrect) style = 'bg-emerald-800 border-emerald-300';
                  else if (isChosen) style = 'bg-rose-800 border-rose-300';
                }
                return (
                  <Pressable
                    key={opt.letter}
                    disabled={!!chosenLetter}
                    onPress={() => handleSelectQuizOption(opt)}
                    style={{ width: '48%' }}
                    className={`mb-3.5 py-4 px-3 rounded-2xl border-2 items-center ${style}`}
                  >
                    {opt.image ? (
                      <Image
                        source={opt.image}
                        style={{ width: 56, height: 56, borderRadius: 12 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Text className="text-5xl">{opt.emoji}</Text>
                    )}
                    <Text className="text-white font-black text-base mt-2">{opt.word}</Text>
                    <Text className="text-slate-300 text-xs">{opt.hindiWord}</Text>
                    {chosenLetter && isCorrect && (
                      <CheckCircle2 size={16} color="#34d399" style={{ marginTop: 4 }} />
                    )}
                    {chosenLetter && isChosen && !isCorrect && (
                      <XCircle size={16} color="#fb7185" style={{ marginTop: 4 }} />
                    )}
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
