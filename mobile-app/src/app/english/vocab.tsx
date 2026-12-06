import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import type { VocabularyWordPayload } from '../../../shared/contracts';
import { VocabCardSkeleton } from '../../components/SkeletonLoaders';
import { useAppStore } from '../../store/useAppStore';
import {
  playClickSound,
  playCorrectSound,
  speakText,
  speakVocabularySequence,
  stopSpeech,
} from '../../utils/soundEffects';

type VocabTab = 'DAILY' | 'LEARNED';
const SWIPE_THRESHOLD = 65;

export default function DailyVocabularyScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeProfile,
    dailyVocabWords,
    isLoadingEnglishData,
    isSyncingEnglishData,
    learnedVocabToday,
    learnedVocabEntries,
    soundEffectsEnabled,
    loadEnglishData,
    learnVocabWord,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<VocabTab>('DAILY');
  const [wordIndex, setWordIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [systemSearch, setSystemSearch] = useState('');
  const [selectedSearchWord, setSelectedSearchWord] = useState<VocabularyWordPayload | null>(null);
  const [learnedSearch, setLearnedSearch] = useState('');
  const [expandedLearnedSlug, setExpandedLearnedSlug] = useState<string | null>(null);
  const [autoReadEnabled, setAutoReadEnabled] = useState(false);
  const [sessionKeptSlugs, setSessionKeptSlugs] = useState<Set<string>>(() => new Set());

  const cardTranslateX = useRef(new Animated.Value(0)).current;
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    loadEnglishData();
  }, [loadEnglishData, activeProfile?.id]);

  const wordBySlug = useMemo(() => {
    const map = new Map<string, VocabularyWordPayload>();
    for (const w of dailyVocabWords) {
      map.set(w.slug, w);
    }
    return map;
  }, [dailyVocabWords]);

  const learnedTodaySet = useMemo(() => new Set(learnedVocabToday), [learnedVocabToday]);
  const learnedAllSet = useMemo(
    () => new Set(learnedVocabEntries.map((e) => e.word_slug)),
    [learnedVocabEntries]
  );

  // Latest learned words appear first (learnedVocabEntries is ordered by learned_at DESC)
  const learnedWordsOrdered = useMemo(() => {
    const list: VocabularyWordPayload[] = [];
    for (const entry of learnedVocabEntries) {
      const wordObj = wordBySlug.get(entry.word_slug);
      if (wordObj) list.push(wordObj);
    }
    return list;
  }, [learnedVocabEntries, wordBySlug]);

  const unlearnedWords = useMemo(
    () =>
      dailyVocabWords.filter(
        (w) => !learnedAllSet.has(w.slug) || sessionKeptSlugs.has(w.slug)
      ),
    [dailyVocabWords, learnedAllSet, sessionKeptSlugs]
  );

  const systemSearchMatches = useMemo(() => {
    const q = systemSearch.trim().toLowerCase();
    if (!q) return [];
    return dailyVocabWords
      .filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.hindiMeaning.toLowerCase().includes(q) ||
          w.partOfSpeech.toLowerCase().includes(q) ||
          w.examples.some(
            (ex) => ex.en.toLowerCase().includes(q) || ex.hi.toLowerCase().includes(q)
          )
      )
      .slice(0, 12);
  }, [dailyVocabWords, systemSearch]);

  const filteredLearnedWords = useMemo(() => {
    const q = learnedSearch.trim().toLowerCase();
    if (!q) return learnedWordsOrdered;
    return learnedWordsOrdered.filter(
      (w) =>
        w.word.toLowerCase().includes(q) ||
        w.hindiMeaning.toLowerCase().includes(q) ||
        w.partOfSpeech.toLowerCase().includes(q)
    );
  }, [learnedWordsOrdered, learnedSearch]);

  const safeIndex =
    unlearnedWords.length > 0 ? Math.min(wordIndex, unlearnedWords.length - 1) : 0;
  const currentWord = unlearnedWords[safeIndex];

  useEffect(() => {
    if (!autoReadEnabled || activeTab !== 'DAILY' || !currentWord) {
      return;
    }
    speakVocabularySequence(currentWord.word, currentWord.hindiMeaning);
    return () => {
      stopSpeech();
    };
  }, [autoReadEnabled, activeTab, currentWord]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const animateWordChange = useCallback(
    (nextIndex: number, direction: 'NEXT' | 'PREV') => {
      if (isAnimatingRef.current) return;
      isAnimatingRef.current = true;
      const outX = direction === 'NEXT' ? -300 : 300;
      const inX = direction === 'NEXT' ? 240 : -240;

      Animated.timing(cardTranslateX, {
        toValue: outX,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        setWordIndex(nextIndex);
        cardTranslateX.setValue(inX);
        Animated.spring(cardTranslateX, {
          toValue: 0,
          friction: 7,
          tension: 75,
          useNativeDriver: true,
        }).start(() => {
          isAnimatingRef.current = false;
        });
      });
    },
    [cardTranslateX]
  );

  const swipeRef = useRef({
    safeIndex,
    total: unlearnedWords.length,
    soundEnabled: soundEffectsEnabled,
    animateWordChange,
  });
  swipeRef.current = {
    safeIndex,
    total: unlearnedWords.length,
    soundEnabled: soundEffectsEnabled,
    animateWordChange,
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 14 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.35,
      onPanResponderMove: (_, gesture) => {
        if (!isAnimatingRef.current) {
          cardTranslateX.setValue(gesture.dx);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        const { safeIndex: idx, total, soundEnabled, animateWordChange: go } = swipeRef.current;
        const swipedLeft = gesture.dx < -SWIPE_THRESHOLD || gesture.vx < -0.5;
        const swipedRight = gesture.dx > SWIPE_THRESHOLD || gesture.vx > 0.5;

        if (swipedLeft && idx < total - 1) {
          playClickSound(soundEnabled);
          go(idx + 1, 'NEXT');
        } else if (swipedRight && idx > 0) {
          playClickSound(soundEnabled);
          go(idx - 1, 'PREV');
        } else {
          Animated.spring(cardTranslateX, {
            toValue: 0,
            friction: 6,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(cardTranslateX, {
          toValue: 0,
          friction: 6,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  if (!activeProfile) return null;

  const target = activeProfile.daily_word_target || 5;
  const doneCount = learnedVocabToday.length;
  const dailyGoalDone = doneCount >= target;
  const extraTodayCount = Math.max(0, doneCount - target);
  const totalLearnedCount = learnedWordsOrdered.length;
  const totalUnlearnedCount = unlearnedWords.length;
  const progressPct = Math.min(100, Math.round((doneCount / Math.max(1, target)) * 100));

  const handleMarkLearned = async (w: VocabularyWordPayload) => {
    setSessionKeptSlugs((prev) => {
      if (prev.has(w.slug)) return prev;
      const next = new Set(prev);
      next.add(w.slug);
      return next;
    });
    const awarded = await learnVocabWord(w.slug, w.word, w.standard);
    if (awarded) {
      playCorrectSound(soundEffectsEnabled);
    }
  };

  const cardRotate = cardTranslateX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-4deg', '0deg', '4deg'],
    extrapolate: 'clamp',
  });

  const cardOpacity = cardTranslateX.interpolate({
    inputRange: [-280, 0, 280],
    outputRange: [0.55, 1, 0.55],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 bg-slate-950 px-4 pt-2.5"
        contentContainerStyle={{ paddingBottom: 36 }}
      >
        {/* Compact Daily English Practice Banner + Search Icon */}
        <View className="flex-row items-center gap-2 mb-2.5">
          <View
            className={`flex-1 border rounded-2xl px-3.5 py-2.5 ${
              dailyGoalDone
                ? 'bg-emerald-950 border-emerald-400/80'
                : 'bg-fuchsia-950 border-fuchsia-500/70'
            }`}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                {dailyGoalDone ? (
                  <CheckCircle2 size={13} color="#34d399" />
                ) : (
                  <User size={11} color="#f0abfc" />
                )}
                <Text
                  className={`font-extrabold text-[11px] ${
                    dailyGoalDone ? 'text-emerald-200' : 'text-fuchsia-200'
                  }`}
                  numberOfLines={1}
                >
                  {dailyGoalDone
                    ? `${activeProfile.name} • Daily Vocabulary Complete (${doneCount}/${target})`
                    : `${activeProfile.name} • ${t('dailyWordGoal', { done: doneCount, target })}`}
                </Text>
              </View>
              <View className="flex-row items-center bg-amber-400 px-2 py-0.5 rounded-full">
                <Flame size={11} color="#0f172a" />
                <Text className="text-slate-950 font-black text-[10px] ml-0.5">
                  {activeProfile.english_streak || 0}d
                </Text>
              </View>
            </View>
            {dailyGoalDone && (
              <Text className="text-emerald-100/90 text-[10px] font-semibold mt-1">
                {extraTodayCount > 0
                  ? `🎉 Awesome! You learned +${extraTodayCount} extra ${extraTodayCount === 1 ? 'word' : 'words'} today — keep learning more!`
                  : '🎉 You have completed your daily vocabulary! You can still learn extra words today.'}
              </Text>
            )}
            <View className="h-1.5 rounded-full bg-slate-900/80 overflow-hidden mt-2">
              <View
                className="h-full rounded-full bg-emerald-400"
                style={{ width: `${progressPct}%` }}
              />
            </View>
          </View>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setSearchOpen((prev) => {
                if (prev) setSystemSearch('');
                return !prev;
              });
            }}
            accessibilityLabel="Search words in app"
            className={`w-12 h-12 rounded-2xl border items-center justify-center active:scale-95 ${
              searchOpen
                ? 'bg-sky-600 border-sky-300'
                : 'bg-slate-900 border-slate-700'
            }`}
          >
            {searchOpen ? (
              <X size={19} color="#ffffff" />
            ) : (
              <Search size={19} color="#38bdf8" />
            )}
          </Pressable>
        </View>

        {/* Expandable In-System Word Search (Opened via Search Icon) */}
        {searchOpen && (
          <View className="bg-slate-900 border border-sky-500/40 rounded-2xl p-3 mb-2.5">
            <View className="flex-row items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <Search size={14} color="#38bdf8" />
              <TextInput
                autoFocus
                value={systemSearch}
                onChangeText={setSystemSearch}
                placeholder="Search words in app (English, Hindi meaning, examples)..."
                placeholderTextColor="#64748b"
                className="flex-1 text-white text-xs ml-2"
              />
              {systemSearch.length > 0 && (
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    setSystemSearch('');
                  }}
                >
                  <X size={14} color="#94a3b8" />
                </Pressable>
              )}
            </View>

            {systemSearch.trim().length > 0 && (
              <View className="mt-2">
                {systemSearchMatches.length === 0 ? (
                  <Text className="text-slate-400 text-xs px-1 py-1">
                    No words found matching “{systemSearch.trim()}”.
                  </Text>
                ) : (
                  systemSearchMatches.map((w) => (
                    <Pressable
                      key={w.slug}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setSelectedSearchWord(w);
                      }}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 mb-1.5 flex-row items-center justify-between active:opacity-85"
                    >
                      <View className="flex-1 pr-2">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-white font-black text-sm">{w.word}</Text>
                          <Text className="text-sky-400 text-[10px] font-bold">
                            ({w.partOfSpeech})
                          </Text>
                          {learnedAllSet.has(w.slug) && (
                            <View className="bg-emerald-500/20 px-1.5 py-0.5 rounded-full">
                              <Text className="text-emerald-300 text-[9px] font-bold">Learned</Text>
                            </View>
                          )}
                        </View>
                        <Text
                          className="text-amber-300 text-xs font-semibold mt-0.5"
                          numberOfLines={1}
                        >
                          {w.hindiMeaning}
                        </Text>
                      </View>
                      <ChevronRight size={16} color="#94a3b8" />
                    </Pressable>
                  ))
                )}
              </View>
            )}
          </View>
        )}

        {/* Larger Stats Row: Daily Vocabulary | Learned Words | Revision */}
        <View className="flex-row gap-2 mb-3">
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setActiveTab('DAILY');
            }}
            className={`flex-1 rounded-2xl p-3 border-2 ${
              activeTab === 'DAILY'
                ? 'bg-fuchsia-700 border-fuchsia-400'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <View className="flex-row items-center justify-between mb-1">
              <BookOpen size={16} color={activeTab === 'DAILY' ? '#fde68a' : '#94a3b8'} />
              <Text
                className={`text-2xl font-black ${
                  activeTab === 'DAILY' ? 'text-white' : 'text-slate-200'
                }`}
              >
                {totalUnlearnedCount}
              </Text>
            </View>
            <Text
              className={`font-black text-[11px] ${
                activeTab === 'DAILY' ? 'text-fuchsia-100' : 'text-slate-400'
              }`}
              numberOfLines={1}
            >
              Daily Vocab
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setActiveTab('LEARNED');
            }}
            className={`flex-1 rounded-2xl p-3 border-2 ${
              activeTab === 'LEARNED'
                ? 'bg-emerald-700 border-emerald-400'
                : 'bg-slate-900 border-slate-800'
            }`}
          >
            <View className="flex-row items-center justify-between mb-1">
              <CheckCircle2 size={16} color={activeTab === 'LEARNED' ? '#fde68a' : '#34d399'} />
              <Text
                className={`text-2xl font-black ${
                  activeTab === 'LEARNED' ? 'text-white' : 'text-slate-200'
                }`}
              >
                {totalLearnedCount}
              </Text>
            </View>
            <Text
              className={`font-black text-[11px] ${
                activeTab === 'LEARNED' ? 'text-emerald-100' : 'text-slate-400'
              }`}
              numberOfLines={1}
            >
              Learned
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              router.push('/english/revision' as never);
            }}
            className="flex-1 rounded-2xl p-3 border-2 bg-sky-700 border-sky-400 active:opacity-90"
          >
            <View className="flex-row items-center justify-between mb-1">
              <RotateCcw size={16} color="#fde68a" />
              <Text className="text-xl font-black text-white">🎤</Text>
            </View>
            <Text className="font-black text-[11px] text-sky-100" numberOfLines={1}>
              Revision
            </Text>
          </Pressable>
        </View>

        {isSyncingEnglishData && (
          <View className="flex-row items-center bg-slate-900 border border-fuchsia-500/30 rounded-2xl px-3.5 py-2 mb-3">
            <View className="w-2 h-2 rounded-full bg-fuchsia-400 mr-2" />
            <Text className="text-fuchsia-200 text-xs font-bold">
              Syncing latest vocabulary words...
            </Text>
          </View>
        )}

        {isLoadingEnglishData && dailyVocabWords.length === 0 ? (
          <VocabCardSkeleton />
        ) : activeTab === 'DAILY' ? (
          currentWord ? (
            <Animated.View
              {...panResponder.panHandlers}
              style={{
                opacity: cardOpacity,
                transform: [{ translateX: cardTranslateX }, { rotate: cardRotate }],
              }}
              className="bg-slate-900 border-2 border-indigo-500/40 rounded-3xl p-5 mb-4"
            >
              {/* Top Pagination + Swipe Hint */}
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <View className="bg-slate-950 border border-slate-800 px-3 py-1 rounded-full self-start">
                    <Text className="text-slate-300 text-xs font-extrabold">
                      Word {safeIndex + 1} / {unlearnedWords.length}
                    </Text>
                  </View>
                  <Text className="text-slate-500 text-[10px] font-semibold mt-1 ml-1">
                    ← Swipe card to switch →
                  </Text>
                </View>
                <View className="flex-row gap-2">
                  <Pressable
                    disabled={safeIndex === 0}
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      animateWordChange(Math.max(0, safeIndex - 1), 'PREV');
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
                    disabled={safeIndex >= unlearnedWords.length - 1}
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      animateWordChange(
                        Math.min(unlearnedWords.length - 1, safeIndex + 1),
                        'NEXT'
                      );
                    }}
                    className={`px-3 py-1.5 rounded-xl border flex-row items-center ${
                      safeIndex >= unlearnedWords.length - 1
                        ? 'bg-slate-800 border-slate-700 opacity-40'
                        : 'bg-violet-600 border-violet-400'
                    }`}
                  >
                    <Text className="text-white text-xs font-bold mr-0.5">Next</Text>
                    <ChevronRight size={16} color="#fff" />
                  </Pressable>
                </View>
              </View>

              {/* Word Reading Header Card — Highlighted Spelling, Pronunciation & Meaning */}
              <View className="bg-indigo-950 border-2 border-sky-400 rounded-3xl p-4 mb-5">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <Text className="text-white text-3xl font-black tracking-tight">
                        {currentWord.word}
                      </Text>
                      <View className="bg-sky-500/25 border border-sky-300/70 px-2.5 py-0.5 rounded-full">
                        <Text className="text-sky-100 text-[10px] font-extrabold uppercase">
                          {currentWord.partOfSpeech}
                        </Text>
                      </View>
                    </View>

                    {/* Spelling Breakdown */}
                    <View className="bg-slate-900/85 border border-indigo-400/50 rounded-xl px-3 py-1.5 mt-2.5 self-start">
                      <Text className="text-indigo-200 text-[10px] font-extrabold uppercase tracking-wider">
                        Spelling:{' '}
                        <Text className="text-white text-xs font-black tracking-widest">
                          {currentWord.word.toUpperCase().split('').join(' · ')}
                        </Text>
                      </Text>
                    </View>

                    {/* Pronunciation */}
                    <View className="bg-sky-500/20 border border-sky-300/60 rounded-xl px-3 py-1.5 mt-2 self-start">
                      <Text className="text-sky-200 text-xs font-extrabold">
                        Pronunciation:{' '}
                        <Text className="text-white font-black">
                          /{currentWord.pronunciation}/
                        </Text>
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setAutoReadEnabled((prev) => {
                          const next = !prev;
                          if (!next) stopSpeech();
                          return next;
                        });
                      }}
                      className={`px-3 py-2.5 rounded-2xl border flex-row items-center gap-1.5 active:opacity-90 ${
                        autoReadEnabled
                          ? 'bg-emerald-600 border-emerald-300'
                          : 'bg-slate-900 border-slate-600'
                      }`}
                    >
                      {autoReadEnabled ? (
                        <Volume2 size={15} color="#ffffff" />
                      ) : (
                        <VolumeX size={15} color="#cbd5e1" />
                      )}
                      <Text
                        className={`font-black text-[11px] ${
                          autoReadEnabled ? 'text-white' : 'text-slate-300'
                        }`}
                      >
                        {autoReadEnabled ? 'Auto: ON' : 'Auto: OFF'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        speakVocabularySequence(currentWord.word, currentWord.hindiMeaning);
                      }}
                      className="bg-sky-500 border-b-4 border-sky-700 px-3.5 py-2.5 rounded-2xl flex-row items-center gap-1.5 active:opacity-90"
                    >
                      <Volume2 size={18} color="#ffffff" />
                      <Text className="text-white font-black text-xs">Listen</Text>
                    </Pressable>
                  </View>
                </View>

                <View className="bg-amber-500/20 border-2 border-amber-400/80 rounded-2xl p-3.5 mt-3.5">
                  <Text className="text-amber-200 text-[10px] font-extrabold uppercase tracking-wider mb-0.5">
                    Hindi Meaning
                  </Text>
                  <Text className="text-amber-200 font-black text-xl">
                    {currentWord.hindiMeaning}
                  </Text>
                </View>
              </View>

              {/* Tap-to-Listen 5 Examples */}
              <Text className="text-slate-300 font-extrabold text-xs uppercase tracking-wider mb-2.5">
                {t('examplesHeading')} (Tap any to listen)
              </Text>
              {currentWord.examples.slice(0, 5).map((ex, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    speakText(ex.en, 'en');
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 mb-2 flex-row items-center justify-between active:opacity-85"
                >
                  <View className="flex-1 pr-2">
                    <Text className="text-white text-xs font-bold leading-5 mb-1">
                      {idx + 1}. {ex.en}
                    </Text>
                    <Text className="text-sky-300 text-xs leading-5">{ex.hi}</Text>
                  </View>
                  <View className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <Volume2 size={14} color="#38bdf8" />
                  </View>
                </Pressable>
              ))}

              {(() => {
                const isCurrentWordLearned = learnedAllSet.has(currentWord.slug);
                return (
                  <Pressable
                    disabled={isCurrentWordLearned}
                    onPress={() => void handleMarkLearned(currentWord)}
                    className={`mt-3 py-3.5 rounded-2xl flex-row items-center justify-center border-b-4 active:opacity-90 ${
                      isCurrentWordLearned
                        ? 'bg-emerald-700 border-emerald-900'
                        : 'bg-fuchsia-600 border-fuchsia-800'
                    }`}
                  >
                    {isCurrentWordLearned ? (
                      <CheckCircle2 size={16} color="#a7f3d0" />
                    ) : (
                      <Sparkles size={16} color="#fde68a" />
                    )}
                    <Text className="font-extrabold text-sm ml-1.5 text-white">
                      {isCurrentWordLearned ? 'Learned ✓' : t('markAsLearned')}
                    </Text>
                  </Pressable>
                );
              })()}
            </Animated.View>
          ) : (
            <View className="bg-slate-900 border-2 border-emerald-500/40 rounded-3xl p-6 items-center">
              <Text className="text-4xl mb-2">🎉</Text>
              <Text className="text-white font-black text-lg text-center">
                All Vocabulary Words Learned!
              </Text>
              <Text className="text-slate-400 text-xs text-center mt-1.5 mb-4">
                {activeProfile.name} has learned all {totalLearnedCount} words in the app. Review or revise them anytime!
              </Text>
              <View className="flex-row gap-2.5">
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    setActiveTab('LEARNED');
                  }}
                  className="bg-emerald-600 px-4 py-2.5 rounded-xl"
                >
                  <Text className="text-white font-extrabold text-xs">
                    Learned Words ({totalLearnedCount})
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    router.push('/english/revision' as never);
                  }}
                  className="bg-sky-600 px-4 py-2.5 rounded-xl"
                >
                  <Text className="text-white font-extrabold text-xs">Start Revision</Text>
                </Pressable>
              </View>
            </View>
          )
        ) : (
          /* User-Specific Learned Words Tab (Latest Learned on Top) */
          <View>
            <View className="bg-slate-900 border border-slate-800 rounded-2xl p-3 mb-3">
              <View className="flex-row items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <Search size={14} color="#94a3b8" />
                <TextInput
                  value={learnedSearch}
                  onChangeText={setLearnedSearch}
                  placeholder={`Filter ${activeProfile.name}'s learned words...`}
                  placeholderTextColor="#64748b"
                  className="flex-1 text-white text-xs ml-2"
                />
              </View>
              <Text className="text-slate-400 text-[11px] font-semibold mt-2">
                Latest learned shown first • {filteredLearnedWords.length} of {totalLearnedCount}
              </Text>
            </View>

            {filteredLearnedWords.length === 0 ? (
              <View className="bg-slate-900 border border-slate-800 rounded-3xl p-6 items-center">
                <Text className="text-3xl mb-2">📚</Text>
                <Text className="text-white font-black text-base text-center">
                  {learnedSearch.trim() ? 'No matching learned words' : 'No learned words yet'}
                </Text>
                <Text className="text-slate-400 text-xs text-center mt-1 mb-4">
                  {learnedSearch.trim()
                    ? 'Try a different search term.'
                    : `Tap "Mark as Learned" in Daily Vocabulary to save words for ${activeProfile.name}.`}
                </Text>
                {!learnedSearch.trim() && (
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      setActiveTab('DAILY');
                    }}
                    className="bg-fuchsia-600 px-4 py-2.5 rounded-xl"
                  >
                    <Text className="text-white font-extrabold text-xs">
                      Go to Daily Vocabulary
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : (
              filteredLearnedWords.map((w) => {
                const isExpanded = expandedLearnedSlug === w.slug;
                const learnedTodayFlag = learnedTodaySet.has(w.slug);
                return (
                  <View
                    key={w.slug}
                    className="bg-slate-900 border border-emerald-500/35 rounded-2xl p-4 mb-2.5"
                  >
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-3">
                        <View className="flex-row items-center gap-2 flex-wrap">
                          <Text className="text-white text-lg font-black">{w.word}</Text>
                          <View className="bg-indigo-950 border border-indigo-500/50 px-2 py-0.5 rounded-full">
                            <Text className="text-indigo-300 text-[10px] font-bold">
                              {w.partOfSpeech}
                            </Text>
                          </View>
                          {learnedTodayFlag && (
                            <View className="bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 rounded-full">
                              <Text className="text-emerald-300 text-[10px] font-bold">Today</Text>
                            </View>
                          )}
                        </View>
                        <Text className="text-amber-300 font-bold text-sm mt-1">
                          {w.hindiMeaning}
                        </Text>
                        <Text className="text-slate-400 text-[11px] mt-0.5">
                          /{w.pronunciation}/
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => {
                          playClickSound(soundEffectsEnabled);
                          speakVocabularySequence(w.word, w.hindiMeaning);
                        }}
                        className="bg-sky-600/25 border border-sky-500/40 p-2 rounded-xl"
                      >
                        <Volume2 size={18} color="#38bdf8" />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setExpandedLearnedSlug(isExpanded ? null : w.slug);
                      }}
                      className="mt-2.5 pt-2 border-t border-slate-800 flex-row items-center justify-between"
                    >
                      <Text className="text-emerald-300 text-xs font-bold">
                        {isExpanded ? 'Hide 5 Examples' : 'View 5 Example Sentences'}
                      </Text>
                      {isExpanded ? (
                        <ChevronUp size={15} color="#6ee7b7" />
                      ) : (
                        <ChevronDown size={15} color="#6ee7b7" />
                      )}
                    </Pressable>

                    {isExpanded && (
                      <View className="mt-2.5">
                        {w.examples.slice(0, 5).map((ex, idx) => (
                          <Pressable
                            key={idx}
                            onPress={() => {
                              playClickSound(soundEffectsEnabled);
                              speakText(ex.en, 'en');
                            }}
                            className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 mb-1.5"
                          >
                            <Text className="text-white text-xs font-bold mb-0.5">
                              {idx + 1}. {ex.en}
                            </Text>
                            <Text className="text-sky-300 text-xs">{ex.hi}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      {/* Full Meaning & 5 Examples Modal When Clicking an In-System Search Result */}
      <Modal
        visible={Boolean(selectedSearchWord)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSearchWord(null)}
      >
        <View className="flex-1 bg-black/80 justify-end">
          {selectedSearchWord && (
            <View className="bg-slate-900 border-t-2 border-sky-500/60 rounded-t-3xl p-5 max-h-[85%]">
              <View className="flex-row items-start justify-between mb-3">
                <View className="flex-1 pr-3">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-white text-2xl font-black">
                      {selectedSearchWord.word}
                    </Text>
                    <View className="bg-indigo-950 border border-indigo-400/60 px-2.5 py-0.5 rounded-full">
                      <Text className="text-indigo-200 text-[10px] font-bold">
                        {selectedSearchWord.partOfSpeech}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-sky-300 text-xs mt-0.5">
                    /{selectedSearchWord.pronunciation}/
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      speakVocabularySequence(
                        selectedSearchWord.word,
                        selectedSearchWord.hindiMeaning
                      );
                    }}
                    className="bg-sky-600 p-2.5 rounded-xl"
                  >
                    <Volume2 size={18} color="#ffffff" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      setSelectedSearchWord(null);
                    }}
                    className="bg-slate-800 p-2.5 rounded-xl"
                  >
                    <X size={18} color="#ffffff" />
                  </Pressable>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="bg-amber-400/15 border border-amber-400/45 rounded-2xl p-3.5 mb-3.5">
                  <Text className="text-amber-200 text-[10px] font-extrabold uppercase mb-0.5">
                    Full Meaning
                  </Text>
                  <Text className="text-amber-300 font-black text-lg">
                    {selectedSearchWord.hindiMeaning}
                  </Text>
                </View>

                <Text className="text-slate-300 font-extrabold text-xs uppercase tracking-wider mb-2">
                  {t('examplesHeading')}
                </Text>
                {selectedSearchWord.examples.slice(0, 5).map((ex, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      speakText(ex.en, 'en');
                    }}
                    className="bg-slate-950 border border-slate-800 rounded-2xl p-3 mb-2"
                  >
                    <Text className="text-white text-xs font-bold mb-0.5">
                      {idx + 1}. {ex.en}
                    </Text>
                    <Text className="text-sky-300 text-xs">{ex.hi}</Text>
                  </Pressable>
                ))}

                {learnedAllSet.has(selectedSearchWord.slug) ? (
                  <View className="mt-2 py-3 rounded-2xl bg-emerald-950 border border-emerald-600 flex-row items-center justify-center">
                    <CheckCircle2 size={16} color="#34d399" />
                    <Text className="text-emerald-300 font-extrabold text-sm ml-1.5">
                      Already in Learned Words
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={async () => {
                      await handleMarkLearned(selectedSearchWord);
                    }}
                    className="mt-2 py-3 rounded-2xl bg-fuchsia-600 border-b-4 border-fuchsia-800 flex-row items-center justify-center"
                  >
                    <Sparkles size={16} color="#fde68a" />
                    <Text className="text-white font-extrabold text-sm ml-1.5">
                      {t('markAsLearned')}
                    </Text>
                  </Pressable>
                )}
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
