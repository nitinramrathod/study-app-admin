import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, Flame, Play, Sparkles, Timer, Trophy, Zap } from 'lucide-react-native';
import {
  ENGLISH_LEVEL_TIMER_SECONDS,
  type EnglishGameType,
} from '../../../../shared/contracts';
import { AnimatedToggle } from '../../../components/AnimatedToggle';
import { AVATAR_EMOJIS } from '../../../components/ProfilePopupModal';
import { getEnglishGameProgressSummary } from '../../../db/database';
import { useAppStore } from '../../../store/useAppStore';
import { playClickSound } from '../../../utils/soundEffects';

interface EnglishGameMeta {
  key: EnglishGameType;
  symbol: string;
  title: string;
  desc: string;
  activeCard: string;
  idleBorder: string;
  badgeBg: string;
}

const GAMES: EnglishGameMeta[] = [
  {
    key: 'MISSING_WORD',
    symbol: '🧩',
    title: 'Missing Word',
    desc: 'Grammar, Tenses & Context',
    activeCard: 'bg-emerald-600 border-emerald-300 border-b-emerald-800',
    idleBorder: 'border-emerald-500/35',
    badgeBg: 'bg-emerald-500/20',
  },
  {
    key: 'SPELLING_MASTER',
    symbol: '✍️',
    title: 'Spelling Master',
    desc: 'Spell & Unscramble',
    activeCard: 'bg-violet-600 border-violet-300 border-b-violet-800',
    idleBorder: 'border-violet-500/35',
    badgeBg: 'bg-violet-500/20',
  },
  {
    key: 'MEANING_MATCH',
    symbol: '🔄',
    title: 'Meaning Match',
    desc: 'English ↔ Hindi Words',
    activeCard: 'bg-amber-600 border-amber-300 border-b-amber-800',
    idleBorder: 'border-amber-500/35',
    badgeBg: 'bg-amber-500/20',
  },
  {
    key: 'IMAGE_GUESS',
    symbol: '🖼️',
    title: 'Guess Picture',
    desc: 'Image + EN/HI Clues',
    activeCard: 'bg-sky-600 border-sky-300 border-b-sky-800',
    idleBorder: 'border-sky-500/35',
    badgeBg: 'bg-sky-500/20',
  },
];

const DEFAULT_ENGLISH_TIMER = ENGLISH_LEVEL_TIMER_SECONDS[2];

