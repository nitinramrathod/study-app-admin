import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  BookA,
  BookOpen,
  Calculator,
  CheckCircle2,
  Gamepad2,
  History,
  Languages,
  Menu,
  Sparkles,
  Trophy,
} from 'lucide-react-native';
import type { SubjectType } from '../../shared/contracts';
import { HomeDrawerMenu } from '../components/HomeDrawerMenu';
import { LeaveGameModal } from '../components/LeaveGameModal';
import { AVATAR_EMOJIS, ProfilePopupModal } from '../components/ProfilePopupModal';
import { useAppStore } from '../store/useAppStore';
import { playClickSound } from '../utils/soundEffects';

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
  const [exitAppModalOpen, setExitAppModalOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (menuOpen) {
          setMenuOpen(false);
          return true;
        }
        if (profileModalOpen) {
          setProfileModalOpen(false);
          return true;
        }
        if (exitAppModalOpen) {
          setExitAppModalOpen(false);
          return true;
        }
        playClickSound(soundEffectsEnabled);
        setExitAppModalOpen(true);
        return true;
      });
      return () => sub.remove();
    }, [exitAppModalOpen, menuOpen, profileModalOpen, soundEffectsEnabled])
  );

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
  const soundEffectsRef = useRef(soundEffectsEnabled);
  soundEffectsRef.current = soundEffectsEnabled;

  const switcherPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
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
          playClickSound(soundEffectsRef.current);
          setActiveSubject(next);
        } else {
          Animated.spring(switcherSlide, {
            toValue: next === 'ENGLISH' ? 1 : 0,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(switcherSlide, {
          toValue: activeSubjectRef.current === 'ENGLISH' ? 1 : 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  if (!activeProfile) return null;

  const isEnglishMode = activeSubject === 'ENGLISH';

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
      edges={['top', 'bottom', 'left', 'right']}
      className={`flex-1 ${isEnglishMode ? 'bg-purple-950' : 'bg-sky-950'}`}
    >
      <ScrollView className="flex-1 px-5 pt-3" contentContainerStyle={{ paddingBottom: 36 }}>
        {/* Top Bar: Left Menu Button + Right Profile Pill (Solid Colors) */}
        <View className="flex-row items-center justify-between mb-3">
          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setMenuOpen(true);
            }}
            className={`border-2 border-b-4 rounded-2xl p-2.5 active:scale-95 ${
              isEnglishMode
                ? 'bg-fuchsia-400 border-fuchsia-200 border-b-fuchsia-600'
                : 'bg-amber-400 border-amber-200 border-b-amber-600'
            }`}
          >
            <Menu size={22} color="#0f172a" />
          </Pressable>

          <Pressable
            onPress={() => {
              playClickSound(soundEffectsEnabled);
              setProfileModalOpen(true);
            }}
            className={`flex-row items-center border-2 rounded-full px-3.5 py-1.5 active:opacity-85 ${
              isEnglishMode
                ? 'bg-purple-900 border-fuchsia-400'
                : 'bg-slate-900 border-sky-400'
            }`}
          >
            <Text className="text-xl mr-2">{AVATAR_EMOJIS[activeProfile.avatar] ?? '🦉'}</Text>
            <View>
              <Text className="text-white font-extrabold text-xs">{activeProfile.name}</Text>
              <Text className="text-amber-300 text-[11px] font-bold">
                {t('standard', { num: activeProfile.standard })} ▾
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Compact Greeting Strip */}
        <View
          className={`border rounded-2xl px-3.5 py-2.5 mb-3.5 flex-row items-center justify-between ${
            isEnglishMode
              ? 'bg-fuchsia-900/70 border-fuchsia-400/60'
              : 'bg-indigo-900/70 border-indigo-400/60'
          }`}
        >
          <View className="flex-row items-center flex-1 pr-2">
            <View className="bg-slate-950/40 p-1.5 rounded-xl mr-2.5">
              {isEnglishMode ? (
                <Languages size={18} color="#fde68a" />
              ) : (
                <Calculator size={18} color="#fde68a" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-white text-sm font-black" numberOfLines={1}>
                Hi {activeProfile.name}! Ready to learn?
              </Text>
              <Text className="text-amber-200 text-[11px] font-bold" numberOfLines={1}>
                {isEnglishMode ? '📖 English' : '🧮 Math'} •{' '}
                {t('standard', { num: activeProfile.standard })}
              </Text>
            </View>
          </View>
          <View className="bg-slate-950/45 px-2.5 py-1 rounded-full shrink-0">
            <Text className="text-amber-300 text-[11px] font-black">
              🏆 {activeProfile.total_marks}
            </Text>
          </View>
        </View>

        {/* Draggable Dual-Subject Switcher (Math | English) */}
        <View
          onLayout={(e) => setSwitcherWidth(e.nativeEvent.layout.width)}
          {...switcherPanResponder.panHandlers}
          className="relative flex-row bg-slate-900 border-2 border-slate-700 rounded-2xl p-1.5 mb-4"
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

        {/* PRIMARY FOCUS: Play Games & Study Room (Unified wording across Math & English) */}
        <Pressable
          onPress={() => navigateWithSound(isEnglishMode ? '/english/games' : '/game/setup')}
          className="bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 rounded-3xl p-5 mb-3.5 flex-row items-center justify-between active:opacity-90"
        >
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-2 mb-1">
              <View className="bg-slate-950/25 px-2.5 py-0.5 rounded-full">
                <Text className="text-emerald-50 text-[10px] font-black uppercase tracking-wider">
                  {isEnglishMode ? 'English Arena' : 'Math Arena'}
                </Text>
              </View>
            </View>
            <Text className="text-white text-2xl font-black">🎮 {t('playGames')}</Text>
            <Text className="text-emerald-50 text-xs font-bold mt-1">
              {isEnglishMode ? t('englishGamesDesc') : t('playMathDesc')}
            </Text>
          </View>
          <View className="bg-emerald-700 border border-emerald-300/40 p-3.5 rounded-2xl items-center justify-center">
            <Gamepad2 size={32} color="#ffffff" />
          </View>
        </Pressable>

        <Pressable
          onPress={() => navigateWithSound(isEnglishMode ? '/english/lessons' : '/study')}
          className={`border-2 border-b-4 rounded-3xl p-5 mb-4 flex-row items-center justify-between active:opacity-90 ${
            isEnglishMode
              ? 'bg-violet-600 border-violet-300 border-b-violet-900'
              : 'bg-indigo-600 border-indigo-300 border-b-indigo-900'
          }`}
        >
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-2 mb-1">
              <View className="bg-slate-950/25 px-2.5 py-0.5 rounded-full">
                <Text className="text-white text-[10px] font-black uppercase tracking-wider">
                  {isEnglishMode ? 'English Lessons' : 'Math Lessons'}
                </Text>
              </View>
            </View>
            <Text className="text-white text-2xl font-black">📚 {t('studyRoom')}</Text>
            <Text className="text-indigo-100 text-xs font-bold mt-1">
              {isEnglishMode ? t('studyRoomEnglishDesc') : t('studyRoomDesc')}
            </Text>
          </View>
          <View
            className={`border border-white/25 p-3.5 rounded-2xl items-center justify-center ${
              isEnglishMode ? 'bg-violet-800' : 'bg-indigo-800'
            }`}
          >
            {isEnglishMode ? (
              <BookA size={32} color="#ffffff" />
            ) : (
              <BookOpen size={32} color="#ffffff" />
            )}
          </View>
        </Pressable>

        {/* Daily Quest Card (Unified 2-Row Layout for Math & English) */}
        {!isEnglishMode ? (
          <Pressable
            onPress={() =>
              navigateWithSound('/game/play?operation=MIXED&level=1&timer=1&daily=1')
            }
            className="bg-sky-900 border-2 border-sky-400 rounded-3xl p-4 mb-4 active:opacity-90"
          >
            <View className="flex-row items-center justify-between gap-2 mb-2">
              <Text className="text-sky-200 font-black text-sm flex-1">
                ⚡ Daily 5 Math Problems
              </Text>
              <View className="bg-sky-950 border border-sky-400/50 px-2.5 py-0.5 rounded-full shrink-0">
                <Text className="text-sky-200 text-[10px] font-black">
                  {t('standard', { num: activeProfile.standard })}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="text-white font-bold text-xs">
                  {dailyMathDone ? '5 / 5 solved today ✓' : '0 / 5 solved today'}
                </Text>
                <View className="h-2 bg-sky-950 rounded-full overflow-hidden mt-1.5">
                  <View
                    style={{ width: dailyMathDone ? '100%' : '10%' }}
                    className={`h-full rounded-full ${
                      dailyMathDone ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </View>
              </View>
              <View
                className={`px-3.5 py-2 rounded-2xl flex-row items-center shrink-0 ${
                  dailyMathDone
                    ? 'bg-emerald-600 border-b-2 border-emerald-800'
                    : 'bg-amber-400 border-b-2 border-amber-600'
                }`}
              >
                {dailyMathDone && <CheckCircle2 size={14} color="#fff" />}
                <Text
                  className={`font-extrabold text-xs ${dailyMathDone ? 'ml-1 text-white' : 'text-slate-950'}`}
                >
                  {dailyMathDone ? 'Done' : 'Solve 5'}
                </Text>
              </View>
            </View>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => navigateWithSound('/english/vocab')}
            className="bg-fuchsia-900 border-2 border-fuchsia-400 rounded-3xl p-4 mb-4 active:opacity-90"
          >
            <View className="flex-row items-center justify-between gap-2 mb-2">
              <Text className="text-fuchsia-200 font-black text-sm flex-1">
                🌟 {t('dailyEnglishPractice')}
              </Text>
              <View className="bg-amber-400 px-2.5 py-0.5 rounded-full shrink-0">
                <Text className="text-slate-950 text-[10px] font-black">
                  🔥 {t('streakBadge', { days: activeProfile.english_streak || 0 })}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1">
                <Text className="text-white font-bold text-xs">
                  {t('dailyWordGoal', {
                    done: learnedVocabToday.length,
                    target: activeProfile.daily_word_target || 5,
                  })}
                </Text>
                <View className="h-2 bg-fuchsia-950 rounded-full overflow-hidden mt-1.5">
                  <View
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (learnedVocabToday.length /
                            Math.max(1, activeProfile.daily_word_target || 5)) *
                            100
                        )
                      )}%`,
                    }}
                    className="h-full bg-amber-400 rounded-full"
                  />
                </View>
              </View>
              <View className="bg-fuchsia-500 border-b-2 border-fuchsia-700 px-3.5 py-2 rounded-2xl shrink-0">
                <Text className="text-white font-extrabold text-xs">
                  {t('practiceWordsNow')}
                </Text>
              </View>
            </View>
          </Pressable>
        )}

        {/* Subject Quick Activities (2-Column Compact Tiles) */}
        {!isEnglishMode ? (
          <View className="flex-row gap-3 mb-4">
            <Pressable
              onPress={() => navigateWithSound('/game/counting')}
              className="flex-1 bg-rose-600 border-b-4 border-rose-800 rounded-3xl p-4 active:opacity-90"
            >
              <Text className="text-3xl mb-1">🍎</Text>
              <Text className="text-white text-base font-black">Fruit Counting</Text>
              <Text className="text-rose-100 text-[11px] font-semibold mt-0.5">
                Drag &amp; Count
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigateWithSound('/game/numbers')}
              className="flex-1 bg-sky-600 border-b-4 border-sky-800 rounded-3xl p-4 active:opacity-90"
            >
              <Text className="text-3xl mb-1">🔢</Text>
              <Text className="text-white text-base font-black">1-2-3 Audio</Text>
              <Text className="text-sky-100 text-[11px] font-semibold mt-0.5">
                Hindi &amp; English Voice
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="flex-row gap-3 mb-4">
            <Pressable
              onPress={() => navigateWithSound('/english/vocab')}
              className="flex-1 bg-cyan-600 border-b-4 border-cyan-800 rounded-3xl p-4 active:opacity-90"
            >
              <Text className="text-3xl mb-1">🗣️</Text>
              <Text className="text-white text-base font-black" numberOfLines={1}>
                {t('dailyVocab')}
              </Text>
              <Text className="text-cyan-100 text-[11px] font-semibold mt-0.5" numberOfLines={2}>
                5 Examples + Voice
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigateWithSound('/english/abcd')}
              className="flex-1 bg-pink-600 border-b-4 border-pink-800 rounded-3xl p-4 active:opacity-90"
            >
              <Text className="text-3xl mb-1">🅰️</Text>
              <Text className="text-white text-base font-black" numberOfLines={1}>
                ABCD Phonics
              </Text>
              <Text className="text-pink-100 text-[11px] font-semibold mt-0.5" numberOfLines={2}>
                Pictures &amp; Audio
              </Text>
            </Pressable>
          </View>
        )}

        {/* Compact Progress Dashboard */}
        <View className="flex-row gap-2.5 mb-4">
          <View className="flex-1 bg-slate-900 border-2 border-amber-400/70 rounded-2xl py-2.5 px-2 items-center">
            <View className="flex-row items-center gap-1">
              <Trophy size={15} color="#fbbf24" />
              <Text className="text-lg font-black text-white">{activeProfile.total_marks}</Text>
            </View>
            <Text className="text-amber-200 text-[10px] font-bold text-center">
              {t('totalMarks')}
            </Text>
          </View>

          <View className="flex-1 bg-slate-900 border-2 border-sky-400/70 rounded-2xl py-2.5 px-2 items-center">
            <View className="flex-row items-center gap-1">
              <Sparkles size={15} color="#38bdf8" />
              <Text className="text-lg font-black text-white">{activeProfile.study_points}</Text>
            </View>
            <Text className="text-sky-200 text-[10px] font-bold text-center">
              {t('studyPoints')}
            </Text>
          </View>

          <View className="flex-1 bg-slate-900 border-2 border-emerald-400/70 rounded-2xl py-2.5 px-2 items-center">
            <View className="flex-row items-center gap-1">
              <Gamepad2 size={15} color="#34d399" />
              <Text className="text-lg font-black text-white">{activeProfile.games_played}</Text>
            </View>
            <Text className="text-emerald-200 text-[10px] font-bold text-center">
              {t('gamesPlayed')}
            </Text>
          </View>
        </View>

        {cloudRank && (
          <View className="bg-slate-900 border border-amber-400/70 rounded-2xl py-2 px-4 mb-4 items-center">
            <Text className="text-xs font-extrabold text-amber-300">
              🏆 {t('cloudRank', { rank: cloudRank.rank, total: cloudRank.totalInStandard })}
            </Text>
          </View>
        )}

        {/* Creative Draw & Progress History Row */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => navigateWithSound('/game/magic-tracing')}
            className="flex-1 bg-fuchsia-600 border-b-4 border-fuchsia-800 rounded-3xl p-4 active:opacity-90"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-2xl">🪄</Text>
              <Sparkles size={18} color="#fde68a" />
            </View>
            <Text className="text-white text-sm font-black">Magic Tracing</Text>
            <Text className="text-fuchsia-100 text-[11px] font-semibold mt-0.5">
              A–Z, 0–9 &amp; Free Draw
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigateWithSound('/history')}
            className="flex-1 bg-amber-500 border-b-4 border-amber-700 rounded-3xl p-4 active:opacity-90"
          >
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-2xl">🌟</Text>
              <History size={18} color="#0f172a" />
            </View>
            <Text className="text-slate-950 text-sm font-black">{t('progressHistory')}</Text>
            <Text className="text-amber-950 text-[11px] font-bold mt-0.5">
              Scores &amp; Accuracy
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <HomeDrawerMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        isEnglishMode={isEnglishMode}
        activeProfile={activeProfile}
        globalLanguage={globalLanguage}
        soundEffectsEnabled={soundEffectsEnabled}
        speechEnabled={speechEnabled}
        reminderFrequency={reminderFrequency}
        reminderSubject={reminderSubject}
        onToggleSound={setSoundEffectsEnabled}
        onToggleSpeech={setSpeechEnabled}
        onChangeLanguage={setGlobalLanguage}
        onChangeDailyWordTarget={setDailyWordTarget}
        onChangeReminder={setReminderConfig}
        onSyncAll={syncAllNow}
      />

      <ProfilePopupModal
        visible={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        isEnglishMode={isEnglishMode}
        profiles={profiles}
        activeProfile={activeProfile}
        soundEffectsEnabled={soundEffectsEnabled}
        onSwitchProfile={switchProfile}
        onAddProfile={addProfile}
        onEditProfile={editProfile}
        onDeleteProfile={deleteProfile}
      />

      <LeaveGameModal
        visible={exitAppModalOpen}
        accent={isEnglishMode ? 'fuchsia' : 'sky'}
        soundEffectsEnabled={soundEffectsEnabled}
        badgeText="👋 Leaving Already?"
        titleText={t('exitAppTitle')}
        bodyText={t('exitAppBody')}
        stayText={t('stayAndPlay')}
        confirmText={t('yesExitApp')}
        confirmIcon="exit"
        onResume={() => setExitAppModalOpen(false)}
        onGoHome={() => {
          setExitAppModalOpen(false);
          BackHandler.exitApp();
        }}
      />
    </SafeAreaView>
  );
}
