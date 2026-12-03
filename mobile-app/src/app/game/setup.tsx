import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, Flame, Play, Sparkles, Timer, Trophy, Zap } from 'lucide-react-native';
import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type OperationType,
} from '../../../shared/contracts';
import { AnimatedToggle } from '../../components/AnimatedToggle';
import { AVATAR_EMOJIS } from '../../components/ProfilePopupModal';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound } from '../../utils/soundEffects';

interface OpMeta {
  key: OperationType;
  symbol: string;
  sample: string;
  activeCard: string;
  idleBorder: string;
  badgeBg: string;
  symbolColor: string;
}

const OPERATIONS: OpMeta[] = [
  {
    key: 'ADD',
    symbol: '+',
    sample: '12 + 8',
    activeCard: 'bg-emerald-600 border-emerald-300 border-b-emerald-800',
    idleBorder: 'border-emerald-500/35',
    badgeBg: 'bg-emerald-500/20',
    symbolColor: 'text-emerald-300',
  },
  {
    key: 'SUB',
    symbol: '−',
    sample: '25 − 9',
    activeCard: 'bg-rose-600 border-rose-300 border-b-rose-800',
    idleBorder: 'border-rose-500/35',
    badgeBg: 'bg-rose-500/20',
    symbolColor: 'text-rose-300',
  },
  {
    key: 'MUL',
    symbol: '×',
    sample: '7 × 8',
    activeCard: 'bg-amber-600 border-amber-300 border-b-amber-800',
    idleBorder: 'border-amber-500/35',
    badgeBg: 'bg-amber-500/20',
    symbolColor: 'text-amber-300',
  },
  {
    key: 'DIV',
    symbol: '÷',
    sample: '48 ÷ 6',
    activeCard: 'bg-violet-600 border-violet-300 border-b-violet-800',
    idleBorder: 'border-violet-500/35',
    badgeBg: 'bg-violet-500/20',
    symbolColor: 'text-violet-300',
  },
  {
    key: 'SQRT',
    symbol: '√',
    sample: '√64 = 8',
    activeCard: 'bg-cyan-600 border-cyan-300 border-b-cyan-800',
    idleBorder: 'border-cyan-500/35',
    badgeBg: 'bg-cyan-500/20',
    symbolColor: 'text-cyan-300',
  },
  {
    key: 'BODMAS',
    symbol: '( )',
    sample: '(2+3) × 4',
    activeCard: 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-800',
    idleBorder: 'border-fuchsia-500/35',
    badgeBg: 'bg-fuchsia-500/20',
    symbolColor: 'text-fuchsia-300',
  },
  {
    key: 'MIXED',
    symbol: '★',
    sample: 'All Powers Combined!',
    activeCard: 'bg-sky-600 border-sky-300 border-b-sky-800',
    idleBorder: 'border-sky-500/40',
    badgeBg: 'bg-sky-500/20',
    symbolColor: 'text-sky-300',
  },
];

const LEVEL_CARDS: {
  lvl: DifficultyLevel;
  stars: string;
  tag: string;
  activeClass: string;
  badgeText: string;
}[] = [
  {
    lvl: 1,
    stars: '★',
    tag: 'Starter',
    activeClass: 'bg-emerald-600 border-emerald-300 border-b-emerald-800',
    badgeText: 'text-emerald-200',
  },
  {
    lvl: 2,
    stars: '★★',
    tag: 'Pro',
    activeClass: 'bg-amber-600 border-amber-300 border-b-amber-800',
    badgeText: 'text-amber-100',
  },
  {
    lvl: 3,
    stars: '★★★',
    tag: 'Legend',
    activeClass: 'bg-rose-600 border-rose-300 border-b-rose-800',
    badgeText: 'text-rose-100',
  },
];

