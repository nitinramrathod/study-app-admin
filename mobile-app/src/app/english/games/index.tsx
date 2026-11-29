import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Play, Timer } from 'lucide-react-native';
import {
  ENGLISH_LEVEL_TIMER_SECONDS,
  type EnglishGameLevel,
  type EnglishGameType,
} from '../../../../shared/contracts';
import { AnimatedToggle } from '../../../components/AnimatedToggle';
import { useAppStore } from '../../../store/useAppStore';
import { playClickSound } from '../../../utils/soundEffects';

const GAMES: {
  key: EnglishGameType;
  symbol: string;
  title: string;
  desc: string;
  bgClass: string;
}[] = [
  {
    key: 'MISSING_WORD',
    symbol: '🧩',
    title: 'Find the Missing Word',
    desc: 'Grammar, Tenses, Articles & Context',
    bgClass: 'bg-emerald-600 border-emerald-300',
  },
  {
    key: 'SPELLING_MASTER',
    symbol: '✍️',
    title: 'Spelling Master',
    desc: 'Listen & Spell + Unscramble Puzzles',
    bgClass: 'bg-violet-600 border-violet-300',
  },
  {
    key: 'MEANING_MATCH',
    symbol: '🔄',
    title: 'English ↔ Hindi Match',
    desc: 'Fast-Paced Word Meaning Challenge',
    bgClass: 'bg-amber-600 border-amber-300',
  },
  {
    key: 'IMAGE_GUESS',
    symbol: '🖼️',
    title: 'Guess the Picture',
    desc: 'See Picture + Read Clue in EN/HI & Pick Name',
    bgClass: 'bg-sky-600 border-sky-300',
  },
];

const LEVELS: EnglishGameLevel[] = [1, 2, 3];

export default function EnglishGamesSetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { activeProfile, soundEffectsEnabled } = useAppStore();

  const [gameType, setGameType] = useState<EnglishGameType>('MISSING_WORD');
  const [level, setLevel] = useState<EnglishGameLevel>(1);
  const [timerEnabled, setTimerEnabled] = useState(true);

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
  const seconds = ENGLISH_LEVEL_TIMER_SECONDS[level];

  return (
    <ScrollView className="flex-1 bg-slate-950 px-5 pt-4" contentContainerStyle={{ paddingBottom: 36 }}>
      {activeProfile && (
        <View className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 mb-4 flex-row justify-between items-center">
          <Text className="text-slate-200 font-bold text-sm">{activeProfile.name}</Text>
          <Text className="text-violet-400 font-extrabold text-sm">
            {t('standard', { num: activeProfile.standard })}
          </Text>
        </View>
      )}

      <Text className="text-slate-300 font-bold text-sm mb-2.5">Choose English Mini-Game</Text>
      <View className="gap-3 mb-5">
        {GAMES.map((g) => {
          const selected = gameType === g.key;
          return (
            <Pressable
              key={g.key}
              onPress={() => {
                playClickSound(soundEffectsEnabled);
                setGameType(g.key);
              }}
              className={`p-4 rounded-2xl border-2 flex-row items-center justify-between ${
                selected ? g.bgClass : 'bg-slate-900 border-slate-800'
              }`}
            >
              <View className="flex-1 pr-3">
                <Text className="text-white font-black text-base">{g.title}</Text>
                <Text className="text-slate-200 text-xs mt-0.5">{g.desc}</Text>
              </View>
              <Animated.Text
                style={{ transform: [{ translateY: selected ? translateY : 0 }] }}
                className="text-3xl"
              >
                {g.symbol}
              </Animated.Text>
            </Pressable>
          );
        })}
      </View>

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
                selected ? 'bg-violet-600 border-violet-300' : 'bg-slate-900 border-slate-800'
              }`}
            >
              <Text className="text-white font-black text-base">L{lvl}</Text>
              <Text className="text-[10px] font-bold text-slate-300 mt-0.5">
                {ENGLISH_LEVEL_TIMER_SECONDS[lvl]}s
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 pr-3">
          <Timer size={22} color="#a78bfa" />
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
          activeColor="#7c3aed"
        />
      </View>

      <Pressable
        onPress={() => {
          playClickSound(soundEffectsEnabled);
          router.push({
            pathname: '/english/games/play',
            params: {
              gameType,
              level: String(level),
              timer: timerEnabled ? '1' : '0',
            },
          });
        }}
        className="bg-emerald-500 border-b-4 border-emerald-700 py-4 rounded-2xl flex-row items-center justify-center"
      >
        <Play size={22} color="#ffffff" />
        <Text className="text-white font-black text-lg ml-2">{t('startGame')}</Text>
      </Pressable>
    </ScrollView>
  );
}
