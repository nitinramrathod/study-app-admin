import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Cloud,
  HardDrive,
  Sparkles,
} from 'lucide-react-native';
import type { StandardNumber, StudyLessonPayload } from '../../../shared/contracts';
import { LessonCardSkeleton, LessonListSkeleton } from '../../components/SkeletonLoaders';
import { getLessonsByTopic } from '../../db/database';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound } from '../../utils/soundEffects';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
type StudyTab = 'ALL' | 'BODMAS' | 'SQRT';

export default function StudyRoomScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeProfile,
    globalLanguage,
    lessons,
    isLoadingLessons,
    isSyncingLessons,
    completedSlugs,
    soundEffectsEnabled,
    loadLessons,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<StudyTab>('ALL');
  const [selectedStd, setSelectedStd] = useState<StandardNumber>(
    activeProfile?.standard ?? 5
  );
  const [topicLessons, setTopicLessons] = useState<StudyLessonPayload[]>([]);
  const [loadingTopic, setLoadingTopic] = useState(false);

  const lang = globalLanguage;

  useEffect(() => {
    let cancelled = false;
    if (activeTab === 'ALL') {
      loadLessons(selectedStd);
    } else {
      setLoadingTopic(true);
      getLessonsByTopic(activeTab)
        .then((rows) => {
          if (!cancelled) setTopicLessons(rows);
        })
        .finally(() => {
          if (!cancelled) setLoadingTopic(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [activeTab, loadLessons, selectedStd]);

  const displayedLessons = activeTab === 'ALL' ? lessons : topicLessons;
  const isInitialLoading = activeTab === 'ALL' ? isLoadingLessons : loadingTopic;
  const completedInList = displayedLessons.filter((l) => completedSlugs.includes(l.slug)).length;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      {/* Compact Kid-Friendly Study Room Hero */}
      <View className="mx-4 mt-3 mb-2.5 bg-indigo-600 border-2 border-indigo-400 border-b-4 border-b-indigo-800 rounded-3xl p-4 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-3">
          <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
            <Calculator size={26} color="#0f172a" />
          </View>
          <View className="flex-1">
            <Text className="text-amber-200 text-[10px] font-black uppercase tracking-wider">
              📚 Math Study Room
            </Text>
            <Text className="text-white font-black text-lg leading-6" numberOfLines={1}>
              {activeTab === 'ALL'
                ? t('standard', { num: selectedStd })
                : activeTab === 'BODMAS'
                  ? t('tabBodmas')
                  : t('tabSqrt')}
            </Text>
            <Text className="text-indigo-100 text-[11px] font-bold mt-0.5">
              ✓ {completedInList} / {displayedLessons.length} completed
            </Text>
          </View>
        </View>

        <View className="bg-slate-950/45 border border-white/20 px-3 py-1.5 rounded-2xl items-center">
          <Text className="text-amber-300 font-black text-xs">
            {displayedLessons.length}
          </Text>
          <Text className="text-indigo-100 text-[9px] font-bold uppercase">Lessons</Text>
        </View>
      </View>

      {/* Topic Tabs: All | BODMAS | Square Root (√) */}
      <View className="flex-row px-4 py-2 gap-2">
        {(
          [
            { key: 'ALL', emoji: '✨', label: t('tabAll'), activeBg: 'bg-sky-600 border-sky-300 border-b-sky-800' },
            { key: 'BODMAS', emoji: '🧮', label: t('tabBodmas'), activeBg: 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-800' },
            { key: 'SQRT', emoji: '√', label: t('tabSqrt'), activeBg: 'bg-cyan-600 border-cyan-300 border-b-cyan-800' },
          ] as { key: StudyTab; emoji: string; label: string; activeBg: string }[]
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setActiveTab(tab.key);
              }}
              className={`flex-1 py-2.5 px-2 rounded-2xl border-2 border-b-4 items-center justify-center flex-row ${
                active ? tab.activeBg : 'bg-slate-900 border-slate-800 border-b-slate-950'
              }`}
            >
              <Text className="text-xs mr-1">{tab.emoji}</Text>
              <Text
                className={`text-xs font-black ${active ? 'text-white' : 'text-slate-400'}`}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Standard Filter Pills (shown in All tab) */}
      {activeTab === 'ALL' && (
        <View className="py-2.5 border-b border-slate-900">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
            {STANDARDS.map((s) => {
              const active = s === selectedStd;
              return (
                <Pressable
                  key={s}
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    setSelectedStd(s);
                  }}
                  className={`mr-2 px-4 py-2 rounded-2xl border-2 border-b-4 ${
                    active
                      ? 'bg-indigo-500 border-indigo-300 border-b-indigo-800'
                      : 'bg-slate-900 border-slate-800 border-b-slate-950'
                  }`}
                >
                  <Text className={`text-xs font-black ${active ? 'text-white' : 'text-slate-400'}`}>
                    {t('standard', { num: s })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      <ScrollView className="flex-1 px-4 pt-3.5" contentContainerStyle={{ paddingBottom: 32 }}>
        {isInitialLoading ? (
          <LessonListSkeleton count={4} accent="sky" />
        ) : (
          <>
            {activeTab === 'ALL' && isSyncingLessons && (
              <LessonCardSkeleton
                accent="sky"
                syncingLabel="Checking backend for latest lessons..."
              />
            )}
            {displayedLessons.map((lesson) => {
              const isCompleted = completedSlugs.includes(lesson.slug);
              const isCloud = lesson.source === 'CLOUD_OTA';

              return (
                <Pressable
                  key={lesson.slug}
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    router.push(`/study/${lesson.slug}`);
                  }}
                  className={`bg-slate-900 border-2 border-b-4 rounded-3xl p-4 mb-3.5 active:scale-[0.99] ${
                    isCompleted
                      ? 'border-emerald-500/60 border-b-emerald-800'
                      : 'border-indigo-500/40 border-b-slate-800'
                  }`}
                >
                  {/* Top Badges Row */}
                  <View className="flex-row items-center justify-between gap-2 mb-2.5">
                    <View className="flex-row items-center flex-wrap gap-1.5 flex-1">
                      <View
                        className={`flex-row items-center px-2.5 py-0.5 rounded-full ${
                          isCloud ? 'bg-sky-950 border border-sky-600' : 'bg-slate-800'
                        }`}
                      >
                        {isCloud ? (
                          <Cloud size={11} color="#38bdf8" />
                        ) : (
                          <HardDrive size={11} color="#94a3b8" />
                        )}
                        <Text
                          className={`text-[10px] font-extrabold ml-1 ${
                            isCloud ? 'text-sky-300' : 'text-slate-300'
                          }`}
                        >
                          {isCloud ? t('otaBadge') : t('bundledBadge')}
                        </Text>
                      </View>

                      <View className="flex-row items-center bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 rounded-full">
                        <Sparkles size={10} color="#fde68a" />
                        <Text className="text-amber-200 text-[10px] font-black ml-1">
                          +{lesson.studyPointsReward} SP
                        </Text>
                      </View>

                      {isCompleted && (
                        <View className="flex-row items-center bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 size={11} color="#34d399" />
                          <Text className="text-emerald-300 text-[10px] font-black ml-1">
                            {t('completedBadge')}
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text className="text-sky-300 text-[11px] font-black shrink-0">
                      {t('standard', { num: lesson.standard })}
                    </Text>
                  </View>

                  {/* Main Body: Chapter Logo Tile + Title/Summary + Arrow */}
                  <View className="flex-row items-center">
                    <View
                      className={`w-14 h-14 rounded-2xl items-center justify-center mr-3.5 border-2 ${
                        isCompleted
                          ? 'bg-emerald-500/20 border-emerald-400/60'
                          : 'bg-indigo-500/25 border-indigo-400/50'
                      }`}
                    >
                      <Text className="text-[10px] font-black text-sky-200 uppercase">Ch.</Text>
                      <Text className="text-white text-xl font-black leading-6">
                        {lesson.chapterNumber}
                      </Text>
                    </View>

                    <View className="flex-1 pr-2">
                      <Text className="text-white text-base font-black leading-5">
                        {lesson.title[lang]}
                      </Text>
                      <Text className="text-slate-300 text-xs mt-1 leading-4" numberOfLines={2}>
                        {lesson.summary[lang]}
                      </Text>
                    </View>

                    <View className="bg-indigo-600/30 border border-indigo-400/40 p-2 rounded-2xl">
                      {isCompleted ? (
                        <BookOpen size={18} color="#34d399" />
                      ) : (
                        <ChevronRight size={18} color="#93c5fd" />
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
