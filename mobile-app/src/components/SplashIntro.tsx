import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

interface SplashIntroProps {
  onFinish: () => void;
}

const APP_ICON = require('../../assets/favicon.png');

interface FloatingTile {
  symbol: string;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  bgClass: string;
  textClass: string;
  dir: 1 | -1;
}

const FLOATING_TILES: FloatingTile[] = [
  { symbol: 'A', top: 54, left: 26, bgClass: 'bg-rose-500/25 border-rose-300/50', textClass: 'text-rose-200', dir: 1 },
  { symbol: '+', top: 76, right: 32, bgClass: 'bg-emerald-500/25 border-emerald-300/50', textClass: 'text-emerald-200', dir: -1 },
  { symbol: 'B', top: 148, right: 24, bgClass: 'bg-sky-500/25 border-sky-300/50', textClass: 'text-sky-200', dir: 1 },
  { symbol: '−', top: 158, left: 32, bgClass: 'bg-amber-500/25 border-amber-300/50', textClass: 'text-amber-200', dir: -1 },
  { symbol: 'C', bottom: 175, left: 26, bgClass: 'bg-violet-500/25 border-violet-300/50', textClass: 'text-violet-200', dir: 1 },
  { symbol: '=', bottom: 168, right: 28, bgClass: 'bg-cyan-500/25 border-cyan-300/50', textClass: 'text-cyan-200', dir: -1 },
  { symbol: 'D', bottom: 88, right: 44, bgClass: 'bg-fuchsia-500/25 border-fuchsia-300/50', textClass: 'text-fuchsia-200', dir: 1 },
  { symbol: '×', bottom: 96, left: 46, bgClass: 'bg-amber-400/25 border-amber-200/50', textClass: 'text-amber-100', dir: -1 },
];

const TUBE_WIDTH = 248;

export function SplashIntro({ onFinish }: SplashIntroProps) {
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const haloAnim = useRef(new Animated.Value(0)).current;
  const moveAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const tubeFillAnim = useRef(new Animated.Value(0)).current;
  const waveShiftAnim = useRef(new Animated.Value(0)).current;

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
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start();

    const haloLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(haloAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(haloAnim, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const moveLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(moveAnim, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(moveAnim, {
          toValue: -1,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const shakeLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 1,
          duration: 140,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -1,
          duration: 280,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 140,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(220),
      ])
    );

    const waveLoop = Animated.loop(
      Animated.timing(waveShiftAnim, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    haloLoop.start();
    moveLoop.start();
    shakeLoop.start();
    waveLoop.start();

    Animated.timing(tubeFillAnim, {
      toValue: 1,
      duration: 1950,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      onFinish();
    }, 2150);

    return () => {
      clearTimeout(timer);
      haloLoop.stop();
      moveLoop.stop();
      shakeLoop.stop();
      waveLoop.stop();
    };
  }, [haloAnim, logoOpacity, logoScale, moveAnim, onFinish, shakeAnim, tubeFillAnim, waveShiftAnim]);

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      className="flex-1 bg-slate-950 items-center justify-center px-6 relative overflow-hidden"
    >
      {/* Ambient Background Orbs */}
      <View
        pointerEvents="none"
        className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-indigo-600/25"
      />
      <View
        pointerEvents="none"
        className="absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-sky-500/20"
      />

      {/* Moving & Shaking Animated A B C D and + − = × Badges */}
      {FLOATING_TILES.map((tile) => {
        const dy = moveAnim.interpolate({
          inputRange: [-1, 1],
          outputRange: tile.dir === 1 ? [-8, 8] : [8, -8],
        });
        const rot = shakeAnim.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: tile.dir === 1 ? ['-11deg', '0deg', '11deg'] : ['11deg', '0deg', '-11deg'],
        });
        return (
          <Animated.View
            key={tile.symbol}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tile.top,
              bottom: tile.bottom,
              left: tile.left,
              right: tile.right,
              transform: [{ translateY: dy }, { rotate: rot }],
            }}
            className={`w-12 h-12 rounded-2xl border-2 items-center justify-center shadow-md ${tile.bgClass}`}
          >
            <Text className={`text-xl font-black ${tile.textClass}`}>{tile.symbol}</Text>
          </Animated.View>
        );
      })}

      {/* Center App Icon, Brand & Liquid Tube Loader */}
      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: logoScale }],
        }}
        className="items-center z-10"
      >
        <View className="relative items-center justify-center mb-5">
          {/* Glowing Halo Ring */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              width: 138,
              height: 138,
              borderRadius: 42,
              backgroundColor: '#38bdf8',
              opacity: haloAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.16, 0.4],
              }),
              transform: [
                {
                  scale: haloAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.95, 1.12],
                  }),
                },
              ],
            }}
          />

          <View className="w-28 h-28 rounded-[30px] bg-white border-4 border-amber-300 overflow-hidden shadow-2xl items-center justify-center p-2">
            <Image source={APP_ICON} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
          </View>
        </View>

        <View className="bg-amber-400/20 border border-amber-300/60 px-3.5 py-1 rounded-full mb-2">
          <Text className="text-amber-200 text-[10px] font-black uppercase tracking-widest">
            Protonity Learn
          </Text>
        </View>

        <Text className="text-white text-3xl font-black tracking-tight text-center">
          Math English Expert
        </Text>
        <Text className="text-sky-200 text-xs font-bold mt-1.5 tracking-wide">
          Play • Learn • Grow
        </Text>

        {/* Filling Glass Tube Liquid Loader */}
        <View className="mt-7 items-center">
          <View
            style={{ width: TUBE_WIDTH, height: 22 }}
            className="rounded-full bg-slate-900 border-2 border-sky-300/50 overflow-hidden p-0.5 justify-center shadow-lg"
          >
            <Animated.View
              style={{
                width: TUBE_WIDTH - 4,
                height: '100%',
                borderRadius: 999,
                overflow: 'hidden',
                transform: [
                  {
                    translateX: tubeFillAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-(TUBE_WIDTH - 4), 0],
                    }),
                  },
                ],
              }}
            >
              {/* Liquid Body */}
              <View className="flex-1 bg-emerald-500 rounded-full overflow-hidden justify-center">
                {/* Animated Wave Highlight Overlay */}
                <Animated.View
                  style={{
                    width: TUBE_WIDTH * 2,
                    height: '100%',
                    transform: [
                      {
                        translateX: waveShiftAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, -TUBE_WIDTH / 2],
                        }),
                      },
                    ],
                  }}
                >
                  <Svg width={TUBE_WIDTH * 2} height={18} viewBox="0 0 496 18">
                    <Path
                      d="M0 9 Q 31 2 62 9 T 124 9 T 186 9 T 248 9 T 310 9 T 372 9 T 434 9 T 496 9 L 496 18 L 0 18 Z"
                      fill="#38bdf8"
                      opacity={0.7}
                    />
                  </Svg>
                </Animated.View>

                {/* Glass Gloss Reflection Line */}
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 2,
                    left: 8,
                    right: 8,
                    height: 3,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255, 255, 255, 0.35)',
                  }}
                />
              </View>
            </Animated.View>
          </View>

          <Text className="text-slate-400 text-[11px] font-bold mt-2 tracking-wider">
            Loading Fun Adventures...
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}
