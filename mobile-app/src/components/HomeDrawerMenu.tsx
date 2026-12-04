import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import {
  Bell,
  Check,
  Cloud,
  ExternalLink,
  Gamepad2,
  Globe,
  Music,
  RefreshCw,
  Sparkles,
  Trophy,
  Volume2,
  X,
} from 'lucide-react-native';
import type { LanguageCode, ReminderFrequency, ReminderSubject } from '../../shared/contracts';
import type { ProfileRecord } from '../db/database';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { playClickSound } from '../utils/soundEffects';
import { AnimatedToggle } from './AnimatedToggle';
import { AVATAR_EMOJIS } from './ProfilePopupModal';

const APP_ICON = require('../../assets/favicon.png');

interface HomeDrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  isEnglishMode: boolean;
  activeProfile: ProfileRecord;
  cloudRank?: { rank: number; totalInStandard: number } | null;
  globalLanguage: LanguageCode;
  soundEffectsEnabled: boolean;
  backgroundMusicEnabled: boolean;
  speechEnabled: boolean;
  reminderFrequency: ReminderFrequency;
  reminderSubject: ReminderSubject;
  onToggleSound: (next: boolean) => void;
  onToggleBackgroundMusic: (next: boolean) => void;
  onToggleSpeech: (next: boolean) => void;
  onChangeLanguage: (code: LanguageCode) => Promise<void>;
  onChangeDailyWordTarget: (target: number) => Promise<void>;
  onChangeReminder: (freq: ReminderFrequency, subj: ReminderSubject) => void;
  onSyncAll: () => Promise<boolean>;
}

const SOCIAL_LINKS = [
  {
    key: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/protonitylearn',
    btnClass: 'bg-pink-600 border-b-4 border-pink-800',
  },
  {
    key: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/protonitylearn',
    btnClass: 'bg-blue-600 border-b-4 border-blue-800',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    url: 'https://www.youtube.com/@protonitylearn',
    btnClass: 'bg-red-600 border-b-4 border-red-800',
  },
  {
    key: 'twitter',
    label: 'Twitter',
    url: 'https://twitter.com/protonitylearn',
    btnClass: 'bg-sky-500 border-b-4 border-sky-700',
  },
] as const;

function SocialBrandIcon({ kind }: { kind: (typeof SOCIAL_LINKS)[number]['key'] }) {
  switch (kind) {
    case 'instagram':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="3" width="18" height="18" rx="5" stroke="#ffffff" strokeWidth="2.2" />
          <Circle cx="12" cy="12" r="4" stroke="#ffffff" strokeWidth="2.2" />
          <Circle cx="17.2" cy="6.8" r="1.2" fill="#ffffff" />
        </Svg>
      );
    case 'facebook':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M14.5 21v-8h2.6l.4-3h-3V8.1c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V10H8.7v3h2.6v8h3.2z"
            fill="#ffffff"
          />
        </Svg>
      );
    case 'youtube':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Rect x="2.5" y="5" width="19" height="14" rx="4" stroke="#ffffff" strokeWidth="2.1" />
          <Path d="M10 9.2l5.5 2.8-5.5 2.8V9.2z" fill="#ffffff" />
        </Svg>
      );
    case 'twitter':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M21.5 6.6c-.7.3-1.4.5-2.2.6.8-.5 1.4-1.2 1.7-2.1-.7.4-1.6.8-2.4.9-.7-.7-1.7-1.2-2.8-1.2-2.1 0-3.8 1.7-3.8 3.8 0 .3 0 .6.1.9-3.2-.2-6-1.7-7.9-4-.3.6-.5 1.2-.5 1.9 0 1.3.7 2.5 1.7 3.2-.6 0-1.2-.2-1.7-.5v.1c0 1.8 1.3 3.4 3.1 3.7-.3.1-.7.1-1 .1-.2 0-.5 0-.7-.1.5 1.5 1.9 2.6 3.6 2.6-1.3 1-3 1.6-4.8 1.6-.3 0-.6 0-.9-.1 1.7 1.1 3.7 1.7 5.9 1.7 7.1 0 11-5.9 11-11v-.5c.8-.5 1.4-1.2 1.9-2z"
            fill="#ffffff"
          />
        </Svg>
      );
  }
}

