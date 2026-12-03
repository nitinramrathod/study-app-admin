import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';
import type { Point, TracingItem } from './tracingData';
import {
  pointsToGuideSvgPath,
  pointsToSvgPath,
  sampleGuideCheckpoints,
  type DrawnStroke,
} from './tracingEngine';

const VIEWBOX_SIZE = 280;

const RAINBOW_PALETTE = [
  '#f43f5e',
  '#fb923c',
  '#facc15',
  '#34d399',
  '#38bdf8',
  '#818cf8',
  '#f472b6',
];

interface TracingCanvasProps {
  item: TracingItem | null; // null in Free Draw mode
  strokes: DrawnStroke[];
  activeStroke: DrawnStroke | null;
  brushColor: string;
  brushSize: number;
  isRainbow: boolean;
  isGlitter: boolean;
  isEraser: boolean;
  onStrokeStart: (pt: Point) => void;
  onStrokeMove: (pt: Point) => void;
  onStrokeEnd: () => void;
}

function renderSparkles(points: Point[], size: number, keyPrefix: string, rainbow: boolean) {
  return points
    .filter((_, i) => i % 2 === 0)
    .map((pt, i) => {
      const angle = (i * 137.5 * Math.PI) / 180;
      const offset = size * 0.65 + (i % 3) * 2.5;
      const cx = pt.x + Math.cos(angle) * offset;
      const cy = pt.y + Math.sin(angle) * offset;
      const fill = rainbow
        ? RAINBOW_PALETTE[(i + 2) % RAINBOW_PALETTE.length]
        : i % 2 === 0
        ? '#fef08a'
        : '#ffffff';
      return (
        <Circle
          key={`${keyPrefix}_sp_${i}`}
          cx={cx}
          cy={cy}
          r={i % 3 === 0 ? 3.6 : i % 2 === 0 ? 2.6 : 1.8}
          fill={fill}
          opacity={0.92}
        />
      );
    });
}

