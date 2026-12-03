import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Search,
  Volume2,
} from 'lucide-react-native';
import {
  DictionaryResultSkeleton,
  VocabCardSkeleton,
} from '../../components/SkeletonLoaders';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound, playCorrectSound, speakText } from '../../utils/soundEffects';

interface FreeDictResult {
  word: string;
  phonetic?: string;
  partOfSpeech: string;
  definition: string;
  example?: string;
}

export default function DailyVocabularyScreen() {
  const { t } = useTranslation();
  const {
    activeProfile,
    dailyVocabWords,
    isLoadingEnglishData,
    isSyncingEnglishData,
    learnedVocabToday,
    soundEffectsEnabled,
    loadEnglishData,
    learnVocabWord,
  } = useAppStore();

  const [wordIndex, setWordIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [dictLoading, setDictLoading] = useState(false);
  const [dictResult, setDictResult] = useState<FreeDictResult | null>(null);
  const [dictError, setDictError] = useState('');

  useEffect(() => {
    loadEnglishData();
  }, [loadEnglishData]);

  if (!activeProfile) return null;

  const target = activeProfile.daily_word_target || 5;
  const doneCount = learnedVocabToday.length;
  const totalAvailable = dailyVocabWords.length;
  const safeIndex = totalAvailable > 0 ? Math.min(wordIndex, totalAvailable - 1) : 0;
  const currentWord = dailyVocabWords[safeIndex];

  const handleDictionaryLookup = async () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;
    playClickSound(soundEffectsEnabled);
    setDictLoading(true);
    setDictError('');
    setDictResult(null);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query)}`
      );
      if (!res.ok) {
        setDictError('Word not found in dictionary.');
        return;
      }
      const data = await res.json();
      const first = data?.[0];
      const meaning = first?.meanings?.[0];
      const def = meaning?.definitions?.[0];
      if (!first || !def) {
        setDictError('No definition available.');
        return;
      }
      setDictResult({
        word: first.word,
        phonetic: first.phonetic || first.phonetics?.find((p: { text?: string }) => p.text)?.text,
        partOfSpeech: meaning.partOfSpeech || 'word',
        definition: def.definition,
        example: def.example,
      });
    } catch {
      setDictError('Dictionary requires internet connection.');
    } finally {
      setDictLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Daily Target Progress & Streak Header */}
      <View className="bg-fuchsia-950 border border-fuchsia-500 rounded-3xl p-4 mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-fuchsia-200 font-extrabold text-sm">
            {t('dailyEnglishPractice')}
          </Text>
          <Text className="text-white font-black text-xl mt-0.5">
            {t('dailyWordGoal', { done: doneCount, target })}
          </Text>
        </View>
        <View className="flex-row items-center bg-amber-400 px-3 py-1.5 rounded-full">
          <Flame size={16} color="#0f172a" />
          <Text className="text-slate-950 font-extrabold text-xs ml-1">
            {t('streakBadge', { days: activeProfile.english_streak || 0 })}
          </Text>
        </View>
      </View>

      {/* Free Dictionary Lookup Bar */}
      <View className="bg-slate-900 border border-slate-700 rounded-2xl p-3 mb-5">
        <Text className="text-sky-300 font-bold text-xs mb-2">
          🔍 Free English Dictionary (Lookup Any Word)
        </Text>
        <View className="flex-row gap-2">
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleDictionaryLookup}
            placeholder="Type any English word..."
            placeholderTextColor="#64748b"
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
          />
          <Pressable
            onPress={handleDictionaryLookup}
            className="bg-sky-600 px-3.5 py-2 rounded-xl flex-row items-center justify-center"
          >
            <Search size={15} color="#fff" />
            <Text className="text-white font-bold text-xs ml-1">Search</Text>
          </Pressable>
        </View>

        {dictLoading && <DictionaryResultSkeleton />}
        {dictError ? <Text className="text-rose-400 text-xs mt-2">{dictError}</Text> : null}
        {dictResult && (
          <View className="mt-3 bg-slate-950 border border-sky-500/40 rounded-2xl p-3.5">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-white font-black text-lg capitalize">
                {dictResult.word}{' '}
                <Text className="text-sky-400 text-xs font-bold">({dictResult.partOfSpeech})</Text>
              </Text>
              <Pressable
                onPress={() => speakText(`${dictResult.word}. ${dictResult.definition}`, 'en')}
                className="bg-sky-600/30 p-2 rounded-xl"
              >
                <Volume2 size={16} color="#38bdf8" />
              </Pressable>
            </View>
            {dictResult.phonetic && (
              <Text className="text-slate-400 text-xs mb-1.5">{dictResult.phonetic}</Text>
            )}
            <Text className="text-slate-200 text-xs leading-5">{dictResult.definition}</Text>
            {dictResult.example && (
              <Text className="text-amber-300 text-xs mt-1.5 italic">
                “{dictResult.example}”
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Current Word Card + Prev / Next Word Controls */}
      {isLoadingEnglishData || (!currentWord && isSyncingEnglishData) ? (
        <VocabCardSkeleton />
      ) : (
        <>
          {isSyncingEnglishData && (
            <View className="flex-row items-center bg-slate-900 border border-fuchsia-500/30 rounded-2xl px-3.5 py-2 mb-3">
              <View className="w-2 h-2 rounded-full bg-fuchsia-400 mr-2" />
              <Text className="text-fuchsia-200 text-xs font-bold">
                Checking backend for latest vocabulary words...
              </Text>
            </View>
          )}
          {currentWord && (
        <View className="bg-slate-900 border-2 border-slate-700 rounded-3xl p-5 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-slate-400 text-xs font-bold">
              Word {safeIndex + 1} of {totalAvailable}
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                disabled={safeIndex === 0}
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setWordIndex((i) => Math.max(0, i - 1));
                }}
                className={`px-3 py-1.5 rounded-xl border flex-row items-center ${
                  safeIndex === 0
                    ? 'bg-slate-800 border-slate-700 opacity-40'
                    : 'bg-slate-800 border-slate-600'
                }`}
              >
                <ChevronLeft size={16} color="#fff" />
                <Text className="text-white text-xs font-bold">Prev</Text>
              </Pressable>

              <Pressable
                disabled={safeIndex >= totalAvailable - 1}
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  setWordIndex((i) => Math.min(totalAvailable - 1, i + 1));
                }}
                className={`px-3 py-1.5 rounded-xl border flex-row items-center ${
                  safeIndex >= totalAvailable - 1
                    ? 'bg-slate-800 border-slate-700 opacity-40'
                    : 'bg-violet-600 border-violet-400'
                }`}
              >
                <Text className="text-white text-xs font-bold mr-0.5">Next Word</Text>
                <ChevronRight size={16} color="#fff" />
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2">
                <Text className="text-white text-2xl font-black">{currentWord.word}</Text>
                <View className="bg-indigo-950 border border-indigo-500 px-2.5 py-0.5 rounded-full">
                  <Text className="text-indigo-300 text-[10px] font-bold">
                    {currentWord.partOfSpeech}
                  </Text>
                </View>
              </View>
              <Text className="text-slate-400 text-xs mt-0.5">
                /{currentWord.pronunciation}/ • Std {currentWord.standard}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                speakText(`${currentWord.word}. ${currentWord.examples[0]?.en ?? ''}`, 'en');
              }}
              className="bg-sky-600 p-2.5 rounded-2xl"
            >
              <Volume2 size={20} color="#ffffff" />
            </Pressable>
          </View>

          <View className="bg-slate-950 border border-amber-500/40 rounded-2xl p-3 mb-4">
            <Text className="text-amber-300 font-extrabold text-base">
              {currentWord.hindiMeaning}
            </Text>
          </View>

          <Text className="text-slate-300 font-extrabold text-xs uppercase tracking-wider mb-2.5">
            {t('examplesHeading')}
          </Text>
          {currentWord.examples.slice(0, 5).map((ex, idx) => (
            <View
              key={idx}
              className="bg-slate-950 border border-slate-800 rounded-2xl p-3 mb-2"
            >
              <Text className="text-white text-xs font-bold mb-0.5">
                {idx + 1}. {ex.en}
              </Text>
              <Text className="text-sky-300 text-xs">{ex.hi}</Text>
            </View>
          ))}

          {(() => {
            const isLearned = learnedVocabToday.includes(currentWord.slug);
            return (
              <Pressable
                disabled={isLearned}
                onPress={async () => {
                  const awarded = await learnVocabWord(
                    currentWord.slug,
                    currentWord.word,
                    currentWord.standard
                  );
                  if (awarded) playCorrectSound(soundEffectsEnabled);
                }}
                className={`mt-3 py-3 rounded-2xl flex-row items-center justify-center ${
                  isLearned
                    ? 'bg-emerald-950 border border-emerald-600'
                    : 'bg-fuchsia-600 border-b-4 border-fuchsia-800'
                }`}
              >
                {isLearned && <CheckCircle2 size={16} color="#34d399" />}
                <Text
                  className={`font-extrabold text-sm ml-1.5 ${
                    isLearned ? 'text-emerald-400' : 'text-white'
                  }`}
                >
                  {isLearned ? t('wordLearnedDone') : t('markAsLearned')}
                </Text>
              </Pressable>
            );
          })()}
        </View>
      )}
        </>
      )}
      </ScrollView>
    </SafeAreaView>
  );
}
