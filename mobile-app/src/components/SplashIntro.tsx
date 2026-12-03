import { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SplashIntroProps {
  onFinish: () => void;
}

const FLOATING_SYMBOLS = ['+', 'A', '×', 'Z', '√'];

export function SplashIntro({ onFinish }: SplashIntroProps) {
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 5,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();

    const timer = setTimeout(() => {
      onFinish();
    }, 1850);

    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [floatAnim, logoOpacity, logoScale, onFinish]);

  const translateY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      className="flex-1 bg-sky-950 items-center justify-center px-6"
    >
      {/* Floating Math Symbols */}
      <View className="flex-row gap-5 mb-6">
        {FLOATING_SYMBOLS.map((sym, idx) => (
          <Animated.Text
            key={sym}
            style={{
              transform: [{ translateY: idx % 2 === 0 ? translateY : 0 }],
            }}
            className="text-amber-300 text-2xl font-black opacity-85"
          >
            {sym}
          </Animated.Text>
        ))}
      </View>

      {/* Animated Mascot & Math English Expert Title */}
      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: logoScale }],
        }}
        className="items-center"
      >
        <View className="bg-indigo-600/80 border-4 border-amber-300 w-28 h-28 rounded-full items-center justify-center mb-5 shadow-2xl">
          <Text className="text-6xl">🦉</Text>
        </View>

        <View className="bg-amber-400/20 border border-amber-300/60 px-3.5 py-1 rounded-full mb-2.5">
          <Text className="text-amber-200 text-[11px] font-black uppercase tracking-widest">
            Protonity Learn
          </Text>
        </View>

        <Text className="text-white text-3xl font-black tracking-wide text-center">
          Math English Expert
        </Text>
        <Text className="text-amber-300 text-sm font-extrabold mt-2 tracking-wide">
          ✨ Play • Learn • Grow ✨
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}
