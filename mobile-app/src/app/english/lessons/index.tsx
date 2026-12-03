import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookA,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cloud,
  HardDrive,
  Sparkles,
} from 'lucide-react-native';
import type { StandardNumber } from '../../../../shared/contracts';
import { LessonCardSkeleton, LessonListSkeleton } from '../../../components/SkeletonLoaders';
import { useAppStore } from '../../../store/useAppStore';
import { playClickSound } from '../../../utils/soundEffects';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function EnglishLessonsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeProfile,
    globalLanguage,
    englishLessons,
    isLoadingEnglishData,
    isSyncingEnglishData,
    completedSlugs,
    soundEffectsEnabled,
    loadEnglishData,
  } = useAppStore();

  const [selectedStd, setSelectedStd] = useState<StandardNumber>(
    activeProfile?.standard ?? 5
  );

  useEffect(() => {
    loadEnglishData(selectedStd);
  }, [loadEnglishData, selectedStd]);

  const completedInList = englishLessons.filter((l) => completedSlugs.includes(l.slug)).length;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      {/* Compact Kid-Friendly English Study Room Hero */}
      <View className="mx-4 mt-3 mb-2.5 bg-violet-600 border-2 border-violet-400 border-b-4 border-b-violet-900 rounded-3xl p-4 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-3">
          <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
            <BookA size={26} color="#0f172a" />
          </View>
          <View className="flex-1">
            <Text className="text-amber-200 text-[10px] font-black uppercase tracking-wider">
              📖 English Study Room
            </Text>
            <Text className="text-white font-black text-lg leading-6" numberOfLines={1}>
              {t('standard', { num: selectedStd })}
            </Text>
            <Text className="text-violet-100 text-[11px] font-bold mt-0.5">
              ✓ {completedInList} / {englishLessons.length} completed
            </Text>
          </View>
        </View>

        <View className="bg-slate-950/45 border border-white/20 px-3 py-1.5 rounded-2xl items-center">
          <Text className="text-amber-300 font-black text-xs">
            {englishLessons.length}
          </Text>
          <Text className="text-violet-100 text-[9px] font-bold uppercase">Lessons</Text>
        </View>
      </View>

      {/* Standard Filter Pills */}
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
                    ? 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-900'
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

      <ScrollView className="flex-1 px-4 pt-3.5" contentContainerStyle={{ paddingBottom: 32 }}>
        {isLoadingEnglishData ? (
          <LessonListSkeleton count={4} accent="violet" />
        ) : (
          <>
            {isSyncingEnglishData && (
              <LessonCardSkeleton
                accent="violet"
                syncingLabel="Checking backend for latest English lessons..."
              />
            )}
            {englishLessons.map((lesson) => {
              const isCompleted = completedSlugs.includes(lesson.slug);
              const isCloud = lesson.source === 'CLOUD_OTA';

              return (
                <Pressable
                  key={lesson.slug}
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    router.push(`/english/lessons/${lesson.slug}`);
                  }}
                  className={`bg-slate-900 border-2 border-b-4 rounded-3xl p-4 mb-3.5 active:scale-[0.99] ${
                    isCompleted
                      ? 'border-emerald-500/60 border-b-emerald-800'
                      : 'border-violet-500/40 border-b-slate-800'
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

                    <Text className="text-fuchsia-300 text-[11px] font-black shrink-0">
                      {t('standard', { num: lesson.standard })}
                    </Text>
                  </View>

                  {/* Main Body: Chapter Logo Tile + Title/Summary + Arrow */}
                  <View className="flex-row items-center">
                    <View
                      className={`w-14 h-14 rounded-2xl items-center justify-center mr-3.5 border-2 ${
                        isCompleted
                          ? 'bg-emerald-500/20 border-emerald-400/60'
                          : 'bg-violet-500/25 border-violet-400/50'
                      }`}
                    >
                      <Text className="text-[10px] font-black text-violet-200 uppercase">Ch.</Text>
                      <Text className="text-white text-xl font-black leading-6">
                        {lesson.chapterNumber}
                      </Text>
                    </View>

                    <View className="flex-1 pr-2">
                      <Text className="text-white text-base font-black leading-5">
                        {lesson.title[globalLanguage]}
                      </Text>
                      <Text className="text-slate-300 text-xs mt-1 leading-4" numberOfLines={2}>
                        {lesson.summary[globalLanguage]}
                      </Text>
                    </View>

                    <View className="bg-violet-600/30 border border-violet-400/40 p-2 rounded-2xl">
                      {isCompleted ? (
                        <BookOpen size={18} color="#34d399" />
                      ) : (
                        <ChevronRight size={18} color="#d8b4fe" />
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
