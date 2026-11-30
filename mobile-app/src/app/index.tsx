import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  BookA,
  BookOpen,
  Calculator,
  CheckCircle2,
  Gamepad2,
  Globe,
  History,
  Languages,
  Menu,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react-native';
import type {
  ReminderFrequency,
  ReminderSubject,
  StandardNumber,
  SubjectType,
} from '../../shared/contracts';
import { AnimatedToggle } from '../components/AnimatedToggle';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { playClickSound } from '../utils/soundEffects';

const AVATARS: Record<string, string> = {
  owl: '🦉',
  lion: '🦁',
  panda: '🐼',
  fox: '🦊',
  rocket: '🚀',
};

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    profiles,
    activeProfile,
    globalLanguage,
    activeSubject,
    learnedVocabToday,
    cloudRank,
    soundEffectsEnabled,
    speechEnabled,
    reminderFrequency,
    reminderSubject,
    dailyMathDone,
    setActiveSubject,
    switchProfile,
    addProfile,
    editProfile,
    deleteProfile,
    setGlobalLanguage,
    setDailyWordTarget,
    setReminderConfig,
    setSoundEffectsEnabled,
    setSpeechEnabled,
    syncAllNow,
  } = useAppStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [customTargetInput, setCustomTargetInput] = useState('');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formStd, setFormStd] = useState<StandardNumber>(5);
  const [formAvatar, setFormAvatar] = useState('owl');

  const sheetTranslateY = useRef(new Animated.Value(0)).current;
  const [switcherWidth, setSwitcherWidth] = useState(0);
  const switcherSlide = useRef(new Animated.Value(activeSubject === 'ENGLISH' ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(switcherSlide, {
      toValue: activeSubject === 'ENGLISH' ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 80,
    }).start();
  }, [activeSubject, switcherSlide]);

  const switcherWidthRef = useRef(0);
  switcherWidthRef.current = switcherWidth;
  const activeSubjectRef = useRef(activeSubject);
  activeSubjectRef.current = activeSubject;

  const switcherPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const half = Math.max(1, (switcherWidthRef.current - 12) / 2);
        const start = activeSubjectRef.current === 'ENGLISH' ? 1 : 0;
        const ratio = Math.min(1, Math.max(0, start + g.dx / half));
        switcherSlide.setValue(ratio);
      },
      onPanResponderRelease: (_, g) => {
        const half = Math.max(1, (switcherWidthRef.current - 12) / 2);
        const start = activeSubjectRef.current === 'ENGLISH' ? 1 : 0;
        const ratio = start + g.dx / half;
        const next: SubjectType = ratio >= 0.5 ? 'ENGLISH' : 'MATH';
        if (next !== activeSubjectRef.current) {
          playClickSound(soundEffectsEnabled);
          setActiveSubject(next);
        } else {
          Animated.spring(switcherSlide, {
            toValue: next === 'ENGLISH' ? 1 : 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const homeSwipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderRelease: (_, g) => {
        if (g.dx < -55 && activeSubjectRef.current === 'MATH') {
          playClickSound(soundEffectsEnabled);
          setActiveSubject('ENGLISH');
        } else if (g.dx > 55 && activeSubjectRef.current === 'ENGLISH') {
          playClickSound(soundEffectsEnabled);
          setActiveSubject('MATH');
        }
      },
    })
  ).current;

  const openProfileModal = () => {
    sheetTranslateY.setValue(0);
    openAddMode();
    setProfileModalOpen(true);
  };

  const closeProfileModal = () => {
    Animated.timing(sheetTranslateY, {
      toValue: 550,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setProfileModalOpen(false);
      sheetTranslateY.setValue(0);
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        sheetTranslateY.setValue(Math.max(0, g.dy));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 110 || g.vy > 0.75) {
          closeProfileModal();
        } else {
          Animated.spring(sheetTranslateY, {
            toValue: 0,
            bounciness: 8,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  if (!activeProfile) return null;

  const isEnglishMode = activeSubject === 'ENGLISH';

  const openAddMode = () => {
    setEditingProfileId(null);
    setFormName('');
    setFormStd(5);
    setFormAvatar('owl');
  };

  const openEditMode = (p: typeof activeProfile) => {
    playClickSound(soundEffectsEnabled);
    setEditingProfileId(p.id);
    setFormName(p.name);
    setFormStd(p.standard);
    setFormAvatar(p.avatar);
  };

  const handleSaveProfile = async () => {
    if (!formName.trim()) return;
    playClickSound(soundEffectsEnabled);
    if (editingProfileId) {
      await editProfile(editingProfileId, formName.trim(), formAvatar, formStd);
      setEditingProfileId(null);
      setFormName('');
    } else {
      await addProfile(formName.trim(), formAvatar, formStd);
      setFormName('');
      setProfileModalOpen(false);
    }
  };

  const navigateWithSound = (
    path:
      | '/game/setup'
      | '/game/counting'
      | '/game/numbers'
      | '/game/magic-tracing'
      | '/study'
      | '/history'
      | '/english/games'
      | '/english/lessons'
      | '/english/vocab'
      | '/english/abcd'
      | '/game/play?operation=MIXED&level=1&timer=1&daily=1'
  ) => {
    playClickSound(soundEffectsEnabled);
    router.push(path as never);
  };

  return (
    <SafeAreaView
      {...homeSwipeResponder.panHandlers}
      className={`flex-1 ${isEnglishMode ? 'bg-purple-950' : 'bg-sky-950'}`}
    >
      <ScrollView className="flex-1 px-5 pt-3" contentContainerStyle={{ paddingBottom: 36 }}>
        {/* Top Bar: Left Menu Button + Right Profile Pill (Solid Colors) */}
        <View className="flex-row items-center justify-between mb-5">
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setMenuOpen(true);
            }}
            className={`border-2 rounded-2xl p-2.5 shadow active:scale-95 ${
              isEnglishMode
                ? 'bg-fuchsia-400 border-fuchsia-200'
                : 'bg-amber-400 border-amber-200'
            }`}
          >
            <Menu size={24} color="#0f172a" />
          </Pressable>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              openProfileModal();
            }}
            className={`flex-row items-center border-2 rounded-full px-4 py-2 active:opacity-85 ${
              isEnglishMode
                ? 'bg-purple-900 border-fuchsia-400'
                : 'bg-slate-900 border-sky-400'
            }`}
          >
            <Text className="text-2xl mr-2">{AVATARS[activeProfile.avatar] ?? '🦉'}</Text>
            <View>
              <Text className="text-white font-extrabold text-sm">{activeProfile.name}</Text>
              <Text className="text-amber-300 text-xs font-bold">
                {t('standard', { num: activeProfile.standard })} ▾
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Subject-Themed Hero Banner */}
        <View
          className={`border-2 rounded-3xl p-5 mb-5 shadow-lg ${
            isEnglishMode
              ? 'bg-fuchsia-700 border-fuchsia-400'
              : 'bg-indigo-600 border-indigo-400'
          }`}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-1">
                {isEnglishMode ? '📖 English Adventure' : '🧮 Math Adventure'} •{' '}
                {t('standard', { num: activeProfile.standard })}
              </Text>
              <Text className="text-white text-2xl font-black leading-8">
                {t('welcomeKid', { name: activeProfile.name })}
              </Text>
            </View>
            <View className="bg-slate-950/30 p-3 rounded-2xl">
              {isEnglishMode ? (
                <Languages size={40} color="#fde68a" />
              ) : (
                <Calculator size={40} color="#fde68a" />
              )}
            </View>
          </View>
        </View>

        {/* Draggable Dual-Subject Switcher (Math | English) */}
        <View
          onLayout={(e) => setSwitcherWidth(e.nativeEvent.layout.width)}
          {...switcherPanResponder.panHandlers}
          className="relative flex-row bg-slate-900 border-2 border-slate-700 rounded-2xl p-1.5 mb-5"
        >
          {switcherWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 6,
                bottom: 6,
                left: 6,
                width: (switcherWidth - 12) / 2,
                transform: [
                  {
                    translateX: switcherSlide.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, (switcherWidth - 12) / 2],
                    }),
                  },
                ],
              }}
              className={`rounded-xl ${isEnglishMode ? 'bg-fuchsia-600' : 'bg-sky-600'}`}
            />
          )}
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setActiveSubject('MATH');
            }}
            className="flex-1 py-2.5 rounded-xl items-center z-10"
          >
            <Text
              className={`font-black text-sm ${
                !isEnglishMode ? 'text-white' : 'text-slate-400'
              }`}
            >
              🔢 {t('mathSubject')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setActiveSubject('ENGLISH');
            }}
            className="flex-1 py-2.5 rounded-xl items-center z-10"
          >
            <Text
              className={`font-black text-sm ${
                isEnglishMode ? 'text-white' : 'text-slate-400'
              }`}
            >
              🔤 {t('englishSubject')}
            </Text>
          </Pressable>
        </View>

        {/* Daily Task Card (Changes with Math vs English!) */}
        {!isEnglishMode ? (
          <Pressable
            onPress={() =>
              navigateWithSound('/game/play?operation=MIXED&level=1&timer=1&daily=1')
            }
            className="bg-sky-900 border-2 border-sky-400 rounded-3xl p-4 mb-5 flex-row items-center justify-between active:opacity-90"
          >
            <View className="flex-1 pr-3">
              <Text className="text-sky-200 font-black text-sm mb-0.5">
                ⚡ Daily 5 Math Problems (Std {activeProfile.standard})
              </Text>
              <Text className="text-white font-bold text-xs">
                {dailyMathDone ? 'Completed Today ✓' : '0 / 5 solved • Tap to solve now'}
              </Text>
            </View>
            <View
              className={`px-3.5 py-2 rounded-2xl flex-row items-center ${
                dailyMathDone ? 'bg-emerald-600' : 'bg-amber-400'
              }`}
            >
              {dailyMathDone && <CheckCircle2 size={14} color="#fff" />}
              <Text
                className={`font-extrabold text-xs ml-1 ${
                  dailyMathDone ? 'text-white' : 'text-slate-950'
                }`}
              >
                {dailyMathDone ? 'Done' : 'Solve 5'}
              </Text>
            </View>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => navigateWithSound('/english/vocab')}
            className="bg-fuchsia-900 border-2 border-fuchsia-400 rounded-3xl p-4 mb-5 flex-row items-center justify-between active:opacity-90"
          >
            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2 mb-1">
                <Text className="text-fuchsia-200 font-black text-sm">
                  🌟 {t('dailyEnglishPractice')}
                </Text>
                <View className="bg-amber-400 px-2 py-0.5 rounded-full">
                  <Text className="text-slate-950 text-[10px] font-extrabold">
                    🔥 {t('streakBadge', { days: activeProfile.english_streak || 0 })}
                  </Text>
                </View>
              </View>
              <Text className="text-white font-bold text-xs">
                {t('dailyWordGoal', {
                  done: learnedVocabToday.length,
                  target: activeProfile.daily_word_target || 5,
                })}
              </Text>
            </View>
            <View className="bg-fuchsia-500 px-3.5 py-2 rounded-2xl">
              <Text className="text-white font-extrabold text-xs">{t('practiceWordsNow')}</Text>
            </View>
          </Pressable>
        )}

        {/* Solid Progress Dashboard */}
        <View className="flex-row gap-3 mb-6">
          <View className="flex-1 bg-slate-900 border-2 border-amber-400 rounded-3xl p-3.5 items-center">
            <Trophy size={24} color="#fbbf24" />
            <Text className="text-2xl font-black text-white mt-1">
              {activeProfile.total_marks}
            </Text>
            <Text className="text-amber-200 text-[11px] font-bold text-center mt-0.5">
              {t('totalMarks')}
            </Text>
          </View>

          <View className="flex-1 bg-slate-900 border-2 border-sky-400 rounded-3xl p-3.5 items-center">
            <Sparkles size={24} color="#38bdf8" />
            <Text className="text-2xl font-black text-white mt-1">
              {activeProfile.study_points}
            </Text>
            <Text className="text-sky-200 text-[11px] font-bold text-center mt-0.5">
              {t('studyPoints')}
            </Text>
          </View>

          <View className="flex-1 bg-slate-900 border-2 border-emerald-400 rounded-3xl p-3.5 items-center">
            <Gamepad2 size={24} color="#34d399" />
            <Text className="text-2xl font-black text-white mt-1">
              {activeProfile.games_played}
            </Text>
            <Text className="text-emerald-200 text-[11px] font-bold text-center mt-0.5">
              {t('gamesPlayed')}
            </Text>
          </View>
        </View>

        {cloudRank && (
          <View className="bg-slate-900 border border-amber-400 rounded-2xl py-2 px-4 mb-5 items-center">
            <Text className="text-xs font-extrabold text-amber-300">
              🏆 {t('cloudRank', { rank: cloudRank.rank, total: cloudRank.totalInStandard })}
            </Text>
          </View>
        )}

        {/* Subject-Themed Mode Cards */}
        {!isEnglishMode ? (
          <>
            <Pressable
              onPress={() => navigateWithSound('/game/setup')}
              className="bg-emerald-500 border-b-4 border-emerald-700 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-2xl font-black">🎮 {t('playMathGames')}</Text>
                <Text className="text-emerald-50 text-xs font-semibold mt-1">
                  {t('playMathDesc')}
                </Text>
              </View>
              <View className="bg-emerald-700 p-3.5 rounded-2xl">
                <Gamepad2 size={30} color="#ffffff" />
              </View>
            </Pressable>

            <View className="flex-row gap-3 mb-4">
              <Pressable
                onPress={() => navigateWithSound('/game/counting')}
                className="flex-1 bg-rose-600 border-b-4 border-rose-800 rounded-3xl p-4 active:opacity-90"
              >
                <Text className="text-3xl mb-1">🍎</Text>
                <Text className="text-white text-base font-black">Fruit Counting</Text>
                <Text className="text-rose-100 text-[11px] font-semibold mt-0.5">
                  Drag & Count (Kids)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => navigateWithSound('/game/numbers')}
                className="flex-1 bg-sky-600 border-b-4 border-sky-800 rounded-3xl p-4 active:opacity-90"
              >
                <Text className="text-3xl mb-1">🔢</Text>
                <Text className="text-white text-base font-black">1-2-3 Audio</Text>
                <Text className="text-sky-100 text-[11px] font-semibold mt-0.5">
                  Hindi & English Voice
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => navigateWithSound('/study')}
              className="bg-indigo-500 border-b-4 border-indigo-700 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-2xl font-black">📚 {t('studyRoom')}</Text>
                <Text className="text-indigo-100 text-xs font-semibold mt-1">
                  {t('studyRoomDesc')}
                </Text>
              </View>
              <View className="bg-indigo-700 p-3.5 rounded-2xl">
                <BookOpen size={30} color="#ffffff" />
              </View>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              onPress={() => navigateWithSound('/english/games')}
              className="bg-emerald-600 border-b-4 border-emerald-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-2xl font-black">🎯 {t('englishGames')}</Text>
                <Text className="text-emerald-50 text-xs font-semibold mt-1">
                  {t('englishGamesDesc')}
                </Text>
              </View>
              <View className="bg-emerald-800 p-3.5 rounded-2xl">
                <Gamepad2 size={30} color="#ffffff" />
              </View>
            </Pressable>

            <Pressable
              onPress={() => navigateWithSound('/english/lessons')}
              className="bg-violet-600 border-b-4 border-violet-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-2xl font-black">📖 {t('englishLessons')}</Text>
                <Text className="text-violet-100 text-xs font-semibold mt-1">
                  {t('englishLessonsDesc')}
                </Text>
              </View>
              <View className="bg-violet-800 p-3.5 rounded-2xl">
                <BookA size={30} color="#ffffff" />
              </View>
            </Pressable>

            <Pressable
              onPress={() => navigateWithSound('/english/vocab')}
              className="bg-cyan-600 border-b-4 border-cyan-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-xl font-black">🗣️ {t('dailyVocab')}</Text>
                <Text className="text-cyan-100 text-xs font-semibold mt-1">
                  {t('dailyVocabDesc')}
                </Text>
              </View>
              <View className="bg-cyan-800 p-3.5 rounded-2xl">
                <Sparkles size={28} color="#ffffff" />
              </View>
            </Pressable>

            <Pressable
              onPress={() => navigateWithSound('/english/abcd')}
              className="bg-pink-600 border-b-4 border-pink-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
            >
              <View className="flex-1 pr-3">
                <Text className="text-white text-xl font-black">🅰️ ABCD Picture Phonics</Text>
                <Text className="text-pink-100 text-xs font-semibold mt-1">
                  A for Apple, B for Ball • Images & Audio
                </Text>
              </View>
              <View className="bg-pink-800 p-3.5 rounded-2xl">
                <Languages size={28} color="#ffffff" />
              </View>
            </Pressable>
          </>
        )}

        <Pressable
          onPress={() => navigateWithSound('/game/magic-tracing')}
          className="bg-fuchsia-600 border-b-4 border-fuchsia-800 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90"
        >
          <View className="flex-1 pr-3">
            <Text className="text-white text-xl font-black">🪄 Magic ABC &amp; Number Tracing</Text>
            <Text className="text-fuchsia-100 text-xs font-semibold mt-1">
              Trace A–Z, 0–9, Shapes &amp; Free Draw • Stickers &amp; Rainbow Brushes
            </Text>
          </View>
          <View className="bg-fuchsia-800 p-3.5 rounded-2xl">
            <Sparkles size={28} color="#fde68a" />
          </View>
        </Pressable>

        <Pressable
          onPress={() => navigateWithSound('/history')}
          className="bg-amber-500 border-b-4 border-amber-700 rounded-3xl p-5 flex-row items-center justify-between active:opacity-90"
        >
          <View className="flex-1 pr-3">
            <Text className="text-slate-950 text-xl font-black">🌟 {t('progressHistory')}</Text>
            <Text className="text-amber-950 text-xs font-bold mt-1">
              {t('progressHistoryDesc')}
            </Text>
          </View>
          <View className="bg-amber-600 p-3.5 rounded-2xl">
            <History size={26} color="#0f172a" />
          </View>
        </Pressable>
      </ScrollView>

      {/* Solid Left-Side Navigation Drawer */}
      <Modal visible={menuOpen} animationType="fade" transparent>
        <View className="flex-1 flex-row bg-black/75">
          <View className="w-4/5 max-w-xs h-full bg-slate-900 border-r-2 border-sky-500 p-5 pt-10 justify-between">
            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="flex-row items-center justify-between mb-5 pb-3 border-b border-slate-800">
                <Text className="text-white text-xl font-black">⚙️ {t('settingsMenu')}</Text>
                <Pressable
                  onPress={() => {
                    playClickSound(soundEffectsEnabled);
                    setMenuOpen(false);
                  }}
                  className="bg-slate-800 p-2 rounded-xl"
                >
                  <X size={18} color="#cbd5e1" />
                </Pressable>
              </View>

              {/* Animated Toggle: Sound Effects */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-3 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-3">
                  <Volume2 size={18} color="#38bdf8" />
                  <View className="ml-2.5 flex-1">
                    <Text className="text-white font-bold text-sm">{t('soundEffects')}</Text>
                    <Text className="text-slate-400 text-[11px]">
                      {soundEffectsEnabled ? t('enabled') : t('disabled')}
                    </Text>
                  </View>
                </View>
                <AnimatedToggle
                  value={soundEffectsEnabled}
                  onValueChange={(next) => {
                    setSoundEffectsEnabled(next);
                    if (next) playClickSound(true);
                  }}
                  activeColor="#10b981"
                />
              </View>

              {/* Animated Toggle: Voice Reader */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-3 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-3">
                  <Sparkles size={18} color="#fbbf24" />
                  <View className="ml-2.5 flex-1">
                    <Text className="text-white font-bold text-sm">{t('voiceReader')}</Text>
                    <Text className="text-slate-400 text-[11px]">
                      {speechEnabled ? t('enabled') : t('disabled')}
                    </Text>
                  </View>
                </View>
                <AnimatedToggle
                  value={speechEnabled}
                  onValueChange={(next) => {
                    playClickSound(soundEffectsEnabled);
                    setSpeechEnabled(next);
                  }}
                  activeColor="#0ea5e9"
                />
              </View>

              {/* Global Language */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-3">
                <View className="flex-row items-center mb-2.5">
                  <Globe size={18} color="#a78bfa" />
                  <Text className="text-white font-bold text-sm ml-2">{t('selectLanguage')}</Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {SUPPORTED_LANGUAGES.map((langItem) => {
                    const selected = globalLanguage === langItem.code;
                    return (
                      <Pressable
                        key={langItem.code}
                        onPress={async () => {
                          playClickSound(soundEffectsEnabled);
                          await setGlobalLanguage(langItem.code);
                        }}
                        className={`px-4 py-2 rounded-xl border ${
                          selected
                            ? 'bg-violet-600 border-violet-300'
                            : 'bg-slate-900 border-slate-700'
                        }`}
                      >
                        <Text className="text-white font-bold text-xs">{langItem.nativeLabel}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Daily Word Target */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-3">
                <Text className="text-white font-bold text-sm mb-2">
                  🎯 {t('dailyWordTargetLabel')} ({activeProfile.daily_word_target || 5})
                </Text>
                <View className="flex-row flex-wrap gap-2 mb-2.5">
                  {[5, 10, 15, 20].map((val) => {
                    const active = (activeProfile.daily_word_target || 5) === val;
                    return (
                      <Pressable
                        key={val}
                        onPress={async () => {
                          playClickSound(soundEffectsEnabled);
                          await setDailyWordTarget(val);
                        }}
                        className={`px-3 py-1.5 rounded-xl border ${
                          active
                            ? 'bg-fuchsia-600 border-fuchsia-300'
                            : 'bg-slate-900 border-slate-700'
                        }`}
                      >
                        <Text className="text-white font-bold text-xs">{val}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View className="flex-row gap-2">
                  <TextInput
                    value={customTargetInput}
                    onChangeText={setCustomTargetInput}
                    keyboardType="number-pad"
                    placeholder="Custom (1-50)"
                    placeholderTextColor="#64748b"
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-white text-xs"
                  />
                  <Pressable
                    onPress={async () => {
                      const num = Number(customTargetInput);
                      if (num >= 1 && num <= 50) {
                        playClickSound(soundEffectsEnabled);
                        await setDailyWordTarget(num);
                        setCustomTargetInput('');
                      }
                    }}
                    className="bg-fuchsia-600 px-3 py-1.5 rounded-xl justify-center"
                  >
                    <Text className="text-white font-bold text-xs">Set</Text>
                  </Pressable>
                </View>
              </View>

              {/* Daily / Weekly Notification Reminders */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-3">
                <View className="flex-row items-center mb-2">
                  <Bell size={16} color="#fbbf24" />
                  <Text className="text-white font-bold text-sm ml-2">Study Reminders (4h)</Text>
                </View>
                <Text className="text-slate-400 text-[10px] mb-2.5">
                  Reminds every 4 hours until today’s/week’s task is solved.
                </Text>

                <View className="flex-row gap-1.5 mb-2.5">
                  {(['DAILY', 'WEEKLY', 'OFF'] as ReminderFrequency[]).map((freq) => (
                    <Pressable
                      key={freq}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setReminderConfig(freq, reminderSubject);
                      }}
                      className={`flex-1 py-1.5 rounded-xl border items-center ${
                        reminderFrequency === freq
                          ? 'bg-amber-500 border-amber-300'
                          : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-extrabold ${
                          reminderFrequency === freq ? 'text-slate-950' : 'text-slate-300'
                        }`}
                      >
                        {freq}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View className="flex-row gap-1.5">
                  {(['MATH', 'ENGLISH', 'BOTH'] as ReminderSubject[]).map((subj) => (
                    <Pressable
                      key={subj}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setReminderConfig(reminderFrequency, subj);
                      }}
                      className={`flex-1 py-1.5 rounded-xl border items-center ${
                        reminderSubject === subj
                          ? 'bg-sky-600 border-sky-300'
                          : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <Text className="text-[11px] font-extrabold text-white">{subj}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Cloud Sync Button */}
              <View className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 mb-4">
                <Text className="text-white font-bold text-sm mb-1">☁️ Cloud Sync</Text>
                <Text className="text-slate-400 text-[10px] mb-2.5">
                  Auto-syncs on app open. Tap below to manually refresh lessons, vocabulary &amp; scores.
                </Text>
                <Pressable
                  onPress={async () => {
                    playClickSound(soundEffectsEnabled);
                    setSyncStatusMsg('Syncing...');
                    const ok = await syncAllNow();
                    setSyncStatusMsg(
                      ok
                        ? '✓ Synced lessons, vocab, games & profile!'
                        : '✕ Server unreachable right now.'
                    );
                  }}
                  className="bg-emerald-600 py-2.5 rounded-xl items-center"
                >
                  <Text className="text-white font-bold text-xs">Sync Now</Text>
                </Pressable>
                {syncStatusMsg && (
                  <Text className="text-sky-300 text-[11px] font-semibold mt-2 text-center">
                    {syncStatusMsg}
                  </Text>
                )}
              </View>
            </ScrollView>

            <Text className="text-slate-500 text-xs text-center pt-2">
              Math & English Guru • Offline Ready
            </Text>
          </View>

          <Pressable className="flex-1" onPress={() => setMenuOpen(false)} />
        </View>
      </Modal>

      {/* Solid Profile Switcher, Editor & Creator Modal (Finger-Tracking Swipe Down) */}
      <Modal visible={profileModalOpen} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/75">
          <Pressable className="flex-1" onPress={closeProfileModal} />
          <Animated.View
            style={{ transform: [{ translateY: sheetTranslateY }] }}
            className="bg-slate-900 border-t-2 border-sky-400 rounded-t-3xl px-5 pt-3 pb-6 max-h-[88%]"
          >
            <View {...panResponder.panHandlers} className="items-center py-2.5 mb-2">
              <View className="w-16 h-1.5 rounded-full bg-slate-600" />
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-white text-lg font-extrabold">{t('switchProfile')}</Text>
                <Pressable
                  onPress={closeProfileModal}
                  className="bg-slate-800 px-3 py-1 rounded-full"
                >
                  <Text className="text-slate-300 text-xs font-bold">✕</Text>
                </Pressable>
              </View>

              {profiles.map((p) => {
                const isSelected = p.id === activeProfile.id;
                return (
                  <View
                    key={p.id}
                    className={`flex-row items-center justify-between p-3 rounded-2xl mb-2.5 border-2 ${
                      isSelected
                        ? 'bg-sky-950 border-sky-400'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  >
                    <Pressable
                      onPress={async () => {
                        playClickSound(soundEffectsEnabled);
                        await switchProfile(p.id);
                        setProfileModalOpen(false);
                      }}
                      className="flex-row items-center flex-1"
                    >
                      <Text className="text-2xl mr-3">{AVATARS[p.avatar] ?? '🦉'}</Text>
                      <View>
                        <Text className="text-white font-bold">{p.name}</Text>
                        <Text className="text-slate-300 text-xs">
                          {t('standard', { num: p.standard })} • {p.total_marks} pts
                        </Text>
                      </View>
                    </Pressable>

                    <View className="flex-row items-center gap-2">
                      {isSelected && <UserCheck size={18} color="#38bdf8" />}
                      <Pressable
                        onPress={() => openEditMode(p)}
                        className="bg-slate-700 p-2 rounded-xl"
                      >
                        <Pencil size={15} color="#fde68a" />
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          playClickSound(soundEffectsEnabled);
                          Alert.alert(
                            'Delete Student Profile?',
                            `Are you sure you want to delete "${p.name}"? All local scores and progress for this student will be removed.`,
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Delete',
                                style: 'destructive',
                                onPress: async () => {
                                  await deleteProfile(p.id);
                                  if (editingProfileId === p.id) {
                                    openAddMode();
                                  }
                                },
                              },
                            ]
                          );
                        }}
                        className="bg-rose-950 border border-rose-500/40 p-2 rounded-xl"
                      >
                        <Trash2 size={15} color="#fda4af" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              <View className="mt-3 p-4 rounded-2xl bg-slate-800 border border-slate-700">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-sky-300 font-extrabold text-sm">
                    {editingProfileId ? '✏️ Edit Student Profile' : `+ ${t('addProfile')}`}
                  </Text>
                  {editingProfileId && (
                    <Pressable onPress={openAddMode}>
                      <Text className="text-xs text-slate-400 underline">New Profile</Text>
                    </Pressable>
                  )}
                </View>

                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder={t('studentName')}
                  placeholderTextColor="#94a3b8"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white mb-3"
                />

                <View className="flex-row justify-between mb-3">
                  {Object.entries(AVATARS).map(([key, emoji]) => (
                    <Pressable
                      key={key}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setFormAvatar(key);
                      }}
                      className={`p-2.5 rounded-xl border ${
                        formAvatar === key
                          ? 'bg-sky-600 border-sky-300'
                          : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <Text className="text-2xl">{emoji}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text className="text-slate-300 text-xs mb-2">{t('selectStandard')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
                  {STANDARDS.map((s) => (
                    <Pressable
                      key={s}
                      onPress={() => {
                        playClickSound(soundEffectsEnabled);
                        setFormStd(s);
                      }}
                      className={`mr-2 px-3.5 py-2 rounded-xl border ${
                        formStd === s
                          ? 'bg-sky-500 border-sky-300'
                          : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <Text className="text-white font-bold text-xs">{s}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => {
                      playClickSound(soundEffectsEnabled);
                      closeProfileModal();
                    }}
                    className="flex-1 bg-slate-700 py-3.5 rounded-xl items-center"
                  >
                    <Text className="text-slate-200 font-bold">{t('cancel')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSaveProfile}
                    className="flex-1 bg-sky-500 py-3.5 rounded-xl flex-row items-center justify-center"
                  >
                    <Plus size={18} color="#fff" />
                    <Text className="text-white font-bold ml-1">
                      {editingProfileId ? 'Save Changes' : t('createProfile')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