export default function EnglishGamesSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { activeProfile, soundEffectsEnabled } = useAppStore();

  const [gameType, setGameType] = useState<EnglishGameType>('MISSING_WORD');
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [progressSummary, setProgressSummary] = useState<
    Record<EnglishGameType, { completed: number; totalDb: number }>
  >({
    MISSING_WORD: { completed: 0, totalDb: 0 },
    SPELLING_MASTER: { completed: 0, totalDb: 0 },
    MEANING_MATCH: { completed: 0, totalDb: 0 },
    IMAGE_GUESS: { completed: 0, totalDb: 0 },
  });

  useFocusEffect(
    useCallback(() => {
      if (!activeProfile?.id) return;
      getEnglishGameProgressSummary(activeProfile.id)
        .then(setProgressSummary)
        .catch(() => {});
    }, [activeProfile?.id])
  );

  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const translateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const scale = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });

  const seconds = DEFAULT_ENGLISH_TIMER;
  const selectedGame = GAMES.find((g) => g.key === gameType) ?? GAMES[0];

  const handleStart = () => {
    playClickSound(soundEffectsEnabled);
    router.push({
      pathname: '/english/games/play',
      params: {
        gameType,
        timer: timerEnabled ? '1' : '0',
      },
    });
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hero Mission Banner */}
      <View className="bg-fuchsia-700 border-2 border-fuchsia-400 border-b-4 border-b-fuchsia-900 rounded-3xl p-4 mb-5">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center flex-1 pr-2">
            <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
              <Text className="text-3xl">
                {activeProfile ? AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉' : '🦉'}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-amber-200 text-[11px] font-black uppercase tracking-wider">
                🎯 English Arena Mission
              </Text>
              <Text className="text-white text-lg font-black" numberOfLines={1}>
                {activeProfile ? activeProfile.name : 'Player'}
              </Text>
            </View>
          </View>

          {activeProfile && (
            <View className="items-end gap-1">
              <View className="bg-amber-400/20 border border-amber-300/50 px-3 py-1 rounded-full flex-row items-center">
                <Trophy size={12} color="#fde68a" />
                <Text className="text-amber-200 font-black text-xs ml-1">
                  {activeProfile.total_marks} pts
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Live Equipped Quest Pill */}
        <View className="bg-slate-950/45 border border-white/15 rounded-2xl px-3.5 py-2 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 pr-2">
            <Sparkles size={14} color="#fde68a" />
            <Text className="text-white font-bold text-xs ml-1.5" numberOfLines={1}>
              {selectedGame.symbol} {selectedGame.title}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="bg-sky-500/40 px-2.5 py-0.5 rounded-full">
              <Text className="text-sky-100 font-black text-[10px]">
                {timerEnabled ? `⏱ ${seconds}s` : '♾️ Relaxed'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Step 1: Choose English Game */}
      <View className="flex-row items-center justify-between mb-2.5">
        <Text className="text-amber-300 font-black text-xs uppercase tracking-wider">
          1. Choose English Game
        </Text>
        <Text className="text-slate-400 text-[11px] font-bold">Tap to play</Text>
      </View>

      <View className="flex-row flex-wrap justify-between mb-4">
        {GAMES.map((g) => {
          const selected = gameType === g.key;
          return (
            <Pressable
              key={g.key}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setGameType(g.key);
              }}
              style={{ width: '48.5%' }}
              className={`mb-3 p-3.5 rounded-3xl border-2 border-b-4 items-center active:scale-[0.97] ${
                selected ? g.activeCard : `bg-slate-900 ${g.idleBorder} border-b-slate-800`
              }`}
            >
              {selected && (
                <View className="absolute top-2.5 right-2.5 bg-white/25 p-1 rounded-full">
                  <Check size={12} color="#ffffff" strokeWidth={3} />
                </View>
              )}

              <View
                className={`w-14 h-14 rounded-2xl items-center justify-center mb-2 ${
                  selected ? 'bg-white/20' : g.badgeBg
                }`}
              >
                <Animated.Text
                  style={{
                    transform: selected ? [{ translateY }, { scale }] : [{ translateY: 0 }],
                  }}
                  className="text-3xl"
                >
                  {g.symbol}
                </Animated.Text>
              </View>

              <Text className="text-white font-black text-sm text-center" numberOfLines={1}>
                {g.title}
              </Text>
              <Text
                className={`text-[11px] font-bold mt-0.5 text-center ${
                  selected ? 'text-white/90' : 'text-slate-400'
                }`}
                numberOfLines={2}
              >
                {g.desc}
              </Text>
              {(progressSummary[g.key].totalDb > 0 || progressSummary[g.key].completed > 0) && (
                <View
                  className={`mt-1.5 px-2.5 py-0.5 rounded-full ${
                    selected ? 'bg-slate-950/35' : 'bg-slate-800'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-extrabold ${
                      selected ? 'text-amber-200' : 'text-sky-300'
                    }`}
                  >
                    {progressSummary[g.key].totalDb > 0
                      ? `${progressSummary[g.key].completed} / ${progressSummary[g.key].totalDb} done`
                      : `${progressSummary[g.key].completed} done`}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Step 2: Timer Mode */}
      <Text className="text-emerald-300 font-black text-xs uppercase tracking-wider mb-2.5">
        2. {t('timerMode')}
      </Text>
      <View
        className={`bg-slate-900 border-2 rounded-3xl p-4 mb-6 flex-row items-center justify-between ${
          timerEnabled ? 'border-fuchsia-400/70' : 'border-emerald-400/60'
        }`}
      >
        <View className="flex-row items-center flex-1 pr-3">
          <View
            className={`w-12 h-12 rounded-2xl items-center justify-center ${
              timerEnabled
                ? 'bg-fuchsia-500/20 border border-fuchsia-400/40'
                : 'bg-emerald-500/20 border border-emerald-400/40'
            }`}
          >
            {timerEnabled ? (
              <Zap size={22} color="#e879f9" />
            ) : (
              <Timer size={22} color="#34d399" />
            )}
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-white font-black text-sm">
              {timerEnabled ? '⚡ Speed Challenge' : '🧘 Relaxed Practice'}
            </Text>
            <Text className="text-slate-300 text-xs font-semibold mt-0.5">
              {timerEnabled ? t('timerOn', { sec: seconds }) : t('timerOff')}
            </Text>
          </View>
        </View>
        <AnimatedToggle
          value={timerEnabled}
          onValueChange={(next) => {
            playClickSound(soundEffectsEnabled);
            setTimerEnabled(next);
          }}
          activeColor="#a21caf"
        />
      </View>

      {/* Arcade Launch Button */}
      <Pressable
        onPress={handleStart}
        className="bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 py-4 px-5 rounded-3xl flex-row items-center justify-center active:opacity-90"
      >
        <View className="bg-white/20 p-2 rounded-2xl mr-3">
          <Play size={22} color="#ffffff" fill="#ffffff" />
        </View>
        <View>
          <Text className="text-white font-black text-lg">{t('startGame')}</Text>
          <Text className="text-emerald-100 text-[11px] font-bold">
            10 Questions • Win Marks &amp; Build Streaks!
          </Text>
        </View>
        <Flame size={20} color="#fde68a" style={{ marginLeft: 10 }} />
      </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
