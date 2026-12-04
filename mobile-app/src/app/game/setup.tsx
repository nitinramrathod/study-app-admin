import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Cloud, Sparkles, Star, Trophy } from 'lucide-react-native';
import type { MathGameType } from '../../../shared/contracts';
import {
  getTotalLevelsForGame,
  MATH_GAME_METADATA,
} from '../../../shared/mathLevelPresets';
import { AVATAR_EMOJIS } from '../../components/ProfilePopupModal';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound } from '../../utils/soundEffects';

interface GameCardTheme {
  key: MathGameType;
  symbol: string;
  accentBg: string;
  borderClass: string;
  badgeBg: string;
  symbolColor: string;
  barClass: string;
}

const MATH_GAMES_UI: GameCardTheme[] = [
  {
    key: 'ADD',
    symbol: '+',
    accentBg: 'bg-emerald-500/20',
    borderClass: 'border-emerald-500/45 border-b-emerald-900',
    badgeBg: 'bg-emerald-600',
    symbolColor: 'text-emerald-300',
    barClass: 'bg-emerald-400',
  },
  {
    key: 'SUB',
    symbol: '−',
    accentBg: 'bg-rose-500/20',
    borderClass: 'border-rose-500/45 border-b-rose-900',
    badgeBg: 'bg-rose-600',
    symbolColor: 'text-rose-300',
    barClass: 'bg-rose-400',
  },
  {
    key: 'MUL',
    symbol: '×',
    accentBg: 'bg-amber-500/20',
    borderClass: 'border-amber-500/45 border-b-amber-900',
    badgeBg: 'bg-amber-600',
    symbolColor: 'text-amber-300',
    barClass: 'bg-amber-400',
  },
  {
    key: 'DIV',
    symbol: '÷',
    accentBg: 'bg-violet-500/20',
    borderClass: 'border-violet-500/45 border-b-violet-900',
    badgeBg: 'bg-violet-600',
    symbolColor: 'text-violet-300',
    barClass: 'bg-violet-400',
  },
  {
    key: 'SQUARE',
    symbol: 'n²',
    accentBg: 'bg-indigo-500/20',
    borderClass: 'border-indigo-500/45 border-b-indigo-900',
    badgeBg: 'bg-indigo-600',
    symbolColor: 'text-indigo-300',
    barClass: 'bg-indigo-400',
  },
  {
    key: 'SQRT',
    symbol: '√',
    accentBg: 'bg-cyan-500/20',
    borderClass: 'border-cyan-500/45 border-b-cyan-900',
    badgeBg: 'bg-cyan-600',
    symbolColor: 'text-cyan-300',
    barClass: 'bg-cyan-400',
  },
  {
    key: 'BODMAS',
    symbol: '( )',
    accentBg: 'bg-fuchsia-500/20',
    borderClass: 'border-fuchsia-500/45 border-b-fuchsia-900',
    badgeBg: 'bg-fuchsia-600',
    symbolColor: 'text-fuchsia-300',
    barClass: 'bg-fuchsia-400',
  },
  {
    key: 'MIXED',
    symbol: '★',
    accentBg: 'bg-sky-500/20',
    borderClass: 'border-sky-500/45 border-b-sky-900',
    badgeBg: 'bg-sky-600',
    symbolColor: 'text-sky-300',
    barClass: 'bg-sky-400',
  },
];

