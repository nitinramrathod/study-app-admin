import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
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
    backgroundMusicEnabled,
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
    setBackgroundMusicEnabled,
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

  // Distinct Play Games (energetic arcade) vs Study Room (calm floating glow) animations
  const gameBounceAnim = useRef(new Animated.Value(0)).current;
  const gameShineAnim = useRef(new Animated.Value(0)).current;
  const gamePressScale = useRef(new Animated.Value(1)).current;

  const studyFloatAnim = useRef(new Animated.Value(0)).current;
  const studyGlowAnim = useRef(new Animated.Value(0)).current;
  const studyPressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const gameBounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(gameBounceAnim, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(gameBounceAnim, {
          toValue: 0,
          duration: 650,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    const gameShineLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(gameShineAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(gameShineAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    const studyFloatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(studyFloatAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(studyFloatAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const studyGlowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(studyGlowAnim, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(studyGlowAnim, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    gameBounceLoop.start();
    gameShineLoop.start();
    studyFloatLoop.start();
    studyGlowLoop.start();

    return () => {
      gameBounceLoop.stop();
      gameShineLoop.stop();
      studyFloatLoop.stop();
      studyGlowLoop.stop();
    };
  }, [gameBounceAnim, gameShineAnim, studyFloatAnim, studyGlowAnim]);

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
      | '/english/revision'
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

        {/* PRIMARY FOCUS: Play Games (Arcade Bounce + Shimmer) & Study Room (Gentle Floating Glow) */}
        <Animated.View style={{ transform: [{ scale: gamePressScale }] }} className="mb-3.5">
          <Pressable
            onPressIn={() => {
              Animated.spring(gamePressScale, {
                toValue: 0.96,
                useNativeDriver: true,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(gamePressScale, {
                toValue: 1,
                friction: 5,
                useNativeDriver: true,
              }).start();
            }}
            onPress={() => navigateWithSound(isEnglishMode ? '/english/games' : '/game/setup')}
            className="relative overflow-hidden bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 rounded-3xl p-5 flex-row items-center justify-between"
          >
            {/* Moving Diagonal Arcade Shimmer */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -20,
                bottom: -20,
                width: 72,
                backgroundColor: 'rgba(255, 255, 255, 0.22)',
                transform: [
                  {
                    translateX: gameShineAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-140, 440],
                    }),
                  },
                  { rotate: '22deg' },
                ],
              }}
            />

            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2 mb-1">
                <View className="bg-slate-950/30 px-2.5 py-0.5 rounded-full">
                  <Text className="text-emerald-50 text-[10px] font-black uppercase tracking-wider">
                    {isEnglishMode ? 'English Arena' : 'Math Arena'}
                  </Text>
                </View>
                <View className="bg-amber-300 px-2 py-0.5 rounded-full">
                  <Text className="text-slate-950 text-[9px] font-black uppercase">
                    ⚡ Play &amp; Win
                  </Text>
                </View>
              </View>
              <Text className="text-white text-2xl font-black">🎮 {t('playGames')}</Text>
              <Text className="text-emerald-50 text-xs font-bold mt-1">
                {isEnglishMode ? t('englishGamesDesc') : t('playMathDesc')}
              </Text>
            </View>

            <Animated.View
              style={{
                transform: [
                  {
                    translateY: gameBounceAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -5],
                    }),
                  },
                  {
                    rotate: gameBounceAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: ['-7deg', '7deg', '-7deg'],
                    }),
                  },
                  {
                    scale: gameBounceAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.08],
                    }),
                  },
                ],
              }}
              className="bg-emerald-700 border-2 border-amber-300/70 p-3.5 rounded-2xl items-center justify-center shadow-lg"
            >
              <Gamepad2 size={32} color="#fef08a" />
            </Animated.View>
          </Pressable>
        </Animated.View>

        <Animated.View style={{ transform: [{ scale: studyPressScale }] }} className="mb-4">
          <Pressable
            onPressIn={() => {
              Animated.spring(studyPressScale, {
                toValue: 0.97,
                useNativeDriver: true,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(studyPressScale, {
                toValue: 1,
                friction: 6,
                useNativeDriver: true,
              }).start();
            }}
            onPress={() => navigateWithSound(isEnglishMode ? '/english/lessons' : '/study')}
            className={`relative overflow-hidden border-2 border-b-4 rounded-3xl p-5 flex-row items-center justify-between ${
              isEnglishMode
                ? 'bg-violet-600 border-violet-300 border-b-violet-900'
                : 'bg-indigo-600 border-indigo-300 border-b-indigo-900'
            }`}
          >
            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2 mb-1">
                <View className="bg-slate-950/30 px-2.5 py-0.5 rounded-full">
                  <Text className="text-white text-[10px] font-black uppercase tracking-wider">
                    {isEnglishMode ? 'English Lessons' : 'Math Lessons'}
                  </Text>
                </View>
                <View className="bg-sky-300/25 border border-sky-200/40 px-2 py-0.5 rounded-full">
                  <Text className="text-sky-100 text-[9px] font-black uppercase">
                    📖 Learn &amp; Read
                  </Text>
                </View>
              </View>
              <Text className="text-white text-2xl font-black">📚 {t('studyRoom')}</Text>
              <Text className="text-indigo-100 text-xs font-bold mt-1">
                {isEnglishMode ? t('studyRoomEnglishDesc') : t('studyRoomDesc')}
              </Text>
            </View>

            <View className="relative items-center justify-center">
              {/* Calm Breathing Halo */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 68,
                  height: 68,
                  borderRadius: 24,
                  backgroundColor: isEnglishMode ? '#e879f9' : '#38bdf8',
                  opacity: studyGlowAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.18, 0.45],
                  }),
                  transform: [
                    {
                      scale: studyGlowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.95, 1.16],
                      }),
                    },
                  ],
                }}
              />
              <Animated.View
                style={{
                  transform: [
                    {
                      translateY: studyFloatAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [2, -4],
                      }),
                    },
                  ],
                }}
                className={`border-2 border-white/35 p-3.5 rounded-2xl items-center justify-center ${
                  isEnglishMode ? 'bg-violet-800' : 'bg-indigo-800'
                }`}
              >
                {isEnglishMode ? (
                  <BookA size={32} color="#ffffff" />
                ) : (
                  <BookOpen size={32} color="#ffffff" />
                )}
              </Animated.View>
            </View>
          </Pressable>
        </Animated.View>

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
                  Mixed Arena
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
          (() => {
            const vocabTarget = activeProfile.daily_word_target || 5;
            const vocabDone = learnedVocabToday.length;
            const dailyEnglishDone = vocabDone >= vocabTarget;
            const extraVocabCount = Math.max(0, vocabDone - vocabTarget);
            return (
              <Pressable
                onPress={() => navigateWithSound('/english/vocab')}
                className={`border-2 rounded-3xl p-4 mb-4 active:opacity-90 ${
                  dailyEnglishDone
                    ? 'bg-emerald-950 border-emerald-400'
                    : 'bg-fuchsia-900 border-fuchsia-400'
                }`}
              >
                <View className="flex-row items-center justify-between gap-2 mb-2">
                  <Text
                    className={`font-black text-sm flex-1 ${
                      dailyEnglishDone ? 'text-emerald-200' : 'text-fuchsia-200'
                    }`}
                  >
                    {dailyEnglishDone
                      ? '🎉 Daily Vocabulary Completed!'
                      : `🌟 ${t('dailyEnglishPractice')}`}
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
                      {dailyEnglishDone
                        ? extraVocabCount > 0
                          ? `${vocabDone}/${vocabTarget} learned today (+${extraVocabCount} extra) • Learn more!`
                          : `You've completed today's ${vocabTarget} words! Tap to learn extra words.`
                        : t('dailyWordGoal', {
                            done: vocabDone,
                            target: vocabTarget,
                          })}
                    </Text>
                    <View
                      className={`h-2 rounded-full overflow-hidden mt-1.5 ${
                        dailyEnglishDone ? 'bg-emerald-900' : 'bg-fuchsia-950'
                      }`}
                    >
                      <View
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((vocabDone / Math.max(1, vocabTarget)) * 100)
                          )}%`,
                        }}
                        className={`h-full rounded-full ${
                          dailyEnglishDone ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                    </View>
                  </View>
                  <View
                    className={`px-3.5 py-2 rounded-2xl flex-row items-center shrink-0 border-b-2 ${
                      dailyEnglishDone
                        ? 'bg-emerald-600 border-emerald-800'
                        : 'bg-fuchsia-500 border-fuchsia-700'
                    }`}
                  >
                    {dailyEnglishDone && <CheckCircle2 size={14} color="#fff" />}
                    <Text
                      className={`font-extrabold text-xs text-white ${
                        dailyEnglishDone ? 'ml-1' : ''
                      }`}
                    >
                      {dailyEnglishDone ? 'Learn Extra' : t('practiceWordsNow')}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })()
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

        {isEnglishMode && (
          <Pressable
            onPress={() => navigateWithSound('/english/revision')}
            className="bg-emerald-600 border-b-4 border-emerald-800 rounded-3xl p-4 mb-4 flex-row items-center justify-between active:opacity-90"
          >
            <View className="flex-1 pr-3">
              <Text className="text-emerald-100 text-[10px] font-black uppercase tracking-wider">
                Spoken Practice
              </Text>
              <Text className="text-white text-lg font-black mt-0.5">
                🎤 Revision (Today • Yesterday • Custom)
              </Text>
              <Text className="text-emerald-100 text-[11px] font-semibold mt-0.5">
                Say spelling &amp; meaning aloud • Does not affect score stats
              </Text>
            </View>
            <Text className="text-3xl">🔁</Text>
          </Pressable>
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
        cloudRank={cloudRank}
        globalLanguage={globalLanguage}
        soundEffectsEnabled={soundEffectsEnabled}
        backgroundMusicEnabled={backgroundMusicEnabled}
        speechEnabled={speechEnabled}
        reminderFrequency={reminderFrequency}
        reminderSubject={reminderSubject}
        onToggleSound={setSoundEffectsEnabled}
        onToggleBackgroundMusic={(next) => void setBackgroundMusicEnabled(next)}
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
