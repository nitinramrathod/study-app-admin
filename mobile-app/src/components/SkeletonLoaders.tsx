import { useEffect, useRef } from 'react';
import { Animated, ScrollView, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function SkeletonBox({
  className = '',
  style,
}: {
  className?: string;
  style?: ViewStyle;
}) {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ opacity }, style]}
      className={`bg-slate-800 ${className}`}
    />
  );
}

export function LessonCardSkeleton({
  accent = 'sky',
  syncingLabel,
}: {
  accent?: 'sky' | 'violet';
  syncingLabel?: string;
}) {
  const iconBg = accent === 'violet' ? 'bg-violet-900/40' : 'bg-indigo-900/40';
  const badgeBg = accent === 'violet' ? 'bg-violet-950/80' : 'bg-sky-950/80';

  return (
    <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4">
      {syncingLabel && (
        <View className="flex-row items-center mb-2.5">
          <View className="w-2 h-2 rounded-full bg-sky-400 mr-2" />
          <Text className="text-sky-300 text-[11px] font-bold">{syncingLabel}</Text>
        </View>
      )}

      {/* Top Badge + Standard/Chapter Meta Row */}
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2">
          <SkeletonBox className={`w-20 h-5 rounded-full ${badgeBg}`} />
          <SkeletonBox className="w-16 h-5 rounded-full" />
        </View>
        <SkeletonBox className="w-24 h-4 rounded-lg" />
      </View>

      {/* Title, Summary & Right Book Icon Box */}
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <SkeletonBox className="w-4/5 h-5 rounded-lg mb-2.5" />
          <SkeletonBox className="w-full h-3 rounded-md mb-1.5" />
          <SkeletonBox className="w-2/3 h-3 rounded-md" />
        </View>
        <SkeletonBox className={`w-12 h-12 rounded-2xl ${iconBg}`} />
      </View>
    </View>
  );
}

export function LessonListSkeleton({
  count = 4,
  accent = 'sky',
}: {
  count?: number;
  accent?: 'sky' | 'violet';
}) {
  return (
    <View>
      {Array.from({ length: count }).map((_, idx) => (
        <LessonCardSkeleton key={idx} accent={accent} />
      ))}
    </View>
  );
}