export default function GameSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeProfile,
    globalLanguage,
    soundEffectsEnabled,
    mathLevelConfigs,
    mathLevelProgress,
    isSyncingMathConfigs,
    loadMathLevelConfigs,
  } = useAppStore();

  useEffect(() => {
    void loadMathLevelConfigs();
  }, [loadMathLevelConfigs]);

  const lang = globalLanguage;

  const gameSummaries = useMemo(() => {
    return MATH_GAMES_UI.map((game) => {
      const totalLevels = getTotalLevelsForGame(mathLevelConfigs, game.key);
      const records = mathLevelProgress.filter((p) => p.game_type === game.key);
      const completedRecords = records.filter((p) => p.completed === 1);
      const completedCount = completedRecords.length;
      const highestCompleted = completedRecords.reduce((m, r) => Math.max(m, r.level), 0);
      const nextLevel = Math.min(totalLevels, highestCompleted + 1);
      const totalStars = Number(
        records.reduce((sum, r) => sum + (Number(r.best_stars) || 0), 0).toFixed(1)
      );
      const maxStars = totalLevels * 3;
      const progressPct = Math.round((completedCount / Math.max(1, totalLevels)) * 100);
      const meta = MATH_GAME_METADATA[game.key];

      return {
        ...game,
        meta,
        totalLevels,
        completedCount,
        nextLevel,
        totalStars,
        maxStars,
        progressPct,
      };
    });
  }, [mathLevelConfigs, mathLevelProgress]);

  const totalCompletedAll = gameSummaries.reduce((s, g) => s + g.completedCount, 0);
  const totalStarsAll = Number(
    gameSummaries.reduce((s, g) => s + g.totalStars, 0).toFixed(1)
  );

  const openGameLevels = (gameType: MathGameType) => {
    playClickSound(soundEffectsEnabled);
    router.push({
      pathname: '/game/levels',
      params: { gameType },
    });
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Hero Arena Banner */}
        <View className="bg-indigo-600 border-2 border-indigo-400 border-b-4 border-b-indigo-800 rounded-3xl p-4 mb-5">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center flex-1 pr-2">
              <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
                <Text className="text-3xl">
                  {activeProfile ? AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉' : '🦉'}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-amber-200 text-[11px] font-black uppercase tracking-wider">
                  100-Level Math Arena
                </Text>
                <Text className="text-white text-lg font-black" numberOfLines={1}>
                  {activeProfile ? activeProfile.name : 'Player'}
                </Text>
              </View>
            </View>

            <View className="items-end gap-1">
              <View className="bg-amber-400/20 border border-amber-300/50 px-2.5 py-1 rounded-full flex-row items-center">
                <Star size={12} color="#fde68a" fill="#fde68a" />
                <Text className="text-amber-100 font-black text-[11px] ml-1">
                  {totalStarsAll} Stars
                </Text>
              </View>
              {activeProfile && (
                <View className="bg-slate-950/45 border border-white/20 px-2.5 py-0.5 rounded-full flex-row items-center">
                  <Trophy size={11} color="#7dd3fc" />
                  <Text className="text-sky-200 font-black text-[10px] ml-1">
                    {activeProfile.total_marks} pts
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View className="bg-slate-950/45 border border-white/15 rounded-2xl px-3.5 py-2 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 pr-2">
              <Sparkles size={14} color="#fde68a" />
              <Text className="text-white font-bold text-xs ml-1.5" numberOfLines={1}>
                {totalCompletedAll} Levels Cleared Across All Games
              </Text>
            </View>
            <View className="flex-row items-center bg-sky-500/30 px-2.5 py-0.5 rounded-full">
              <Cloud size={11} color="#e0f2fe" />
              <Text className="text-sky-100 font-black text-[10px] ml-1">
                {isSyncingMathConfigs ? 'Syncing' : 'Live Rules'}
              </Text>
            </View>
          </View>
        </View>

        {/* Section Header */}
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-amber-300 font-black text-xs uppercase tracking-wider">
            {t('chooseOperation')} (Levels 1–100)
          </Text>
          <Text className="text-slate-400 text-[11px] font-bold">
            Tap a game to view levels
          </Text>
        </View>

        {/* Independent 100-Level Game Cards */}
        <View className="gap-3">
          {gameSummaries.map((game) => (
            <Pressable
              key={game.key}
              onPress={() => openGameLevels(game.key)}
              className={`bg-slate-900 border-2 border-b-4 rounded-3xl p-4 active:scale-[0.99] ${game.borderClass}`}
            >
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center flex-1">
                  <View
                    className={`w-14 h-14 rounded-2xl items-center justify-center mr-3.5 ${game.accentBg}`}
                  >
                    <Text className={`text-2xl font-black ${game.symbolColor}`}>
                      {game.symbol}
                    </Text>
                  </View>

                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <Text className="text-white font-black text-base">
                        {lang === 'hi' ? game.meta.nameHi : game.meta.nameEn}
                      </Text>
                      <View className={`px-2 py-0.5 rounded-full ${game.badgeBg}`}>
                        <Text className="text-white text-[10px] font-black">
                          Level {game.nextLevel}/{game.totalLevels}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-slate-400 text-xs font-semibold mt-0.5">
                      {game.meta.shortTag}
                    </Text>
                  </View>
                </View>

                <View className="items-end shrink-0">
                  <View className="flex-row items-center bg-amber-400/15 border border-amber-400/35 px-2.5 py-1 rounded-full mb-1">
                    <Star size={12} color="#fbbf24" fill="#fbbf24" />
                    <Text className="text-amber-300 font-black text-xs ml-1">
                      {game.totalStars}
                    </Text>
                  </View>
                  <ChevronRight size={18} color="#94a3b8" />
                </View>
              </View>

              {/* Per-Game Completion Progress Bar */}
              <View className="mt-3 pt-3 border-t border-slate-800/80">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-slate-400 text-[11px] font-bold">
                    {game.completedCount} / {game.totalLevels} Levels Completed
                  </Text>
                  <Text className="text-slate-300 text-[11px] font-black">
                    {game.progressPct}%
                  </Text>
                </View>
                <View className="h-2 bg-slate-950 rounded-full overflow-hidden">
                  <View
                    style={{ width: `${Math.max(2, game.progressPct)}%` }}
                    className={`h-full rounded-full ${game.barClass}`}
                  />
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