export default function GameSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { activeProfile, soundEffectsEnabled } = useAppStore();

  const [operation, setOperation] = useState<OperationType>('MIXED');
  const [level, setLevel] = useState<DifficultyLevel>(1);
  const [timerEnabled, setTimerEnabled] = useState(true);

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

  const seconds = LEVEL_TIMER_SECONDS[level];
  const selectedOp = OPERATIONS.find((o) => o.key === operation) ?? OPERATIONS[6];
  const gridOps = OPERATIONS.filter((o) => o.key !== 'MIXED');
  const mixedOp = OPERATIONS.find((o) => o.key === 'MIXED')!;

  const handleStart = () => {
    playClickSound(soundEffectsEnabled);
    router.push({
      pathname: '/game/play',
      params: {
        operation,
        level: String(level),
        timer: timerEnabled ? '1' : '0',
      },
    });
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 px-5 pt-4" contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hero Mission Banner */}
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
                🎯 Math Arena Mission
              </Text>
              <Text className="text-white text-lg font-black" numberOfLines={1}>
                {activeProfile ? activeProfile.name : 'Player'}
              </Text>
            </View>
          </View>

          {activeProfile && (
            <View className="items-end gap-1">
              <View className="bg-slate-950/50 border border-indigo-300/40 px-2.5 py-1 rounded-full">
                <Text className="text-sky-200 font-black text-[11px]">
                  {t('standard', { num: activeProfile.standard })}
                </Text>
              </View>
              <View className="bg-amber-400/20 border border-amber-300/50 px-2.5 py-0.5 rounded-full flex-row items-center">
                <Trophy size={11} color="#fde68a" />
                <Text className="text-amber-200 font-black text-[10px] ml-1">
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
              {selectedOp.symbol} {t(`op_${operation}`)}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="bg-indigo-500/60 px-2 py-0.5 rounded-full">
              <Text className="text-white font-black text-[10px]">L{level}</Text>
            </View>
            <View className="bg-sky-500/40 px-2 py-0.5 rounded-full">
              <Text className="text-sky-100 font-black text-[10px]">
                {timerEnabled ? `⏱ ${seconds}s` : '♾️ Relaxed'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Step 1: Choose Operation */}
      <View className="flex-row items-center justify-between mb-2.5">
        <Text className="text-amber-300 font-black text-xs uppercase tracking-wider">
          1. {t('chooseOperation')}
        </Text>
        <Text className="text-slate-400 text-[11px] font-bold">Tap to equip</Text>
      </View>

      {/* Featured All-Star Mixed Banner */}
      {(() => {
        const selected = operation === mixedOp.key;
        return (
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setOperation(mixedOp.key);
            }}
            className={`mb-3 rounded-3xl p-4 border-2 border-b-4 flex-row items-center justify-between active:scale-[0.98] ${
              selected
                ? mixedOp.activeCard
                : `bg-slate-900 ${mixedOp.idleBorder} border-b-slate-800`
            }`}
          >
            <View className="flex-row items-center flex-1 pr-3">
              <View
                className={`w-14 h-14 rounded-2xl items-center justify-center mr-3.5 ${
                  selected ? 'bg-white/20' : mixedOp.badgeBg
                }`}
              >
                <Animated.Text
                  style={{
                    transform: selected ? [{ translateY }, { scale }] : [{ translateY: 0 }],
                  }}
                  className={`text-3xl font-black ${selected ? 'text-white' : mixedOp.symbolColor}`}
                >
                  {mixedOp.symbol}
                </Animated.Text>
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-2 mb-0.5">
                  <Text className="text-white font-black text-base">{t('op_MIXED')}</Text>
                  <View className="bg-amber-400 px-2 py-0.5 rounded-full">
                    <Text className="text-slate-950 text-[9px] font-black">ALL-STAR</Text>
                  </View>
                </View>
                <Text className={`text-xs font-semibold ${selected ? 'text-sky-100' : 'text-slate-400'}`}>
                  {mixedOp.sample}
                </Text>
              </View>
            </View>

            {selected && (
              <View className="bg-white/25 p-1.5 rounded-full">
                <Check size={16} color="#ffffff" strokeWidth={3} />
              </View>
            )}
          </Pressable>
        );
      })()}

      {/* 2-Column Operation Grid */}
      <View className="flex-row flex-wrap justify-between mb-4">
        {gridOps.map((op) => {
          const selected = operation === op.key;
          return (
            <Pressable
              key={op.key}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setOperation(op.key);
              }}
              style={{ width: '48.5%' }}
              className={`mb-3 p-3.5 rounded-3xl border-2 border-b-4 items-center active:scale-[0.97] ${
                selected ? op.activeCard : `bg-slate-900 ${op.idleBorder} border-b-slate-800`
              }`}
            >
              {selected && (
                <View className="absolute top-2.5 right-2.5 bg-white/25 p-1 rounded-full">
                  <Check size={12} color="#ffffff" strokeWidth={3} />
                </View>
              )}

              <View
                className={`w-14 h-14 rounded-2xl items-center justify-center mb-2 ${
                  selected ? 'bg-white/20' : op.badgeBg
                }`}
              >
                <Animated.Text
                  style={{
                    transform: selected ? [{ translateY }, { scale }] : [{ translateY: 0 }],
                  }}
                  className={`text-3xl font-black ${selected ? 'text-white' : op.symbolColor}`}
                >
                  {op.symbol}
                </Animated.Text>
              </View>

              <Text className="text-white font-black text-sm text-center" numberOfLines={1}>
                {t(`op_${op.key}`)}
              </Text>
              <Text
                className={`text-[11px] font-bold mt-0.5 ${
                  selected ? 'text-white/90' : 'text-slate-400'
                }`}
              >
                {op.sample}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Step 2: Challenge Level */}
      <Text className="text-sky-300 font-black text-xs uppercase tracking-wider mb-2.5">
        2. {t('chooseLevel')}
      </Text>
      <View className="flex-row justify-between gap-2.5 mb-5">
        {LEVEL_CARDS.map((item) => {
          const selected = level === item.lvl;
          return (
            <Pressable
              key={item.lvl}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setLevel(item.lvl);
              }}
              className={`flex-1 py-3.5 px-2 rounded-3xl border-2 border-b-4 items-center active:scale-[0.97] ${
                selected ? item.activeClass : 'bg-slate-900 border-slate-700 border-b-slate-800'
              }`}
            >
              <Text className="text-amber-300 text-xs font-black tracking-widest mb-1">
                {item.stars}
              </Text>
              <Text className="text-white font-black text-lg">L{item.lvl}</Text>
              <Text className={`text-[11px] font-extrabold ${selected ? item.badgeText : 'text-slate-300'}`}>
                {item.tag}
              </Text>
              <View
                className={`mt-1.5 px-2 py-0.5 rounded-full ${
                  selected ? 'bg-black/25' : 'bg-slate-800'
                }`}
              >
                <Text className="text-[10px] font-black text-white">
                  ⏱ {LEVEL_TIMER_SECONDS[item.lvl]}s
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Step 3: Timer Mode */}
      <Text className="text-emerald-300 font-black text-xs uppercase tracking-wider mb-2.5">
        3. {t('timerMode')}
      </Text>
      <View
        className={`bg-slate-900 border-2 rounded-3xl p-4 mb-6 flex-row items-center justify-between ${
          timerEnabled ? 'border-sky-400/70' : 'border-emerald-400/60'
        }`}
      >
        <View className="flex-row items-center flex-1 pr-3">
          <View
            className={`w-12 h-12 rounded-2xl items-center justify-center ${
              timerEnabled ? 'bg-sky-500/20 border border-sky-400/40' : 'bg-emerald-500/20 border border-emerald-400/40'
            }`}
          >
            {timerEnabled ? (
              <Zap size={22} color="#38bdf8" />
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
          activeColor="#0284c7"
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
          <Text className="text-emerald-100 text-[11px] font-bold flex-row items-center">
            10 Questions • Win Marks &amp; Climb Ranks!
          </Text>
        </View>
        <Flame size={20} color="#fde68a" style={{ marginLeft: 10 }} />
      </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
