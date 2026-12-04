import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Lock, Play, Sparkles, Star, Timer, Zap } from 'lucide-react-native';
import type { MathGameType, MathLevelConfigPayload } from '../../../shared/contracts';
import {
  DEFAULT_MATH_LEVEL_CONFIGS,
  getTotalLevelsForGame,
  MATH_GAME_METADATA,
  resolveMathLevelConfig,
} from '../../../shared/mathLevelPresets';
import { AnimatedToggle } from '../../components/AnimatedToggle';
import { StarRatingRow } from '../../components/StarRatingRow';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound } from '../../utils/soundEffects';

interface LevelBandGroup {
  key: string;
  startLevel: number;
  endLevel: number;
  label: string;
  description: string;
  levels: number[];
}

export default function GameLevelsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ gameType?: string }>();
  const gameType = ((params.gameType as MathGameType) || 'ADD') as MathGameType;

  const {
    globalLanguage,
    soundEffectsEnabled,
    mathLevelConfigs,
    mathLevelProgress,
    loadMathLevelConfigs,
  } = useAppStore();

  const [timerEnabled, setTimerEnabled] = useState(true);

  useEffect(() => {
    void loadMathLevelConfigs();
  }, [loadMathLevelConfigs]);

  const lang = globalLanguage;
  const meta = MATH_GAME_METADATA[gameType] ?? MATH_GAME_METADATA.ADD;
  const totalLevels = getTotalLevelsForGame(mathLevelConfigs, gameType);

  const progressByLevel = useMemo(() => {
    const map = new Map<
      number,
      { completed: boolean; bestStars: number; bestAccuracy: number }
    >();
    for (const row of mathLevelProgress) {
      if (row.game_type === gameType) {
        map.set(row.level, {
          completed: row.completed === 1,
          bestStars: Number(row.best_stars) || 0,
          bestAccuracy: row.best_accuracy_pct || 0,
        });
      }
    }
    return map;
  }, [mathLevelProgress, gameType]);

  const completedCount = useMemo(
    () => Array.from(progressByLevel.values()).filter((v) => v.completed).length,
    [progressByLevel]
  );

  const highestCompleted = useMemo(() => {
    let maxLvl = 0;
    progressByLevel.forEach((v, lvl) => {
      if (v.completed && lvl > maxLvl) maxLvl = lvl;
    });
    return maxLvl;
  }, [progressByLevel]);

  const maxUnlockedLevel = Math.min(totalLevels, highestCompleted + 1);
  const totalStarsEarned = useMemo(() => {
    let sum = 0;
    progressByLevel.forEach((v) => {
      sum += v.bestStars;
    });
    return Number(sum.toFixed(1));
  }, [progressByLevel]);

  // Build sorted chapter bands from active configs (falling back cleanly if gaps exist)
  const levelBands = useMemo<LevelBandGroup[]>(() => {
    const source: MathLevelConfigPayload[] = (
      mathLevelConfigs.length > 0 ? mathLevelConfigs : DEFAULT_MATH_LEVEL_CONFIGS
    )
      .filter((c) => c.gameType === gameType && c.isPublished !== false)
      .sort((a, b) => a.startLevel - b.startLevel || a.endLevel - b.endLevel);

    const groups: LevelBandGroup[] = [];
    const seenLevel = new Set<number>();

    for (const cfg of source) {
      const levels: number[] = [];
      for (let l = Math.max(1, cfg.startLevel); l <= Math.min(totalLevels, cfg.endLevel); l++) {
        if (!seenLevel.has(l)) {
          seenLevel.add(l);
          levels.push(l);
        }
      }
      if (levels.length > 0) {
        groups.push({
          key: cfg.id,
          startLevel: levels[0],
          endLevel: levels[levels.length - 1],
          label: cfg.label,
          description: cfg.description || '',
          levels,
        });
      }
    }

    // Cover any uncovered levels up to totalLevels using resolved rules
    const missing: number[] = [];
    for (let l = 1; l <= totalLevels; l++) {
      if (!seenLevel.has(l)) missing.push(l);
    }
    if (missing.length > 0) {
      groups.push({
        key: 'remaining_levels',
        startLevel: missing[0],
        endLevel: missing[missing.length - 1],
        label: 'Additional Progression Levels',
        description: 'Auto-configured challenge levels',
        levels: missing,
      });
    }

    groups.sort((a, b) => a.startLevel - b.startLevel);
    return groups;
  }, [gameType, mathLevelConfigs, totalLevels]);

  const nextLevelConfig = resolveMathLevelConfig(mathLevelConfigs, gameType, maxUnlockedLevel);

  const launchLevel = (lvl: number) => {
    playClickSound(soundEffectsEnabled);
    router.push({
      pathname: '/game/play',
      params: {
        operation: gameType,
        level: String(lvl),
        timer: timerEnabled ? '1' : '0',
      },
    });
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <Stack.Screen
        options={{
          title: `${lang === 'hi' ? meta.nameHi : meta.nameEn} • 1–${totalLevels}`,
        }}
      />

      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 42 }}>
        {/* Game Progress Summary Hero */}
        <View className="bg-indigo-600 border-2 border-indigo-400 border-b-4 border-b-indigo-800 rounded-3xl p-4 mb-4">
          <View className="flex-row items-center justify-between gap-3 mb-3">
            <View className="flex-row items-center flex-1">
              <View className="w-12 h-12 rounded-2xl bg-white/20 border border-white/30 items-center justify-center mr-3">
                <Text className="text-white text-2xl font-black">{meta.symbol}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-amber-200 text-[10px] font-black uppercase tracking-wider">
                  Sequential Level Map (1–{totalLevels})
                </Text>
                <Text className="text-white text-lg font-black" numberOfLines={1}>
                  {lang === 'hi' ? meta.nameHi : meta.nameEn}
                </Text>
              </View>
            </View>

            <View className="items-end">
              <View className="bg-amber-400/20 border border-amber-300/50 px-3 py-1 rounded-full flex-row items-center">
                <Star size={12} color="#fde68a" fill="#fde68a" />
                <Text className="text-amber-100 font-black text-xs ml-1">
                  {totalStarsEarned} / {totalLevels * 3}
                </Text>
              </View>
              <Text className="text-indigo-100 text-[10px] font-bold mt-1">
                {completedCount}/{totalLevels} Completed
              </Text>
            </View>
          </View>

          {/* Continue Next Unlocked Level CTA */}
          <Pressable
            onPress={() => launchLevel(maxUnlockedLevel)}
            className="bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 rounded-2xl px-4 py-3 flex-row items-center justify-between active:opacity-90"
          >
            <View className="flex-row items-center flex-1 pr-2">
              <View className="w-9 h-9 rounded-xl bg-white/20 items-center justify-center mr-3">
                <Play size={18} color="#ffffff" fill="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-white font-black text-sm">
                  Play Level {maxUnlockedLevel}
                </Text>
                <Text className="text-emerald-100 text-[11px] font-semibold" numberOfLines={1}>
                  {nextLevelConfig.label} • {nextLevelConfig.questionsPerLevel} Qs
                </Text>
              </View>
            </View>
            <Sparkles size={18} color="#fde68a" />
          </Pressable>
        </View>

        {/* Optional Timer Toggle */}
        <View
          className={`bg-slate-900 border-2 rounded-2xl px-4 py-3 mb-5 flex-row items-center justify-between ${
            timerEnabled ? 'border-sky-400/60' : 'border-emerald-400/50'
          }`}
        >
          <View className="flex-row items-center flex-1 pr-3">
            <View
              className={`w-10 h-10 rounded-xl items-center justify-center ${
                timerEnabled ? 'bg-sky-500/20' : 'bg-emerald-500/20'
              }`}
            >
              {timerEnabled ? (
                <Zap size={18} color="#38bdf8" />
              ) : (
                <Timer size={18} color="#34d399" />
              )}
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-white font-black text-xs">
                {timerEnabled ? 'Speed Timer Active' : 'Relaxed Practice Mode'}
              </Text>
              <Text className="text-slate-400 text-[11px] font-semibold">
                {timerEnabled ? t('timerOn', { sec: nextLevelConfig.timeLimitSeconds }) : t('timerOff')}
              </Text>
            </View>
          </View>
          <AnimatedToggle
            value={timerEnabled}
            onValueChange={(next) => {
              playClickSound(soundEffectsEnabled);
              setTimerEnabled(next);
            }}
            activeColor="#0284c7"
          />
        </View>

        {/* Level Bands */}
        {levelBands.map((band) => {
          const bandCompletedCount = band.levels.filter((l) => progressByLevel.get(l)?.completed).length;
          const bandStarsEarned = band.levels.reduce(
            (sum, l) => sum + (progressByLevel.get(l)?.bestStars ?? 0),
            0
          );
          const bandAttempted = bandCompletedCount > 0;

          return (
          <View
            key={band.key}
            className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 mb-4"
          >
            <View className="flex-row items-center justify-between gap-2 mb-1">
              <Text className="text-white font-black text-sm flex-1">{band.label}</Text>
              <View className="bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-0.5 rounded-full">
                <Text className="text-indigo-200 font-black text-[10px]">
                  Levels {band.startLevel}–{band.endLevel}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between gap-2 mb-2">
              {!bandAttempted ? (
                <View className="flex-row items-center gap-2 bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-full">
                  <StarRatingRow stars={0} size={11} gap={1} />
                  <Text className="text-slate-300 text-[10px] font-bold">
                    Not attempted level • Start at #{band.startLevel}
                  </Text>
                </View>
              ) : (
                <View className="flex-row items-center gap-2 bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1 rounded-full">
                  <Star size={11} color="#fbbf24" fill="#fbbf24" />
                  <Text className="text-emerald-200 text-[10px] font-bold">
                    {Number(bandStarsEarned.toFixed(1))} / {band.levels.length * 3} ★ • {bandCompletedCount}/{band.levels.length} done
                  </Text>
                </View>
              )}
            </View>

            {band.description ? (
              <Text className="text-slate-400 text-xs mb-3">{band.description}</Text>
            ) : (
              <View className="mb-2" />
            )}

            <View className="flex-row flex-wrap gap-2">
              {band.levels.map((lvl) => {
                const stat = progressByLevel.get(lvl);
                const completed = Boolean(stat?.completed);
                const isBandFirst = lvl === band.startLevel;
                const prevCompleted = lvl > 1 && Boolean(progressByLevel.get(lvl - 1)?.completed);
                const unlocked = isBandFirst || prevCompleted || completed;
                const isPlayableCurrent = unlocked && !completed;
                const stars = stat?.bestStars ?? 0;

                return (
                  <Pressable
                    key={lvl}
                    disabled={!unlocked}
                    onPress={() => launchLevel(lvl)}
                    style={{ width: '18.2%' }}
                    className={`py-2.5 px-1 rounded-2xl border-2 items-center justify-center ${
                      !unlocked
                        ? 'bg-slate-950/70 border-slate-800/70 opacity-60'
                        : isPlayableCurrent
                        ? 'bg-sky-600/25 border-sky-400'
                        : completed
                        ? 'bg-emerald-950/60 border-emerald-500/50'
                        : 'bg-slate-800 border-slate-600'
                    }`}
                  >
                    <Text
                      className={`text-sm font-black mb-1 ${
                        !unlocked
                          ? 'text-slate-500'
                          : isPlayableCurrent
                          ? 'text-sky-200'
                          : 'text-white'
                      }`}
                    >
                      {lvl}
                    </Text>

                    {!unlocked ? (
                      <Lock size={12} color="#64748b" />
                    ) : completed ? (
                      <StarRatingRow stars={stars} size={10} gap={1} />
                    ) : (
                      <View className="bg-sky-500 px-1.5 py-0.5 rounded-full">
                        <Text className="text-[8px] font-black text-white">PLAY</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
