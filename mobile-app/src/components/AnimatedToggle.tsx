import { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';

interface AnimatedToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  activeColor?: string;
}

export function AnimatedToggle({
  value,
  onValueChange,
  activeColor = '#10b981',
}: AnimatedToggleProps) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      useNativeDriver: false,
      bounciness: 10,
      speed: 18,
    }).start();
  }, [anim, value]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  const trackColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#334155', activeColor],
  });

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <Animated.View
        style={{
          width: 54,
          height: 30,
          borderRadius: 999,
          backgroundColor: trackColor,
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.2)',
        }}
      >
        <Animated.View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: '#ffffff',
            transform: [{ translateX }],
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 3,
            elevation: 3,
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