export function HomeDrawerMenu({
  visible,
  onClose,
  isEnglishMode,
  activeProfile,
  cloudRank,
  globalLanguage,
  soundEffectsEnabled,
  backgroundMusicEnabled,
  speechEnabled,
  reminderFrequency,
  reminderSubject,
  onToggleSound,
  onToggleBackgroundMusic,
  onToggleSpeech,
  onChangeLanguage,
  onChangeDailyWordTarget,
  onChangeReminder,
  onSyncAll,
}: HomeDrawerMenuProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [syncState, setSyncState] = useState<'IDLE' | 'SYNCING' | 'SUCCESS' | 'OFFLINE'>('IDLE');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(-340)).current;
  const liquidFillAnim = useRef(new Animated.Value(0)).current;
  const waveShiftAnim = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waveLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const spinLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      waveLoopRef.current?.stop();
      spinLoopRef.current?.stop();
    };
  }, []);

  const handleLiquidSyncPress = async () => {
    if (syncState === 'SYNCING') return;
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    playClickSound(soundEffectsEnabled);

    setSyncState('SYNCING');
    setSyncStatusMsg('Syncing...');
    liquidFillAnim.setValue(0.08);
    waveShiftAnim.setValue(0);
    spinAnim.setValue(0);

    waveLoopRef.current = Animated.loop(
      Animated.timing(waveShiftAnim, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    spinLoopRef.current = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    waveLoopRef.current.start();
    spinLoopRef.current.start();

    Animated.timing(liquidFillAnim, {
      toValue: 0.78,
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const ok = await onSyncAll();

    Animated.timing(liquidFillAnim, {
      toValue: 1,
      duration: 380,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      waveLoopRef.current?.stop();
      spinLoopRef.current?.stop();
      setSyncState(ok ? 'SUCCESS' : 'OFFLINE');
      setSyncStatusMsg(ok ? 'Updated lessons & stars!' : 'Offline — saved locally');

      resetTimerRef.current = setTimeout(() => {
        Animated.timing(liquidFillAnim, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }).start(() => {
          setSyncState('IDLE');
        });
      }, 2200);
    });
  };

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(-340);
      Animated.spring(slideAnim, {
        toValue: 0,
        bounciness: 6,
        speed: 16,
        useNativeDriver: true,
      }).start();
    }
  }, [slideAnim, visible]);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row bg-black/80">
        <Animated.View
          style={{ transform: [{ translateX: slideAnim }] }}
          className={`w-[86%] max-w-sm h-full bg-slate-900 border-r-4 rounded-r-3xl overflow-hidden ${
            isEnglishMode ? 'border-fuchsia-400' : 'border-amber-400'
          }`}
        >
          {/* Vibrant Top Banner */}
          <View
            style={{ paddingTop: Math.max(insets.top + 8, 44) }}
            className={`px-4 pb-4 ${
              isEnglishMode ? 'bg-fuchsia-700' : 'bg-indigo-600'
            }`}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center flex-1 mr-2 min-w-0">
                <View className="w-9 h-9 rounded-xl bg-white border border-amber-300 overflow-hidden mr-2.5 p-1 items-center justify-center shrink-0">
                  <Image
                    source={APP_ICON}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                  />
                </View>
                <Text
                  className="text-white text-lg font-black flex-1"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  Math English Expert
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  onClose();
                }}
                className="bg-rose-500 border-b-4 border-rose-700 p-2 rounded-2xl active:scale-95"
              >
                <X size={18} color="#ffffff" strokeWidth={3} />
              </Pressable>
            </View>

            {/* Active Kid Mini Passport + Scoreboard */}
            <View className="bg-slate-950/45 border-2 border-white/20 rounded-2xl p-3">
              <View className="flex-row items-center mb-2.5">
                <View className="w-11 h-11 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
                  <Text className="text-2xl">{AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉'}</Text>
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-white font-black text-base" numberOfLines={1}>
                    {activeProfile.name}
                  </Text>
                  <View className="flex-row items-center gap-1.5 mt-0.5 flex-wrap">
                    <View className="bg-sky-400/25 px-2 py-0.5 rounded-full">
                      <Text className="text-sky-200 text-[10px] font-black">
                        🎓 {t('standard', { num: activeProfile.standard })}
                      </Text>
                    </View>
                    {cloudRank && (
                      <View className="bg-amber-400/25 px-2 py-0.5 rounded-full">
                        <Text className="text-amber-200 text-[10px] font-black">
                          🏆 #{cloudRank.rank}/{cloudRank.totalInStandard}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              <View className="flex-row gap-1.5">
                <View className="flex-1 bg-slate-900/85 border border-amber-400/45 rounded-xl py-1.5 px-1 items-center">
                  <View className="flex-row items-center gap-1">
                    <Trophy size={12} color="#fbbf24" />
                    <Text className="text-sm font-black text-white">
                      {activeProfile.total_marks}
                    </Text>
                  </View>
                  <Text className="text-amber-200 text-[9px] font-bold text-center" numberOfLines={1}>
                    {t('totalMarks')}
                  </Text>
                </View>

                <View className="flex-1 bg-slate-900/85 border border-sky-400/45 rounded-xl py-1.5 px-1 items-center">
                  <View className="flex-row items-center gap-1">
                    <Sparkles size={12} color="#38bdf8" />
                    <Text className="text-sm font-black text-white">
                      {activeProfile.study_points}
                    </Text>
                  </View>
                  <Text className="text-sky-200 text-[9px] font-bold text-center" numberOfLines={1}>
                    {t('studyPoints')}
                  </Text>
                </View>

                <View className="flex-1 bg-slate-900/85 border border-emerald-400/45 rounded-xl py-1.5 px-1 items-center">
                  <View className="flex-row items-center gap-1">
                    <Gamepad2 size={12} color="#34d399" />
                    <Text className="text-sm font-black text-white">
                      {activeProfile.games_played}
                    </Text>
                  </View>
                  <Text className="text-emerald-200 text-[9px] font-bold text-center" numberOfLines={1}>
                    {t('gamesPlayed')}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <ScrollView
            className="flex-1 px-4 pt-4"
            contentContainerStyle={{ paddingBottom: 28 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Controls & Settings */}
            <Text className="text-sky-300 text-xs font-black uppercase tracking-wider mb-2.5">
              🎛️ My Controls &amp; Settings
            </Text>

            {/* Combined Audio, Voice & Language Box */}
            <View className="bg-slate-800/95 border-2 border-sky-500/35 rounded-3xl px-3.5 py-3 mb-3">
              {/* Button Click Sound */}
              <View className="flex-row items-center justify-between gap-3 pb-2.5">
                <View className="flex-row items-center flex-1 min-w-0 pr-2">
                  <View className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/35 items-center justify-center shrink-0">
                    <Volume2 size={16} color="#34d399" />
                  </View>
                  <View className="ml-2.5 flex-1 min-w-0">
                    <Text className="text-white font-black text-xs" numberOfLines={1}>
                      {t('soundEffects')}
                    </Text>
                    <Text className="text-emerald-300/90 text-[10px] font-semibold" numberOfLines={1}>
                      {soundEffectsEnabled ? 'Fun sounds ON' : 'Quiet mode'}
                    </Text>
                  </View>
                </View>
                <View className="shrink-0 pl-1">
                  <AnimatedToggle
                    value={soundEffectsEnabled}
                    onValueChange={(next) => {
                      onToggleSound(next);
                      if (next) playClickSound(true);
                    }}
                    activeColor="#10b981"
                  />
                </View>
              </View>

              <View className="h-px bg-slate-700/70" />

              {/* Background Music */}
              <View className="flex-row items-center justify-between gap-3 py-2.5">
                <View className="flex-row items-center flex-1 min-w-0 pr-2">
                  <View className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/35 items-center justify-center shrink-0">
                    <Music size={16} color="#fbbf24" />
                  </View>
                  <View className="ml-2.5 flex-1 min-w-0">
                    <Text className="text-white font-black text-xs" numberOfLines={1}>
                      {t('backgroundMusic')}
                    </Text>
                    <Text className="text-amber-300/90 text-[10px] font-semibold" numberOfLines={1}>
                      {backgroundMusicEnabled ? 'Soft music ON' : 'Music muted'}
                    </Text>
                  </View>
                </View>
                <View className="shrink-0 pl-1">
                  <AnimatedToggle
                    value={backgroundMusicEnabled}
                    onValueChange={(next) => {
                      playClickSound(soundEffectsEnabled);
                      onToggleBackgroundMusic(next);
                    }}
                    activeColor="#f59e0b"
                  />
                </View>
              </View>

              <View className="h-px bg-slate-700/70" />

              {/* Read Questions Aloud */}
              <View className="flex-row items-center justify-between gap-3 py-2.5">
                <View className="flex-row items-center flex-1 min-w-0 pr-2">
                  <View className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/35 items-center justify-center shrink-0">
                    <Sparkles size={16} color="#38bdf8" />
                  </View>
                  <View className="ml-2.5 flex-1 min-w-0">
                    <Text className="text-white font-black text-xs" numberOfLines={1}>
                      {t('voiceReader')}
                    </Text>
                    <Text className="text-sky-300/90 text-[10px] font-semibold" numberOfLines={1}>
                      {speechEnabled ? 'Speaks aloud' : 'Muted'}
                    </Text>
                  </View>
                </View>
                <View className="shrink-0 pl-1">
                  <AnimatedToggle
                    value={speechEnabled}
                    onValueChange={(next) => {
                      playClickSound(soundEffectsEnabled);
                      onToggleSpeech(next);
                    }}
                    activeColor="#0ea5e9"
                  />
                </View>
              </View>

              <View className="h-px bg-slate-700/70" />

              {/* Select Language */}
              <View className="flex-row items-center justify-between gap-2 pt-2.5">
                <View className="flex-row items-center flex-1 min-w-0 pr-2">
                  <View className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-400/35 items-center justify-center shrink-0">
                    <Globe size={16} color="#c4b5fd" />
                  </View>
                  <View className="ml-2.5 flex-1 min-w-0">
                    <Text className="text-white font-black text-xs" numberOfLines={1}>
                      {t('selectLanguage')}
                    </Text>
                    <Text className="text-violet-300 text-[10px] font-bold" numberOfLines={1}>
                      भाषा चुनें
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-1 shrink-0 bg-slate-900/90 p-1 rounded-2xl border border-slate-700/80">
                  {SUPPORTED_LANGUAGES.map((langItem) => {
                    const selected = globalLanguage === langItem.code;
                    return (
                      <Pressable
                        key={langItem.code}
                        onPress={async () => {
                          playClickSound(soundEffectsEnabled);
                          await onChangeLanguage(langItem.code);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl items-center ${
                          selected ? 'bg-violet-500 border-b-2 border-violet-700' : 'bg-transparent'
                        }`}
                      >
                        <Text
                          className={`font-black text-[11px] ${
                            selected ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {langItem.code === 'en' ? 'EN' : 'हिंदी'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Combined Daily Word Target & Study Reminders */}
            <View className="bg-slate-800/95 border-2 border-amber-500/35 rounded-3xl px-3.5 py-3 mb-3">
              {/* Daily Word Target (Preset Pills Only) */}
              <View className="flex-row items-center justify-between gap-2 pb-2.5">
                <View className="flex-1 min-w-0 pr-2">
                  <Text className="text-white font-black text-xs" numberOfLines={1}>
                    🎯 {t('dailyWordTargetLabel')}
                  </Text>
                  <Text className="text-fuchsia-300 text-[10px] font-semibold" numberOfLines={1}>
                    {activeProfile.daily_word_target || 5} {t('wordsPerDay')}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1 shrink-0 bg-slate-900/90 p-1 rounded-2xl border border-slate-700/80">
                  {[5, 10, 15, 20].map((val) => {
                    const active = (activeProfile.daily_word_target || 5) === val;
                    return (
                      <Pressable
                        key={val}
                        onPress={async () => {
                          playClickSound(soundEffectsEnabled);
                          await onChangeDailyWordTarget(val);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl items-center ${
                          active
                            ? 'bg-fuchsia-500 border-b-2 border-fuchsia-700'
                            : 'bg-transparent'
                        }`}
                      >
                        <Text
                          className={`font-black text-[11px] ${
                            active ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {val}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="h-px bg-slate-700/70 mb-2.5" />

              {/* Study Reminders */}
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center flex-1 min-w-0 pr-2">
                  <View className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/35 items-center justify-center shrink-0 mr-2.5">
                    <Bell size={15} color="#fbbf24" />
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text className="text-white font-black text-xs" numberOfLines={1}>
                      Study Reminders (4h)
                    </Text>
                    <Text className="text-slate-400 text-[10px] font-medium" numberOfLines={1}>
                      Gentle nudge until today’s goal is done
                    </Text>
                  </View>
                </View>
              </View>

              <View className="flex-row gap-1.5 mb-2">
                {(
                  [
                    { key: 'DAILY', label: '☀️ DAILY' },
                    { key: 'WEEKLY', label: '📅 WEEKLY' },
                    { key: 'OFF', label: '😴 OFF' },
                  ] as { key: ReminderFrequency; label: string }[]
                ).map((item) => {
                  const selected = reminderFrequency === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        onChangeReminder(item.key, reminderSubject);
                      }}
                      className={`flex-1 py-1.5 rounded-xl items-center ${
                        selected
                          ? 'bg-amber-400 border-b-2 border-amber-600'
                          : 'bg-slate-900 border border-slate-700'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-black ${
                          selected ? 'text-slate-950' : 'text-slate-300'
                        }`}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row gap-1.5">
                {(
                  [
                    { key: 'MATH', label: '🔢 MATH' },
                    { key: 'ENGLISH', label: '🔤 ENG' },
                    { key: 'BOTH', label: '🌟 BOTH' },
                  ] as { key: ReminderSubject; label: string }[]
                ).map((item) => {
                  const selected = reminderSubject === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        onChangeReminder(reminderFrequency, item.key);
                      }}
                      className={`flex-1 py-1.5 rounded-xl items-center ${
                        selected
                          ? 'bg-sky-500 border-b-2 border-sky-700'
                          : 'bg-slate-900 border border-slate-700'
                      }`}
                    >
                      <Text className="text-[10px] font-black text-white">{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Compact Cloud Sync with Liquid-Fill Button */}
            <View className="bg-slate-800/95 border-2 border-cyan-500/35 rounded-2xl p-3 mb-2.5 flex-row items-center justify-between gap-2.5">
              <View className="flex-row items-center flex-1 min-w-0 pr-1">
                <View className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/35 items-center justify-center shrink-0 mr-2.5">
                  <Cloud size={15} color="#22d3ee" />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-white font-black text-xs" numberOfLines={1}>
                    Cloud Sync
                  </Text>
                  <Text
                    className={`text-[10px] font-semibold ${
                      syncState === 'SUCCESS'
                        ? 'text-emerald-300'
                        : syncState === 'OFFLINE'
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                    numberOfLines={1}
                  >
                    {syncStatusMsg || 'Lessons, levels & stars'}
                  </Text>
                </View>
              </View>

              <Pressable
                disabled={syncState === 'SYNCING'}
                onPress={handleLiquidSyncPress}
                className={`relative overflow-hidden h-10 min-w-[116px] px-3.5 rounded-xl border items-center justify-center shrink-0 ${
                  syncState === 'OFFLINE'
                    ? 'bg-slate-900 border-amber-400/60'
                    : 'bg-slate-900 border-emerald-400/60'
                }`}
              >
                {/* Idle fill or rising liquid fill */}
                {syncState === 'IDLE' ? (
                  <View className="absolute inset-0 bg-emerald-500" />
                ) : (
                  <Animated.View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      bottom: 0,
                      transform: [
                        {
                          translateY: liquidFillAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [42, -6],
                          }),
                        },
                      ],
                    }}
                  >
                    {/* Animated SVG Liquid Wave Crest */}
                    <Animated.View
                      style={{
                        width: 240,
                        height: 14,
                        marginTop: -10,
                        transform: [
                          {
                            translateX: waveShiftAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, -120],
                            }),
                          },
                        ],
                      }}
                    >
                      <Svg width={240} height={14} viewBox="0 0 240 14">
                        <Path
                          d="M0 7 Q 30 0 60 7 T 120 7 T 180 7 T 240 7 L 240 14 L 0 14 Z"
                          fill={syncState === 'OFFLINE' ? '#f59e0b' : '#10b981'}
                        />
                      </Svg>
                    </Animated.View>
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: syncState === 'OFFLINE' ? '#f59e0b' : '#10b981',
                      }}
                    />
                  </Animated.View>
                )}

                <View className="relative z-10 flex-row items-center gap-1.5">
                  {syncState === 'SYNCING' ? (
                    <Animated.View
                      style={{
                        transform: [
                          {
                            rotate: spinAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '360deg'],
                            }),
                          },
                        ],
                      }}
                    >
                      <RefreshCw size={13} color="#ffffff" />
                    </Animated.View>
                  ) : syncState === 'SUCCESS' ? (
                    <Check size={14} color="#ffffff" strokeWidth={3} />
                  ) : (
                    <RefreshCw size={13} color="#ffffff" />
                  )}
                  <Text
                    className={`font-black text-xs ${
                      syncState === 'OFFLINE' ? 'text-white' : 'text-white'
                    }`}
                  >
                    {syncState === 'SYNCING'
                      ? 'Syncing...'
                      : syncState === 'SUCCESS'
                      ? 'Synced!'
                      : syncState === 'OFFLINE'
                      ? 'Offline'
                      : 'Sync Now'}
                  </Text>
                </View>
              </Pressable>
            </View>

            {/* Follow Us & Protonity Learn Website (Compact Icon Row) */}
            <View className="bg-slate-800/95 border-2 border-amber-400/40 rounded-2xl p-2.5 mb-2">
              <Text className="text-amber-300 text-[11px] font-black uppercase tracking-wider mb-2 text-center">
                📣 Follow Us
              </Text>
              <View className="flex-row justify-between gap-2 mb-2">
                {SOCIAL_LINKS.map((item) => (
                  <Pressable
                    key={item.key}
                    accessibilityLabel={item.label}
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      void Linking.openURL(item.url).catch(() => {});
                    }}
                    className={`flex-1 py-2 rounded-xl items-center justify-center active:scale-95 ${item.btnClass}`}
                  >
                    <SocialBrandIcon kind={item.key} />
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  void Linking.openURL('https://protonity.vercel.app').catch(() => {});
                }}
                className="bg-indigo-500 border-b-2 border-indigo-700 py-2 px-3 rounded-xl flex-row items-center justify-between active:opacity-90"
              >
                <View className="flex-row items-center flex-1 pr-2">
                  <Globe size={13} color="#ffffff" />
                  <Text className="text-white font-black text-[11px] ml-1.5" numberOfLines={1}>
                    protonity.vercel.app
                  </Text>
                </View>
                <ExternalLink size={12} color="#ffffff" />
              </Pressable>
            </View>
          </ScrollView>

          <View
            style={{ paddingBottom: Math.max(insets.bottom + 6, 12) }}
            className="px-4 pt-2.5 bg-slate-950/70 border-t border-slate-800 flex-row items-center justify-center gap-2"
          >
            <View className="w-4 h-4 rounded overflow-hidden bg-white p-0.5">
              <Image
                source={APP_ICON}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
              />
            </View>
            <Text className="text-slate-400 text-[11px] font-bold text-center">
              Protonity Learn • Math English Expert
            </Text>
          </View>
        </Animated.View>

        <Pressable
          className="flex-1"
          onPress={() => {
            playClickSound(soundEffectsEnabled);
            onClose();
          }}
        />
      </View>
    </Modal>
  );
}
