import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { Sparkles, Star } from 'lucide-react-native';

interface CountingFeedbackPopupProps {
  visible: boolean;
  variant: 'HAPPY' | 'SAD';
  title: string;
  subtitle: string;
  badgeText?: string;
  stars?: 0 | 1 | 2 | 3;
  onDismiss?: () => void;
}

export function CountingFeedbackPopup({
  visible,
  variant,
  title,
  subtitle,
  badgeText,
  stars,
  onDismiss,
}: CountingFeedbackPopupProps) {
  const entranceScale = useRef(new Animated.Value(0.65)).current;
  const entranceOpacity = useRef(new Animated.Value(0)).current;
  const faceMotion = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    entranceScale.setValue(0.65);
    entranceOpacity.setValue(0);
    shakeX.setValue(0);

    Animated.parallel([
      Animated.spring(entranceScale, {
        toValue: 1,
        bounciness: 14,
        speed: 18,
        useNativeDriver: true,
      }),
      Animated.timing(entranceOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    if (variant === 'SAD') {
      Animated.sequence([
        Animated.timing(shakeX, { toValue: -12, duration: 65, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 12, duration: 65, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -9, duration: 65, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 9, duration: 65, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -5, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(faceMotion, { toValue: 1, duration: 480, useNativeDriver: true }),
        Animated.timing(faceMotion, { toValue: 0, duration: 480, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [entranceOpacity, entranceScale, faceMotion, shakeX, variant, visible]);

  const isHappy = variant === 'HAPPY';

  const faceTranslateY = faceMotion.interpolate({
    inputRange: [0, 1],
    outputRange: isHappy ? [0, -12] : [0, 5],
  });
  const faceScale = faceMotion.interpolate({
    inputRange: [0, 1],
    outputRange: isHappy ? [1, 1.14] : [1, 0.94],
  });
  const faceRotate = faceMotion.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: isHappy ? ['-5deg', '5deg', '-5deg'] : ['-7deg', '7deg', '-7deg'],
  });
  const starScale = faceMotion.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.25],
  });

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <Pressable
        onPress={onDismiss}
        className="flex-1 bg-black/55 items-center justify-center px-6"
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 320,
            opacity: entranceOpacity,
            transform: [{ scale: entranceScale }, { translateX: shakeX }],
          }}
        >
          <View
            className={`w-full rounded-3xl p-6 items-center border-4 shadow-2xl ${
              isHappy
                ? 'bg-emerald-950 border-emerald-400'
                : 'bg-slate-900 border-rose-400'
            }`}
          >
            {/* Animated Happy or Sad Face */}
            <View className="flex-row items-center justify-center mb-3">
              {isHappy ? (
                <Animated.View
                  key="happy-star-left"
                  style={{ marginRight: 12, transform: [{ scale: starScale }] }}
                >
                  <Sparkles size={22} color="#fde68a" />
                </Animated.View>
              ) : null}

              <Animated.View
                key="popup-face"
                style={{
                  transform: [
                    { translateY: faceTranslateY },
                    { scale: faceScale },
                    { rotate: faceRotate },
                  ],
                }}
              >
                <View
                  className={`w-24 h-24 rounded-full border-4 items-center justify-center ${
                    isHappy
                      ? 'bg-amber-400/25 border-amber-300'
                      : 'bg-rose-500/20 border-rose-400'
                  }`}
                >
                  <Text className="text-6xl">{isHappy ? '😄' : '😢'}</Text>
                </View>
              </Animated.View>

              {isHappy ? (
                <Animated.View
                  key="happy-star-right"
                  style={{ marginLeft: 12, transform: [{ scale: starScale }] }}
                >
                  <Sparkles size={22} color="#fde68a" />
                </Animated.View>
              ) : null}
            </View>

            <Text
              className={`text-2xl font-black text-center mb-1 ${
                isHappy ? 'text-emerald-200' : 'text-rose-200'
              }`}
            >
              {title}
            </Text>

            <Text className="text-white text-sm font-bold text-center leading-5">
              {subtitle}
            </Text>

            {stars !== undefined ? (
              <View key="popup-stars-row" className="flex-row items-center justify-center gap-2 mt-3">
                {[1, 2, 3].map((s) => {
                  const earned = stars >= s;
                  return (
                    <View
                      key={`star_${s}`}
                      className={`p-1.5 rounded-2xl border ${
                        earned
                          ? 'bg-amber-400/20 border-amber-300'
                          : 'bg-slate-800/80 border-slate-700'
                      }`}
                    >
                      <Star
                        size={26}
                        color={earned ? '#fbbf24' : '#475569'}
                        fill={earned ? '#fbbf24' : 'transparent'}
                      />
                    </View>
                  );
                })}
              </View>
            ) : null}

            {badgeText ? (
              <View
                key="popup-badge"
                className={`mt-3.5 px-4 py-1.5 rounded-full border ${
                  isHappy
                    ? 'bg-amber-400 border-amber-200'
                    : 'bg-rose-500/25 border-rose-400/50'
                }`}
              >
                <Text
                  className={`text-xs font-black ${
                    isHappy ? 'text-slate-950' : 'text-rose-200'
                  }`}
                >
                  {badgeText}
                </Text>
              </View>
            ) : null}
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
