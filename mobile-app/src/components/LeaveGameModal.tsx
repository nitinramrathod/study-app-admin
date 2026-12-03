import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Gamepad2, Home, LogOut, Play, Sparkles, Trophy, X } from 'lucide-react-native';
import { playClickSound } from '../utils/soundEffects';

interface LeaveGameModalProps {
  visible: boolean;
  accent?: 'sky' | 'fuchsia';
  soundEffectsEnabled: boolean;
  currentQuestion?: number;
  totalQuestions?: number;
  marksEarned?: number;
  badgeText?: string;
  titleText?: string;
  bodyText?: string;
  stayText?: string;
  confirmText?: string;
  confirmIcon?: 'home' | 'back' | 'exit';
  onResume: () => void;
  onGoHome: () => void;
}

export function LeaveGameModal({
  visible,
  accent = 'sky',
  soundEffectsEnabled,
  currentQuestion,
  totalQuestions,
  marksEarned,
  badgeText = '⏸️ Game Paused',
  titleText,
  bodyText,
  stayText,
  confirmText,
  confirmIcon = 'home',
  onResume,
  onGoHome,
}: LeaveGameModalProps) {
  const { t } = useTranslation();

  const scaleAnim = useRef(new Animated.Value(0.84)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    scaleAnim.setValue(0.84);
    opacityAnim.setValue(0);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        bounciness: 12,
        speed: 18,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 170,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scaleAnim, visible]);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim, visible]);

  const iconTranslateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const iconRotate = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-6deg', '6deg', '-6deg'],
  });
  const sparkleScale = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.2] });

  const isFuchsia = accent === 'fuchsia';
  const cardBorder = isFuchsia ? 'border-fuchsia-400' : 'border-sky-400';
  const bannerBg = isFuchsia ? 'bg-fuchsia-700' : 'bg-indigo-600';

  const handleCloseOrResume = () => {
    playClickSound(soundEffectsEnabled);
    onResume();
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={handleCloseOrResume}
    >
      <View className="flex-1 bg-black/80 items-center justify-center px-5">
        <Pressable className="absolute inset-0" onPress={handleCloseOrResume} />

        <Animated.View
          style={{
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          }}
          className={`w-full max-w-sm bg-slate-900 border-4 ${cardBorder} rounded-3xl overflow-hidden shadow-2xl`}
        >
          {/* Colorful Top Banner with Floating Mascot Icon & Close Button */}
          <View className={`${bannerBg} px-5 pt-4 pb-5 items-center relative`}>
            <Pressable
              onPress={handleCloseOrResume}
              accessibilityLabel="Close"
              className="absolute top-3.5 right-3.5 bg-rose-500 border-b-2 border-rose-700 p-2 rounded-2xl active:scale-95 z-10"
            >
              <X size={18} color="#ffffff" strokeWidth={3} />
            </Pressable>

            <View className="flex-row items-center justify-center mt-1 mb-2.5">
              <Animated.View
                style={{ transform: [{ scale: sparkleScale }] }}
                className="mr-2"
              >
                <Sparkles size={18} color="#fde68a" />
              </Animated.View>

              <Animated.View
                style={{
                  transform: [{ translateY: iconTranslateY }, { rotate: iconRotate }],
                }}
                className="w-16 h-16 rounded-3xl bg-amber-400 border-2 border-amber-200 items-center justify-center shadow"
              >
                <Gamepad2 size={34} color="#0f172a" />
              </Animated.View>

              <Animated.View
                style={{ transform: [{ scale: sparkleScale }] }}
                className="ml-2"
              >
                <Sparkles size={18} color="#fde68a" />
              </Animated.View>
            </View>

            <Text className="text-amber-200 text-[10px] font-black uppercase tracking-wider mb-0.5">
              {badgeText}
            </Text>
            <Text className="text-white text-xl font-black text-center">
              {titleText ?? t('leaveGameTitle')}
            </Text>
          </View>

          {/* Body */}
          <View className="p-5 items-center">
            {currentQuestion !== undefined && totalQuestions !== undefined && (
              <View className="flex-row items-center justify-center gap-2 mb-3.5">
                <View className="bg-slate-800 border border-slate-700 px-3 py-1 rounded-full">
                  <Text className="text-sky-300 text-xs font-black">
                    🎯 Q {currentQuestion} / {totalQuestions}
                  </Text>
                </View>
                {marksEarned !== undefined && (
                  <View className="bg-amber-500/20 border border-amber-400/50 px-3 py-1 rounded-full flex-row items-center">
                    <Trophy size={12} color="#fbbf24" />
                    <Text className="text-amber-200 text-xs font-black ml-1">
                      +{marksEarned} Marks
                    </Text>
                  </View>
                )}
              </View>
            )}

            <Text className="text-slate-300 text-xs font-semibold text-center mb-5 leading-5">
              {bodyText ?? t('leaveGameBody')}
            </Text>

            <View className="w-full gap-3">
              <Pressable
                onPress={handleCloseOrResume}
                className="bg-emerald-500 border-2 border-emerald-300 border-b-4 border-b-emerald-800 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
              >
                <Play size={18} color="#ffffff" fill="#ffffff" />
                <Text className="text-white font-black text-sm ml-2">
                  {stayText ?? t('resumeGame')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playClickSound(soundEffectsEnabled);
                  onGoHome();
                }}
                className="bg-rose-600 border-2 border-rose-400 border-b-4 border-b-rose-800 py-3.5 rounded-2xl flex-row items-center justify-center active:opacity-90"
              >
                {confirmIcon === 'exit' ? (
                  <LogOut size={18} color="#ffffff" />
                ) : confirmIcon === 'back' ? (
                  <ArrowLeft size={18} color="#ffffff" />
                ) : (
                  <Home size={18} color="#ffffff" />
                )}
                <Text className="text-white font-black text-sm ml-2">
                  {confirmText ?? t('goHome')}
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
