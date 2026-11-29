import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Play, Timer } from 'lucide-react-native';
import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type OperationType,
} from '../../../shared/contracts';
import { AnimatedToggle } from '../../components/AnimatedToggle';
import { useAppStore } from '../../store/useAppStore';
import { playClickSound } from '../../utils/soundEffects';

const OPERATIONS: {
  key: OperationType;
  symbol: string;
  bgClass: string;
}[] = [
  { key: 'ADD', symbol: '+', bgClass: 'bg-emerald-600 border-emerald-300' },
  { key: 'SUB', symbol: '−', bgClass: 'bg-rose-600 border-rose-300' },
  { key: 'MUL', symbol: '×', bgClass: 'bg-amber-600 border-amber-300' },
  { key: 'DIV', symbol: '÷', bgClass: 'bg-violet-600 border-violet-300' },
  { key: 'SQRT', symbol: '√', bgClass: 'bg-cyan-600 border-cyan-300' },
  { key: 'BODMAS', symbol: '( )', bgClass: 'bg-fuchsia-600 border-fuchsia-300' },
  { key: 'MIXED', symbol: '★', bgClass: 'bg-sky-600 border-sky-300' },
];

const LEVELS: DifficultyLevel[] = [1, 2, 3];

export default function GameSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { activeProfile, soundEffectsEnabled } = useAppStore();

  const [operation, setOperation] = useState<OperationType>('MIXED');
  const [level, setLevel] = useState<DifficultyLevel>(1);
  const [timerEnabled, setTimerEnabled] = useState(true);

  // Continuous moving/floating + pulsing animation for operation symbols
  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const translateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const scale = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });

  const seconds = LEVEL_TIMER_SECONDS[level];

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
    <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 36 }}>
      {activeProfile && (
        <View className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 mb-4 flex-row justify-between items-center">
          <Text className="text-slate-200 font-bold text-sm">{activeProfile.name}</Text>
          <Text className="text-sky-400 font-extrabold text-sm">
            {t('standard', { num: activeProfile.standard })}
          </Text>
        </View>
      )}

      {/* Square Operation Buttons with Animated Moving Symbols */}
      <Text className="text-slate-300 font-bold text-sm mb-2.5">{t('chooseOperation')}</Text>
      <View className="flex-row flex-wrap justify-between mb-4">
        {OPERATIONS.map((op) => {
          const selected = operation === op.key;
          const isWide = op.key === 'MIXED';
          return (
            <Pressable
              key={op.key}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setOperation(op.key);
              }}
              style={{ width: isWide ? '100%' : '48%' }}
              className={`mb-3 py-3.5 px-3 rounded-2xl border-2 items-center justify-center ${
                selected ? op.bgClass : 'bg-slate-900 border-slate-800'
              }`}
            >
              <Animated.Text
                style={{
                  transform: selected ? [{ translateY }, { scale }] : [{ translateY: 0 }],
                }}
                className="text-white text-3xl font-black mb-1"
              >
                {op.symbol}
              </Animated.Text>
              <Text className="text-white font-bold text-xs text-center">
                {t(`op_${op.key}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Compact 5-Square Level Row (Time + Big Number Complexity) */}
      <Text className="text-slate-300 font-bold text-sm mb-2.5">{t('chooseLevel')}</Text>
      <View className="flex-row justify-between gap-2 mb-5">
        {LEVELS.map((lvl) => {
          const selected = level === lvl;
          return (
            <Pressable
              key={lvl}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setLevel(lvl);
              }}
              className={`flex-1 py-3 rounded-2xl border-2 items-center ${
                selected ? 'bg-indigo-600 border-indigo-300' : 'bg-slate-900 border-slate-800'
              }`}
            >
              <Text className="text-white font-black text-base">L{lvl}</Text>
              <Text className="text-[10px] font-bold text-slate-300 mt-0.5">
                {LEVEL_TIMER_SECONDS[lvl]}s
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Timer Toggle */}
      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-5 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-3">
          <Timer size={22} color="#38bdf8" />
          <View className="ml-3">
            <Text className="text-white font-bold text-sm">{t('timerMode')}</Text>
            <Text className="text-slate-400 text-xs mt-0.5">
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

      <Pressable
        onPress={handleStart}
        className="bg-emerald-500 border-b-4 border-emerald-700 py-4 rounded-2xl flex-row items-center justify-center active:opacity-90"
      >
        <Play size={22} color="#ffffff" />
        <Text className="text-white font-black text-lg ml-2">{t('startGame')}</Text>
      </Pressable>
    </ScrollView>
  );
}