export function LessonDetailSkeleton({ accent = 'sky' }: { accent?: 'sky' | 'violet' }) {
  const quizContainerClass =
    accent === 'violet'
      ? 'bg-violet-950/30 border border-violet-800/60'
      : 'bg-indigo-950/30 border border-indigo-800/60';

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 bg-slate-950 px-5 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
      {/* Title & Summary */}
      <SkeletonBox className="w-3/4 h-7 rounded-xl mb-2.5" />
      <SkeletonBox className="w-full h-3.5 rounded-md mb-1.5" />
      <SkeletonBox className="w-5/6 h-3.5 rounded-md mb-4" />

      {/* Read Lesson Aloud Button Skeleton */}
      <SkeletonBox className="w-full h-12 rounded-2xl mb-5 bg-sky-900/40" />

      {/* Video Lesson Card Skeleton */}
      <View className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden mb-5">
        <View className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex-row items-center">
          <SkeletonBox className="w-4 h-4 rounded-full mr-2" />
          <SkeletonBox className="w-28 h-3.5 rounded-md" />
        </View>
        <SkeletonBox className="w-full h-44 rounded-none" />
      </View>

      {/* Sections / Theory Points Cards */}
      {[0, 1].map((idx) => (
        <View
          key={idx}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-5 mb-4"
        >
          <SkeletonBox className="w-1/2 h-5 rounded-lg mb-3" />
          <SkeletonBox className="w-full h-3.5 rounded-md mb-2" />
          <SkeletonBox className="w-11/12 h-3.5 rounded-md mb-2" />
          <SkeletonBox className="w-4/5 h-3.5 rounded-md mb-2" />
          <SkeletonBox className="w-3/5 h-3.5 rounded-md" />
          <SkeletonBox className="w-full h-11 rounded-2xl mt-3 bg-slate-950" />
        </View>
      ))}

      {/* Solved Examples Card */}
      <View className="mb-6">
        <SkeletonBox className="w-40 h-5 rounded-lg mb-3" />
        <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5">
          <SkeletonBox className="w-5/6 h-4 rounded-md mb-3" />
          <SkeletonBox className="w-3/4 h-3 rounded-md mb-1.5" />
          <SkeletonBox className="w-2/3 h-3 rounded-md mb-3" />
          <SkeletonBox className="w-24 h-4 rounded-md" />
        </View>
      </View>

      {/* Practice Quiz Card */}
      <View className={`${quizContainerClass} rounded-3xl p-5`}>
        <SkeletonBox className="w-48 h-5 rounded-lg mb-4" />
        <SkeletonBox className="w-11/12 h-4 rounded-md mb-3" />
        <View className="flex-row flex-wrap gap-2 mb-4">
          <SkeletonBox className="w-20 h-9 rounded-xl" />
          <SkeletonBox className="w-20 h-9 rounded-xl" />
          <SkeletonBox className="w-20 h-9 rounded-xl" />
          <SkeletonBox className="w-20 h-9 rounded-xl" />
        </View>
        <SkeletonBox className="w-full h-12 rounded-2xl" />
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function VocabCardSkeleton() {
  return (
    <View className="bg-slate-900 border-2 border-slate-800 rounded-3xl p-5 mb-4">
      {/* Top Counter & Prev/Next Controls */}
      <View className="flex-row items-center justify-between mb-4">
        <SkeletonBox className="w-24 h-4 rounded-md" />
        <View className="flex-row gap-2">
          <SkeletonBox className="w-16 h-8 rounded-xl" />
          <SkeletonBox className="w-24 h-8 rounded-xl" />
        </View>
      </View>

      {/* Word Title, POS Pill & Speaker Button */}
      <View className="flex-row items-start justify-between mb-3">
        <View className="flex-1 pr-3">
          <View className="flex-row items-center gap-2 mb-2">
            <SkeletonBox className="w-36 h-7 rounded-xl" />
            <SkeletonBox className="w-16 h-5 rounded-full" />
          </View>
          <SkeletonBox className="w-32 h-3.5 rounded-md" />
        </View>
        <SkeletonBox className="w-11 h-11 rounded-2xl bg-sky-900/40" />
      </View>

      {/* Hindi Meaning Box */}
      <SkeletonBox className="w-full h-12 rounded-2xl mb-4 bg-slate-950" />

      {/* 5 Example Sentences */}
      <SkeletonBox className="w-36 h-3.5 rounded-md mb-2.5" />
      {[0, 1, 2, 3, 4].map((idx) => (
        <View key={idx} className="bg-slate-950 border border-slate-800 rounded-2xl p-3 mb-2">
          <SkeletonBox className="w-11/12 h-3.5 rounded-md mb-1.5" />
          <SkeletonBox className="w-3/4 h-3 rounded-md" />
        </View>
      ))}

      {/* Mark as Learned CTA */}
      <SkeletonBox className="w-full h-12 rounded-2xl mt-3 bg-fuchsia-900/40" />
    </View>
  );
}

export function DictionaryResultSkeleton() {
  return (
    <View className="mt-3 bg-slate-950 border border-sky-500/30 rounded-2xl p-3.5">
      <View className="flex-row items-center justify-between mb-2">
        <SkeletonBox className="w-40 h-5 rounded-lg" />
        <SkeletonBox className="w-9 h-9 rounded-xl bg-sky-900/40" />
      </View>
      <SkeletonBox className="w-20 h-3 rounded-md mb-2" />
      <SkeletonBox className="w-full h-3.5 rounded-md mb-1.5" />
      <SkeletonBox className="w-4/5 h-3.5 rounded-md" />
    </View>
  );
}
