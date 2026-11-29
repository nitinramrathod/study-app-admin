import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpen, CheckCircle2, Cloud, HardDrive } from 'lucide-react-native';
import type { StandardNumber } from '../../../../shared/contracts';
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

  return (
    <View className="flex-1 bg-slate-950">
      <View className="py-3 border-b border-slate-900">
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
                className={`mr-2 px-4 py-2 rounded-full border ${
                  active ? 'bg-violet-600 border-violet-300' : 'bg-slate-900 border-slate-800'
                }`}
              >
                <Text className={`text-xs font-bold ${active ? 'text-white' : 'text-slate-400'}`}>
                  {t('standard', { num: s })}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 32 }}>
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
              className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4 active:opacity-90"
            >
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-2">
                  <View
                    className={`flex-row items-center px-2.5 py-1 rounded-full ${
                      isCloud ? 'bg-sky-950 border border-sky-700' : 'bg-slate-800'
                    }`}
                  >
                    {isCloud ? (
                      <Cloud size={12} color="#38bdf8" />
                    ) : (
                      <HardDrive size={12} color="#94a3b8" />
                    )}
                    <Text
                      className={`text-[10px] font-bold ml-1 ${
                        isCloud ? 'text-sky-400' : 'text-slate-300'
                      }`}
                    >
                      {isCloud ? t('otaBadge') : t('bundledBadge')}
                    </Text>
                  </View>

                  {isCompleted && (
                    <View className="flex-row items-center bg-emerald-950 border border-emerald-700 px-2.5 py-1 rounded-full">
                      <CheckCircle2 size={12} color="#34d399" />
                      <Text className="text-emerald-400 text-[10px] font-bold ml-1">
                        {t('completedBadge')}
                      </Text>
                    </View>
                  )}
                </View>

                <Text className="text-violet-400 text-xs font-bold">
                  {t('standard', { num: lesson.standard })} • Ch. {lesson.chapterNumber}
                </Text>
              </View>

              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-white text-lg font-extrabold">
                    {lesson.title[globalLanguage]}
                  </Text>
                  <Text className="text-slate-400 text-xs mt-1 leading-5">
                    {lesson.summary[globalLanguage]}
                  </Text>
                </View>
                <View className="bg-violet-600/20 p-3 rounded-2xl">
                  <BookOpen size={22} color="#a78bfa" />
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
