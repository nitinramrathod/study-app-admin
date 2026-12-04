import { View } from 'react-native';
import { Star } from 'lucide-react-native';

interface StarRatingRowProps {
  stars: number; // 0 | 1 | 1.5 | 2 | 2.5 | 3
  size?: number;
  gap?: number;
}

export function StarRatingRow({ stars, size = 14, gap = 2 }: StarRatingRowProps) {
  const clamped = Math.max(0, Math.min(3, stars));

  return (
    <View className="flex-row items-center" style={{ gap }}>
      {[1, 2, 3].map((slot) => {
        const diff = clamped - (slot - 1);
        const fillType: 'FULL' | 'HALF' | 'EMPTY' =
          diff >= 0.85 ? 'FULL' : diff >= 0.35 ? 'HALF' : 'EMPTY';

        if (fillType === 'FULL') {
          return (
            <Star
              key={slot}
              size={size}
              color="#fbbf24"
              fill="#fbbf24"
              strokeWidth={2}
            />
          );
        }

        if (fillType === 'HALF') {
          return (
            <View key={slot} style={{ width: size, height: size, position: 'relative' }}>
              <Star
                size={size}
                color="#475569"
                fill="transparent"
                strokeWidth={2}
              />
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: size / 2,
                  height: size,
                  overflow: 'hidden',
                }}
              >
                <Star
                  size={size}
                  color="#fbbf24"
                  fill="#fbbf24"
                  strokeWidth={2}
                />
              </View>
            </View>
          );
        }

        return (
          <Star
            key={slot}
            size={size}
            color="#475569"
            fill="transparent"
            strokeWidth={2}
          />
        );
      })}
    </View>
  );
}