function renderStrokeSegments(stroke: DrawnStroke, keyPrefix: string) {
  if (stroke.isEraser) {
    return (
      <Path
        key={keyPrefix}
        d={pointsToSvgPath(stroke.points)}
        stroke="#0f172a"
        strokeWidth={stroke.size * 1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );
  }

  if (stroke.isRainbow && stroke.points.length > 2) {
    const pts = stroke.points;
    const segments: { d: string; color: string }[] = [];
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const m0x = i === 1 ? p0.x : (p0.x + p1.x) / 2;
      const m0y = i === 1 ? p0.y : (p0.y + p1.y) / 2;
      const m1x = i === pts.length - 2 ? p2.x : (p1.x + p2.x) / 2;
      const m1y = i === pts.length - 2 ? p2.y : (p1.y + p2.y) / 2;
      const d = `M ${m0x.toFixed(1)} ${m0y.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${m1x.toFixed(1)} ${m1y.toFixed(1)}`;
      segments.push({
        d,
        color: RAINBOW_PALETTE[Math.floor(i / 2) % RAINBOW_PALETTE.length],
      });
    }
    return (
      <G key={keyPrefix}>
        {segments.map((seg, idx) => (
          <Path
            key={`${keyPrefix}_rb_${idx}`}
            d={seg.d}
            stroke={seg.color}
            strokeWidth={stroke.size}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
        {renderSparkles(pts, stroke.size, keyPrefix, true)}
      </G>
    );
  }

  return (
    <G key={keyPrefix}>
      <Path
        d={pointsToSvgPath(stroke.points)}
        stroke={stroke.color}
        strokeWidth={stroke.size}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {(stroke.isGlitter || stroke.isRainbow) &&
        renderSparkles(stroke.points, stroke.size, keyPrefix, false)}
    </G>
  );
}

export function TracingCanvas({
  item,
  strokes,
  activeStroke,
  onStrokeStart,
  onStrokeMove,
  onStrokeEnd,
}: TracingCanvasProps) {
  const [boxSize, setBoxSize] = useState(280);
  const boxSizeRef = useRef(280);
  boxSizeRef.current = boxSize;

  const callbacksRef = useRef({ onStrokeStart, onStrokeMove, onStrokeEnd });
  callbacksRef.current = { onStrokeStart, onStrokeMove, onStrokeEnd };

  // Glowing pulse for starting point & animated tracing pointer
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const pointerIndexRef = useRef(0);
  const [pointerPos, setPointerPos] = useState<Point | null>(null);

  const guideCheckpoints = useMemo(
    () => (item ? sampleGuideCheckpoints(item.strokes, 14) : []),
    [item]
  );

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    if (guideCheckpoints.length === 0) {
      setPointerPos(null);
      return;
    }
    pointerIndexRef.current = 0;
    setPointerPos(guideCheckpoints[0]);
    const interval = setInterval(() => {
      pointerIndexRef.current = (pointerIndexRef.current + 1) % guideCheckpoints.length;
      setPointerPos(guideCheckpoints[pointerIndexRef.current]);
    }, 95);
    return () => clearInterval(interval);
  }, [guideCheckpoints]);

  const toViewBoxPoint = (locX: number, locY: number): Point => {
    const scale = VIEWBOX_SIZE / Math.max(1, boxSizeRef.current);
    return {
      x: Math.max(0, Math.min(VIEWBOX_SIZE, locX * scale)),
      y: Math.max(0, Math.min(VIEWBOX_SIZE, locY * scale)),
    };
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        const pt = toViewBoxPoint(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        callbacksRef.current.onStrokeStart(pt);
      },
      onPanResponderMove: (evt) => {
        const pt = toViewBoxPoint(evt.nativeEvent.locationX, evt.nativeEvent.locationY);
        callbacksRef.current.onStrokeMove(pt);
      },
      onPanResponderRelease: () => {
        callbacksRef.current.onStrokeEnd();
      },
      onPanResponderTerminate: () => {
        callbacksRef.current.onStrokeEnd();
      },
    })
  ).current;

  const startPt = item?.strokes[0]?.points[0] ?? null;

  // Direction arrows for each stroke
  const arrows = useMemo(() => {
    if (!item) return [];
    return item.strokes
      .filter((s) => s.points.length >= 2)
      .map((s, idx) => {
        const p0 = s.points[0];
        const p1 = s.points[1];
        const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
        const midX = p0.x + (p1.x - p0.x) * 0.35;
        const midY = p0.y + (p1.y - p0.y) * 0.35;
        return { key: `arr_${idx}`, x: midX, y: midY, angle };
      });
  }, [item]);

  const glowScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });

  return (
    <View
      onLayout={(e) => {
        const side = Math.min(e.nativeEvent.layout.width, 340);
        if (side > 0) setBoxSize(side);
      }}
      style={{ width: '100%', maxWidth: 340, aspectRatio: 1, alignSelf: 'center' }}
      className="bg-slate-900 border-4 border-indigo-400/80 rounded-3xl overflow-hidden shadow-lg"
      {...panResponder.panHandlers}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}>
        {/* Soft background watermark for Alphabet / Numbers */}
        {item && item.category !== 'SHAPES' && (
          <SvgText
            x={140}
            y={205}
            fontSize={185}
            fontWeight="900"
            fill="#1e293b"
            textAnchor="middle"
            opacity={0.7}
          >
            {item.label}
          </SvgText>
        )}

        {/* Dotted tracing guide paths */}
        {item &&
          item.strokes.map((st, idx) => (
            <Path
              key={`guide_${idx}`}
              d={pointsToGuideSvgPath(st.points)}
              stroke="#64748b"
              strokeWidth={10}
              strokeDasharray="10 10"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}

        {/* Direction arrows */}
        {arrows.map((a) => (
          <G key={a.key} transform={`translate(${a.x}, ${a.y}) rotate(${a.angle})`}>
            <Polygon points="-7,-6 9,0 -7,6" fill="#38bdf8" opacity={0.9} />
          </G>
        ))}

        {/* Animated tracing pointer guide */}
        {pointerPos && (
          <G>
            <Circle cx={pointerPos.x} cy={pointerPos.y} r={10} fill="#fbbf24" opacity={0.35} />
            <Circle cx={pointerPos.x} cy={pointerPos.y} r={5} fill="#fef08a" />
          </G>
        )}

        {/* Glowing starting dot */}
        {startPt && (
          <G>
            <Circle cx={startPt.x} cy={startPt.y} r={14} fill="#34d399" opacity={0.28} />
            <Circle cx={startPt.x} cy={startPt.y} r={7} fill="#10b981" stroke="#ffffff" strokeWidth={2} />
          </G>
        )}

        {/* Child's drawn strokes */}
        {strokes.map((st, idx) => renderStrokeSegments(st, `st_${idx}`))}
        {activeStroke && renderStrokeSegments(activeStroke, 'active_st')}
      </Svg>

      {/* Animated pulsing ring over start point */}
      {startPt && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: (startPt.x / VIEWBOX_SIZE) * boxSize - 14,
            top: (startPt.y / VIEWBOX_SIZE) * boxSize - 14,
            width: 28,
            height: 28,
            borderRadius: 14,
            borderWidth: 2,
            borderColor: '#34d399',
            transform: [{ scale: glowScale }],
          }}
        />
      )}
    </View>
  );
}
