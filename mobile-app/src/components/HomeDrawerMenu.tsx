import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import {
  Bell,
  Cloud,
  ExternalLink,
  Globe,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react-native';
import type { LanguageCode, ReminderFrequency, ReminderSubject } from '../../shared/contracts';
import type { ProfileRecord } from '../db/database';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { playClickSound } from '../utils/soundEffects';
import { AnimatedToggle } from './AnimatedToggle';
import { AVATAR_EMOJIS } from './ProfilePopupModal';

interface HomeDrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  isEnglishMode: boolean;
  activeProfile: ProfileRecord;
  globalLanguage: LanguageCode;
  soundEffectsEnabled: boolean;
  speechEnabled: boolean;
  reminderFrequency: ReminderFrequency;
  reminderSubject: ReminderSubject;
  onToggleSound: (next: boolean) => void;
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
  globalLanguage,
  soundEffectsEnabled,
  speechEnabled,
  reminderFrequency,
  reminderSubject,
  onToggleSound,
  onToggleSpeech,
  onChangeLanguage,
  onChangeDailyWordTarget,
  onChangeReminder,
  onSyncAll,
}: HomeDrawerMenuProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [customTargetInput, setCustomTargetInput] = useState('');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const slideAnim = useRef(new Animated.Value(-340)).current;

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
              <View className="flex-row items-center">
                <Text className="text-xl mr-1.5">🚀</Text>
                <Text className="text-white text-xl font-black">Adventure Hub</Text>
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

            {/* Active Kid Mini Passport */}
            <View className="bg-slate-950/45 border-2 border-white/20 rounded-2xl p-3 flex-row items-center">
              <View className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-amber-200 items-center justify-center mr-3">
                <Text className="text-3xl">{AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉'}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-black text-base" numberOfLines={1}>
                  {activeProfile.name}
                </Text>
                <View className="flex-row items-center flex-wrap gap-1.5 mt-0.5">
                  <View className="bg-sky-400/25 px-2 py-0.5 rounded-full">
                    <Text className="text-sky-200 text-[10px] font-black">
                      🎓 {t('standard', { num: activeProfile.standard })}
                    </Text>
                  </View>
                  <View className="bg-amber-400/25 px-2 py-0.5 rounded-full">
                    <Text className="text-amber-200 text-[10px] font-black">
                      🏆 {activeProfile.total_marks}
                    </Text>
                  </View>
                  <View className="bg-emerald-400/25 px-2 py-0.5 rounded-full">
                    <Text className="text-emerald-200 text-[10px] font-black">
                      ✨ {activeProfile.study_points} SP
                    </Text>
                  </View>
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

            {/* Sound Effects */}
            <View className="bg-slate-800/95 border-2 border-emerald-500/40 rounded-3xl p-3.5 mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 pr-3">
                <View className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 items-center justify-center">
                  <Volume2 size={20} color="#34d399" />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-white font-black text-sm">🔊 {t('soundEffects')}</Text>
                  <Text className="text-emerald-300 text-[11px] font-bold">
                    {soundEffectsEnabled ? '🎉 Fun sounds ON' : '🤫 Quiet mode'}
                  </Text>
                </View>
              </View>
              <AnimatedToggle
                value={soundEffectsEnabled}
                onValueChange={(next) => {
                  onToggleSound(next);
                  if (next) playClickSound(true);
                }}
                activeColor="#10b981"
              />
            </View>

            {/* Voice Reader */}
            <View className="bg-slate-800/95 border-2 border-sky-500/40 rounded-3xl p-3.5 mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 pr-3">
                <View className="w-10 h-10 rounded-2xl bg-sky-500/20 border border-sky-400/40 items-center justify-center">
                  <Sparkles size={20} color="#38bdf8" />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-white font-black text-sm">🗣️ {t('voiceReader')}</Text>
                  <Text className="text-sky-300 text-[11px] font-bold">
                    {speechEnabled ? '🎧 Speaks aloud' : '🔇 Muted'}
                  </Text>
                </View>
              </View>
              <AnimatedToggle
                value={speechEnabled}
                onValueChange={(next) => {
                  playClickSound(soundEffectsEnabled);
                  onToggleSpeech(next);
                }}
                activeColor="#0ea5e9"
              />
            </View>

            {/* Language Selector */}
            <View className="bg-slate-800/95 border-2 border-violet-500/40 rounded-3xl p-3.5 mb-3">
              <View className="flex-row items-center mb-2.5">
                <View className="w-8 h-8 rounded-xl bg-violet-500/25 items-center justify-center mr-2">
                  <Globe size={16} color="#c4b5fd" />
                </View>
                <Text className="text-white font-black text-sm">🌍 {t('selectLanguage')}</Text>
              </View>
              <View className="flex-row gap-2">
                {SUPPORTED_LANGUAGES.map((langItem) => {
                  const selected = globalLanguage === langItem.code;
                  return (
                    <Pressable
                      key={langItem.code}
                      onPress={async () => {
                        playClickSound(soundEffectsEnabled);
                        await onChangeLanguage(langItem.code);
                      }}
                      className={`flex-1 py-2.5 px-3 rounded-2xl items-center ${
                        selected
                          ? 'bg-violet-500 border-b-4 border-violet-700'
                          : 'bg-slate-900 border-2 border-slate-700'
                      }`}
                    >
                      <Text className="text-white font-black text-xs">
                        {langItem.code === 'en' ? '🔤 ' : '🇮🇳 '}
                        {langItem.nativeLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Daily Word Target */}
            <View className="bg-slate-800/95 border-2 border-fuchsia-500/40 rounded-3xl p-3.5 mb-3">
              <Text className="text-white font-black text-sm mb-2">
                🎯 {t('dailyWordTargetLabel')} ({activeProfile.daily_word_target || 5})
              </Text>
              <View className="flex-row gap-2 mb-2.5">
                {[5, 10, 15, 20].map((val) => {
                  const active = (activeProfile.daily_word_target || 5) === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={async () => {
                        playClickSound(soundEffectsEnabled);
                        await onChangeDailyWordTarget(val);
                      }}
                      className={`flex-1 py-2 rounded-2xl items-center ${
                        active
                          ? 'bg-fuchsia-500 border-b-4 border-fuchsia-700'
                          : 'bg-slate-900 border-2 border-slate-700'
                      }`}
                    >
                      <Text className="text-white font-black text-xs">{val}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View className="flex-row gap-2">
                <TextInput
                  value={customTargetInput}
                  onChangeText={setCustomTargetInput}
                  keyboardType="number-pad"
                  placeholder="Custom (1–50)"
                  placeholderTextColor="#64748b"
                  className="flex-1 bg-slate-950 border-2 border-slate-700 rounded-2xl px-3 py-2 text-white font-bold text-xs"
                />
                <Pressable
                  onPress={async () => {
                    const num = Number(customTargetInput);
                    if (num >= 1 && num <= 50) {
                      playClickSound(soundEffectsEnabled);
                      await onChangeDailyWordTarget(num);
                      setCustomTargetInput('');
                    }
                  }}
                  className="bg-fuchsia-500 border-b-4 border-fuchsia-700 px-4 py-2 rounded-2xl justify-center"
                >
                  <Text className="text-white font-black text-xs">Set!</Text>
                </Pressable>
              </View>
            </View>

            {/* Study Reminders */}
            <View className="bg-slate-800/95 border-2 border-amber-500/40 rounded-3xl p-3.5 mb-3">
              <View className="flex-row items-center mb-1.5">
                <View className="w-8 h-8 rounded-xl bg-amber-500/20 items-center justify-center mr-2">
                  <Bell size={16} color="#fbbf24" />
                </View>
                <Text className="text-white font-black text-sm">⏰ Study Reminders (4h)</Text>
              </View>
              <Text className="text-slate-300 text-[11px] font-medium mb-2.5">
                Gentle nudge every 4 hours until today’s goal is complete!
              </Text>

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
                      className={`flex-1 py-2 rounded-2xl items-center ${
                        selected
                          ? 'bg-amber-400 border-b-4 border-amber-600'
                          : 'bg-slate-900 border-2 border-slate-700'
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
                      className={`flex-1 py-2 rounded-2xl items-center ${
                        selected
                          ? 'bg-sky-500 border-b-4 border-sky-700'
                          : 'bg-slate-900 border-2 border-slate-700'
                      }`}
                    >
                      <Text className="text-[10px] font-black text-white">{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Cloud Sync */}
            <View className="bg-slate-800/95 border-2 border-cyan-500/40 rounded-3xl p-3.5 mb-3">
              <View className="flex-row items-center mb-1.5">
                <View className="w-8 h-8 rounded-xl bg-cyan-500/20 items-center justify-center mr-2">
                  <Cloud size={16} color="#22d3ee" />
                </View>
                <Text className="text-white font-black text-sm">☁️ Cloud Sync</Text>
              </View>
              <Text className="text-slate-300 text-[11px] mb-2.5">
                Fetch latest lessons, vocabulary &amp; save your star scores!
              </Text>
              <Pressable
                onPress={async () => {
                  playClickSound(soundEffectsEnabled);
                  setSyncStatusMsg('Syncing magic...');
                  const ok = await onSyncAll();
                  setSyncStatusMsg(
                    ok
                      ? '🎉 Synced lessons, vocab & profile!'
                      : '😴 Offline right now — saved locally!'
                  );
                }}
                className="bg-emerald-500 border-b-4 border-emerald-700 py-3 rounded-2xl items-center active:opacity-90"
              >
                <Text className="text-white font-black text-xs">🚀 Sync Now!</Text>
              </Pressable>
              {syncStatusMsg && (
                <Text className="text-sky-300 text-[11px] font-bold mt-2 text-center">
                  {syncStatusMsg}
                </Text>
              )}
            </View>

            {/* Brand & Official Website */}
            <View className="bg-slate-800/95 border-2 border-indigo-500/40 rounded-3xl p-3.5 mb-3">
              <View className="flex-row items-center mb-1.5">
                <View className="w-8 h-8 rounded-xl bg-indigo-500/20 items-center justify-center mr-2">
                  <Globe size={16} color="#a5b4fc" />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-black text-sm">🌐 Protonity Learn</Text>
                  <Text className="text-indigo-300 text-[10px] font-bold">
                    Math English Expert
                  </Text>
                </View>
              </View>
              <Text className="text-slate-300 text-[11px] mb-2.5">
                Visit our official website for updates, guides &amp; privacy info.
              </Text>
              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  void Linking.openURL('https://protonity.vercel.app').catch(() => {});
                }}
                className="bg-indigo-500 border-b-4 border-indigo-700 py-2.5 px-3 rounded-2xl flex-row items-center justify-center active:opacity-90"
              >
                <Text className="text-white font-black text-xs mr-1.5">
                  protonity.vercel.app
                </Text>
                <ExternalLink size={14} color="#ffffff" />
              </Pressable>
            </View>

            {/* Follow Us On Social Section */}
            <View className="bg-slate-800/95 border-2 border-amber-400/40 rounded-3xl p-3.5 mb-2">
              <Text className="text-amber-300 text-xs font-black uppercase tracking-wider mb-2.5 text-center">
                📣 Follow Us On
              </Text>
              <View className="flex-row justify-between gap-2">
                {SOCIAL_LINKS.map((item) => (
                  <Pressable
                    key={item.key}
                    accessibilityLabel={item.label}
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      void Linking.openURL(item.url).catch(() => {});
                    }}
                    className={`flex-1 py-2.5 rounded-2xl items-center justify-center active:scale-95 ${item.btnClass}`}
                  >
                    <SocialBrandIcon kind={item.key} />
                    <Text className="text-white text-[9px] font-black mt-1" numberOfLines={1}>
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>

          <View
            style={{ paddingBottom: Math.max(insets.bottom + 6, 12) }}
            className="px-4 pt-2.5 bg-slate-950/70 border-t border-slate-800"
          >
            <Text className="text-slate-400 text-[11px] font-bold text-center">
              ✨ Protonity Learn • Math English Expert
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
