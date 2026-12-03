import { useEffect, useRef } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

export type BoardFaceMood = 'THINKING' | 'HAPPY' | 'SAD';

interface CartoonBoardFaceProps {
  mood: BoardFaceMood;
  caption?: string;
}

export function CartoonBoardFace({ mood, caption }: CartoonBoardFaceProps) {
  const blinkScale = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const bounceScale = useRef(new Animated.Value(1)).current;
  const shakeX = useRef(new Animated.Value(0)).current;

  // Periodic natural eye blinking loop
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleBlink = () => {
      if (!active) return;
      timer = setTimeout(() => {
        if (!active) return;
        Animated.sequence([
          Animated.timing(blinkScale, {
            toValue: 0.1,
            duration: 75,
            useNativeDriver: true,
          }),
          Animated.timing(blinkScale, {
            toValue: 1,
            duration: 95,
            useNativeDriver: true,
          }),
        ]).start(() => {
          scheduleBlink();
        });
      }, 2200);
    };

    scheduleBlink();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [blinkScale]);

  // Gentle idle thinking bob loop
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  // Mood reaction animations
  useEffect(() => {
    if (mood === 'HAPPY') {
      shakeX.setValue(0);
      bounceScale.setValue(0.84);
      Animated.spring(bounceScale, {
        toValue: 1.08,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }).start(() => {
        Animated.spring(bounceScale, {
          toValue: 1,
          friction: 6,
          useNativeDriver: true,
        }).start();
      });
    } else if (mood === 'SAD') {
      bounceScale.setValue(1);
      shakeX.setValue(0);
      Animated.sequence([
        Animated.timing(shakeX, { toValue: -7, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 7, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -5, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 5, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
    } else {
      shakeX.setValue(0);
      bounceScale.setValue(1);
    }
  }, [bounceScale, mood, shakeX]);

  const floatY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });
  const pupilShiftX = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [-1.5, 2] });

  const bubbleBg =
    mood === 'HAPPY'
      ? 'bg-emerald-400 border-emerald-200'
      : mood === 'SAD'
        ? 'bg-rose-400 border-rose-200'
        : 'bg-amber-300 border-amber-100';

  const bubbleText =
    caption ??
    (mood === 'HAPPY' ? 'Yay!' : mood === 'SAD' ? 'Oh no!' : 'Hmm...');

  const faceStroke =
    mood === 'HAPPY' ? '#34d399' : mood === 'SAD' ? '#fb7185' : '#fde047';

  return (
    <Animated.View
      style={{
        transform: [{ translateY: floatY }, { translateX: shakeX }, { scale: bounceScale }],
      }}
    >
      <View className="items-center justify-center">
        {/* Mini thought / reaction bubble */}
        <View
          key={`bubble-${mood}`}
          className={`px-1.5 py-0.5 rounded-full border mb-0.5 ${bubbleBg}`}
        >
          <Text className="text-slate-950 font-black text-[9px]">
            {mood === 'THINKING' ? '🤔 ' : mood === 'HAPPY' ? '🌟 ' : '💧 '}
            {bubbleText}
          </Text>
        </View>

        {/* Cartoon Character Head */}
        <View className="relative items-center justify-center w-[54px] h-[54px]">
          <Svg width={54} height={54} viewBox="0 0 80 80">
            {/* Cute tuft / hair */}
            <Path
              d="M28 14 C32 4, 42 4, 44 13 C48 6, 56 8, 53 16 Z"
              fill="#f97316"
            />
            {/* Ears */}
            <Circle cx="12" cy="42" r="7" fill="#fcd34d" stroke={faceStroke} strokeWidth="2.5" />
            <Circle cx="68" cy="42" r="7" fill="#fcd34d" stroke={faceStroke} strokeWidth="2.5" />
            {/* Face Base */}
            <Circle cx="40" cy="42" r="28" fill="#fde68a" stroke={faceStroke} strokeWidth="3.5" />

            {/* Rosy Cheeks */}
            <Ellipse
              cx="23"
              cy="49"
              rx="5"
              ry="3"
              fill={mood === 'SAD' ? '#fda4af' : '#fb7185'}
              opacity={0.55}
            />
            <Ellipse
              cx="57"
              cy="49"
              rx="5"
              ry="3"
              fill={mood === 'SAD' ? '#fda4af' : '#fb7185'}
              opacity={0.55}
            />

            {/* Eyebrows */}
            {mood === 'HAPPY' ? (
              <>
                <Path d="M22 28 Q28 23 34 28" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                <Path d="M46 28 Q52 23 58 28" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              </>
            ) : mood === 'SAD' ? (
              <>
                <Path d="M21 31 Q28 29 34 25" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                <Path d="M46 25 Q52 29 59 31" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <>
                <Path d="M22 27 Q28 23 34 27" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <Path d="M46 25 Q52 21 58 26" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              </>
            )}

            {/* Mouth */}
            {mood === 'HAPPY' ? (
              <>
                <Path
                  d="M28 51 Q40 65 52 51 Z"
                  fill="#be123c"
                  stroke="#78350f"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <Path d="M34 57 Q40 61 46 57" fill="#fda4af" />
              </>
            ) : mood === 'SAD' ? (
              <Path
                d="M29 59 Q40 49 51 59"
                stroke="#78350f"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <Path
                d="M32 55 Q40 53 47 56"
                stroke="#78350f"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </Svg>

          {/* Animated Blinking Eyes Layer */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 20,
              left: 0,
              right: 0,
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 9,
              transform: [{ scaleY: blinkScale }],
            }}
          >
            {mood === 'HAPPY' ? (
              <>
                <View key="eye-happy-l" style={{ width: 9, height: 8, alignItems: 'center', justifyContent: 'center' }}>
                  <View
                    style={{
                      width: 8,
                      height: 6,
                      borderTopWidth: 2.5,
                      borderColor: '#1e293b',
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                    }}
                  />
                </View>
                <View key="eye-happy-r" style={{ width: 9, height: 8, alignItems: 'center', justifyContent: 'center' }}>
                  <View
                    style={{
                      width: 8,
                      height: 6,
                      borderTopWidth: 2.5,
                      borderColor: '#1e293b',
                      borderTopLeftRadius: 6,
                      borderTopRightRadius: 6,
                    }}
                  />
                </View>
              </>
            ) : (
              <>
                <View
                  key="eye-open-l"
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 4.5,
                    backgroundColor: '#ffffff',
                    borderWidth: 1.2,
                    borderColor: '#78350f',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Animated.View style={{ transform: [{ translateX: mood === 'THINKING' ? pupilShiftX : 0 }] }}>
                    <View style={{ width: 4.5, height: 4.5, borderRadius: 2.25, backgroundColor: '#0f172a' }} />
                  </Animated.View>
                </View>
                <View
                  key="eye-open-r"
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 4.5,
                    backgroundColor: '#ffffff',
                    borderWidth: 1.2,
                    borderColor: '#78350f',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Animated.View style={{ transform: [{ translateX: mood === 'THINKING' ? pupilShiftX : 0 }] }}>
                    <View style={{ width: 4.5, height: 4.5, borderRadius: 2.25, backgroundColor: '#0f172a' }} />
                  </Animated.View>
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}
