import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FolderOpen,
  Music,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { CountingFeedbackPopup } from '../../components/CountingFeedbackPopup';
import { useAppStore } from '../../store/useAppStore';
import {
  playTraceCelebration,
  playTraceDrawTick,
  playTraceGentleRetry,
  playTraceTap,
  speakTracingVoice,
  startBackgroundMusic,
  stopBackgroundMusic,
  stopTracingVoice,
} from './tracingAudio';
import { TracingCanvas } from './TracingCanvas';
import {
  ALL_TRACING_ITEMS,
  ALPHABET_ITEMS,
  NUMBER_ITEMS,
  SHAPE_ITEMS,
  STICKER_REWARDS,
  type Point,
  type TracingItem,
} from './tracingData';
import { evaluateTracing, type DrawnStroke } from './tracingEngine';
import {
  computeProgressTotals,
  loadMagicTracingProgress,
  saveMagicTracingProgress,
  type MagicTracingMode,
  type MagicTracingProgress,
} from './tracingStorage';

const BRUSH_COLORS = [
  '#f43f5e',
  '#fb923c',
  '#facc15',
  '#34d399',
  '#38bdf8',
  '#a78bfa',
  '#f472b6',
  '#ffffff',
];

const BRUSH_SIZES = [
  { label: 'S', value: 8 },
  { label: 'M', value: 14 },
  { label: 'L', value: 22 },
];

const MODE_TABS: { key: MagicTracingMode; label: string; activeClass: string }[] = [
  { key: 'ALPHABET', label: '🔤 A–Z', activeClass: 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-900' },
  { key: 'NUMBERS', label: '🔢 0–9', activeClass: 'bg-sky-500 border-sky-300 border-b-sky-800' },
  { key: 'SHAPES', label: '⭐ Shapes', activeClass: 'bg-emerald-500 border-emerald-300 border-b-emerald-800' },
  { key: 'FREE_DRAW', label: '🎨 Draw', activeClass: 'bg-amber-400 border-amber-200 border-b-amber-600' },
];

export function MagicTracingGame() {
  const { globalLanguage, soundEffectsEnabled, speechEnabled } = useAppStore();

  const [progress, setProgress] = useState<MagicTracingProgress>({
    completedStars: {},
    totalStars: 0,
    unlockedStickers: [],
    lastMode: 'ALPHABET',
    lastItemId: 'alpha_A',
    savedDrawings: [],
    musicMuted: false,
  });
  const [loaded, setLoaded] = useState(false);

  const [mode, setMode] = useState<MagicTracingMode>('ALPHABET');
  const [selectedId, setSelectedId] = useState<string>('alpha_A');

  // Drawing strokes + Undo/Redo stacks
  const [strokes, setStrokes] = useState<DrawnStroke[]>([]);
  const [redoStack, setRedoStack] = useState<DrawnStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<DrawnStroke | null>(null);

  // Brush settings
  const [brushColor, setBrushColor] = useState<string>('#38bdf8');
  const [brushSize, setBrushSize] = useState<number>(14);
  const [isRainbow, setIsRainbow] = useState<boolean>(true);
  const [isGlitter, setIsGlitter] = useState<boolean>(false);
  const [isEraser, setIsEraser] = useState<boolean>(false);

  // Mascot, rewards & popup state
  const [mascotMsg, setMascotMsg] = useState<string>('Follow the glowing green dot!');
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [tracePopup, setTracePopup] = useState<{
    variant: 'HAPPY' | 'SAD';
    title: string;
    subtitle: string;
    badgeText?: string;
    stars?: 0 | 1 | 2 | 3;
  } | null>(null);

  const mascotBounce = useRef(new Animated.Value(0)).current;
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryPopupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    if (retryPopupTimerRef.current) {
      clearTimeout(retryPopupTimerRef.current);
      retryPopupTimerRef.current = null;
    }
  }, []);

  // Load persisted progress ("Continue from last completed level")
  useEffect(() => {
    loadMagicTracingProgress().then((saved) => {
      setProgress(saved);
      setMode(saved.lastMode || 'ALPHABET');
      setSelectedId(saved.lastItemId || 'alpha_A');
      setLoaded(true);
    });
  }, []);

  // Background music lifecycle
  useEffect(() => {
    if (!loaded) return;
    startBackgroundMusic(progress.musicMuted, soundEffectsEnabled);
    return () => stopBackgroundMusic();
  }, [loaded, progress.musicMuted, soundEffectsEnabled]);

  // Mascot bounce loop
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotBounce, { toValue: -6, duration: 650, useNativeDriver: true }),
        Animated.timing(mascotBounce, { toValue: 0, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      clearTimers();
      stopTracingVoice();
    };
  }, [clearTimers, mascotBounce]);

  const categoryItems: TracingItem[] = useMemo(() => {
    if (mode === 'ALPHABET') return ALPHABET_ITEMS;
    if (mode === 'NUMBERS') return NUMBER_ITEMS;
    if (mode === 'SHAPES') return SHAPE_ITEMS;
    return [];
  }, [mode]);

  const activeItem: TracingItem | null = useMemo(() => {
    if (mode === 'FREE_DRAW') return null;
    return (
      categoryItems.find((i) => i.id === selectedId) ??
      categoryItems[0] ??
      ALL_TRACING_ITEMS[0]
    );
  }, [categoryItems, mode, selectedId]);

  const liveEval = useMemo(() => {
    if (!activeItem || strokes.length === 0) {
      return { completed: false, coveragePct: 0, accuracyPct: 0, starsEarned: 0 as const };
    }
    return evaluateTracing(activeItem.strokes, strokes);
  }, [activeItem, strokes]);

  // Speak pronunciation when switching item
  useEffect(() => {
    if (!loaded || !activeItem) return;
    setMascotMsg(`Trace ${activeItem.label}! ${activeItem.pronunciation}`);
    if (speechEnabled) {
      speakTracingVoice(activeItem.pronunciation, globalLanguage, speechEnabled);
    }
  }, [activeItem, globalLanguage, loaded, speechEnabled]);

  const persist = useCallback((next: MagicTracingProgress) => {
    setProgress(next);
    void saveMagicTracingProgress(next);
  }, []);

  const switchMode = (nextMode: MagicTracingMode) => {
    clearTimers();
    setTracePopup(null);
    playTraceTap(soundEffectsEnabled);
    setMode(nextMode);
    setStrokes([]);
    setRedoStack([]);

    let nextId = selectedId;
    if (nextMode === 'ALPHABET') nextId = ALPHABET_ITEMS[0].id;
    else if (nextMode === 'NUMBERS') nextId = NUMBER_ITEMS[0].id;
    else if (nextMode === 'SHAPES') nextId = SHAPE_ITEMS[0].id;

    setSelectedId(nextId);
    if (nextMode === 'FREE_DRAW') {
      setIsRainbow(false);
      setMascotMsg('Free Draw! Pick colors, rainbow, or glitter!');
    } else {
      setIsRainbow(true);
      setIsEraser(false);
    }
    persist({ ...progress, lastMode: nextMode, lastItemId: nextId });
  };

  const selectItem = (item: TracingItem) => {
    clearTimers();
    setTracePopup(null);
    playTraceTap(soundEffectsEnabled);
    setSelectedId(item.id);
    setStrokes([]);
    setRedoStack([]);
    persist({ ...progress, lastMode: mode, lastItemId: item.id });
  };

  const triggerSuccessCelebration = (
    item: TracingItem,
    starsEarned: 1 | 2 | 3,
    coveragePct: number
  ) => {
    playTraceCelebration(soundEffectsEnabled);
    const praise = `Awesome! You traced ${item.label} and earned ${starsEarned} stars!`;
    setMascotMsg(praise);
    speakTracingVoice(praise, globalLanguage, speechEnabled);

    const prevBest = progress.completedStars[item.id] ?? 0;
    const bestStars = Math.max(prevBest, starsEarned) as 1 | 2 | 3;
    const nextCompleted = {
      ...progress.completedStars,
      [item.id]: bestStars,
    };
    const { totalStars, unlockedStickers } = computeProgressTotals(nextCompleted);
    persist({
      ...progress,
      completedStars: nextCompleted,
      totalStars,
      unlockedStickers,
      lastMode: mode,
      lastItemId: item.id,
    });

    setTracePopup({
      variant: 'HAPPY',
      title: 'Great Tracing!',
      subtitle: `You traced ${item.label} (${coveragePct}% match)!`,
      stars: starsEarned,
      badgeText: `${starsEarned} / 3 Stars Earned!`,
    });

    if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current);
    autoAdvanceRef.current = setTimeout(() => {
      autoAdvanceRef.current = null;
      setTracePopup(null);
      const idx = categoryItems.findIndex((i) => i.id === item.id);
      const nextItem = categoryItems[(idx + 1) % categoryItems.length];
      if (nextItem) {
        setSelectedId(nextItem.id);
        setStrokes([]);
        setRedoStack([]);
      }
    }, 1900);
  };

  const showRetryPopup = (subtitle: string, badgeText: string) => {
    playTraceGentleRetry(soundEffectsEnabled);
    setMascotMsg(subtitle);
    speakTracingVoice(subtitle, globalLanguage, speechEnabled);
    setTracePopup({
      variant: 'SAD',
      title: 'Almost There!',
      subtitle,
      stars: 0,
      badgeText,
    });
    if (retryPopupTimerRef.current) clearTimeout(retryPopupTimerRef.current);
    retryPopupTimerRef.current = setTimeout(() => {
      retryPopupTimerRef.current = null;
      setTracePopup(null);
    }, 1750);
  };

  const handleStrokeStart = (pt: Point) => {
    playTraceDrawTick(soundEffectsEnabled);
    setRedoStack([]);
    setActiveStroke({
      points: [pt],
      color: brushColor,
      size: brushSize,
      isRainbow: mode !== 'FREE_DRAW' ? true : isRainbow,
      isGlitter,
      isEraser,
    });
  };

  const handleStrokeMove = (pt: Point) => {
    setActiveStroke((prev) => {
      if (!prev || prev.points.length === 0) return prev;
      const last = prev.points[prev.points.length - 1];
      const dx = pt.x - last.x;
      const dy = pt.y - last.y;
      if (dx * dx + dy * dy < 9) return prev;
      return { ...prev, points: [...prev.points, pt] };
    });
  };

  const handleStrokeEnd = () => {
    if (!activeStroke) return;
    const nextStrokes = [...strokes, activeStroke];
    setStrokes(nextStrokes);
    setActiveStroke(null);

    if (activeItem) {
      const result = evaluateTracing(activeItem.strokes, nextStrokes);
      if (result.completed && result.starsEarned !== 0 && !autoAdvanceRef.current) {
        triggerSuccessCelebration(activeItem, result.starsEarned, result.coveragePct);
      } else {
        const totalPoints = nextStrokes.reduce((acc, s) => acc + s.points.length, 0);
        if (totalPoints >= 14 && result.accuracyPct < 25) {
          showRetryPopup(
            'Oops! Stay close to the dotted line!',
            `Path Match: ${result.coveragePct}%`
          );
        }
      }
    }
  };

  const handleCheckManual = () => {
    if (!activeItem) return;
    playTraceTap(soundEffectsEnabled);
    const result = evaluateTracing(activeItem.strokes, strokes);
    if (result.completed && result.starsEarned !== 0) {
      if (!autoAdvanceRef.current) {
        triggerSuccessCelebration(activeItem, result.starsEarned, result.coveragePct);
      }
    } else {
      showRetryPopup(
        strokes.length === 0
          ? `Trace ${activeItem.label} along the dotted line first!`
          : 'Almost there! Follow the dotted line to finish!',
        `Progress: ${result.coveragePct}%`
      );
    }
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    playTraceTap(soundEffectsEnabled);
    const last = strokes[strokes.length - 1];
    setStrokes(strokes.slice(0, -1));
    setRedoStack((r) => [...r, last]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    playTraceTap(soundEffectsEnabled);
    const next = redoStack[redoStack.length - 1];
    setRedoStack(redoStack.slice(0, -1));
    setStrokes((s) => [...s, next]);
  };

  const handleClear = () => {
    clearTimers();
    setTracePopup(null);
    playTraceTap(soundEffectsEnabled);
    setStrokes([]);
    setRedoStack([]);
  };

  const handleStepItem = (delta: -1 | 1) => {
    if (!activeItem || categoryItems.length === 0) return;
    const idx = categoryItems.findIndex((i) => i.id === activeItem.id);
    const nextIdx = (idx + delta + categoryItems.length) % categoryItems.length;
    selectItem(categoryItems[nextIdx]);
  };

  const handleSaveDrawing = () => {
    if (strokes.length === 0) return;
    playTraceCelebration(soundEffectsEnabled);
    const entry = {
      id: `draw_${Date.now()}`,
      title: `Magic Art #${progress.savedDrawings.length + 1}`,
      strokes,
      createdAt: new Date().toLocaleDateString(),
    };
    const nextDrawings = [entry, ...progress.savedDrawings].slice(0, 12);
    persist({ ...progress, savedDrawings: nextDrawings });
    setMascotMsg('Drawing saved to your Magic Gallery! 🎨');
    setTracePopup({
      variant: 'HAPPY',
      title: 'Masterpiece Saved!',
      subtitle: 'Your colorful art is now in the Magic Gallery!',
      stars: 3,
      badgeText: `🎨 ${nextDrawings.length} Saved`,
    });
    if (retryPopupTimerRef.current) clearTimeout(retryPopupTimerRef.current);
    retryPopupTimerRef.current = setTimeout(() => {
      retryPopupTimerRef.current = null;
      setTracePopup(null);
    }, 1600);
  };

  const activeBestStars = activeItem ? progress.completedStars[activeItem.id] ?? 0 : 0;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} className="flex-1 bg-slate-950">
      <ScrollView
        className="flex-1 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: 32 }}
        scrollEnabled={activeStroke === null}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Arcade Header: Star Rewards Pill + Audio & Music Controls */}
        <View className="flex-row items-center justify-between mb-3 gap-2">
          <Pressable
            onPress={() => {
              playTraceTap(soundEffectsEnabled);
              setRewardsOpen(true);
            }}
            className="flex-row items-center bg-amber-400/20 border-2 border-amber-400 border-b-4 border-b-amber-600 px-3.5 py-2 rounded-2xl active:scale-95"
          >
            <Star size={16} color="#fbbf24" fill="#fbbf24" />
            <Text className="text-amber-200 font-black text-xs ml-1.5">
              {progress.totalStars} ⭐ • {progress.unlockedStickers.length} Stickers
            </Text>
          </Pressable>

          <View className="flex-row items-center gap-2">
            {activeItem ? (
              <Pressable
                key="trace-voice-btn"
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  speakTracingVoice(activeItem.pronunciation, globalLanguage, true);
                }}
                className="bg-sky-500 border-b-4 border-sky-700 px-3 py-2 rounded-2xl flex-row items-center active:scale-95"
              >
                <Volume2 size={16} color="#ffffff" />
                <Text className="text-white font-black text-xs ml-1">Hear</Text>
              </Pressable>
            ) : null}
            <Pressable
              key="trace-music-btn"
              onPress={() => {
                playTraceTap(soundEffectsEnabled);
                persist({ ...progress, musicMuted: !progress.musicMuted });
              }}
              className={`border-2 border-b-4 p-2 rounded-2xl active:scale-95 ${
                progress.musicMuted
                  ? 'bg-slate-800 border-slate-700 border-b-slate-950'
                  : 'bg-emerald-500/20 border-emerald-400 border-b-emerald-700'
              }`}
            >
              {progress.musicMuted ? (
                <VolumeX size={16} color="#94a3b8" />
              ) : (
                <Music size={16} color="#34d399" />
              )}
            </Pressable>
          </View>
        </View>

        {/* 4 Colorful 3D Mode Tabs */}
        <View className="flex-row gap-1.5 mb-3">
          {MODE_TABS.map((m) => {
            const active = mode === m.key;
            const isLight = active && m.key === 'FREE_DRAW';
            return (
              <Pressable
                key={m.key}
                onPress={() => switchMode(m.key)}
                className={`flex-1 py-2.5 px-1 rounded-2xl border-2 border-b-4 items-center ${
                  active ? m.activeClass : 'bg-slate-900 border-slate-800 border-b-slate-950'
                }`}
              >
                <Text
                  className={`font-black text-xs ${
                    isLight ? 'text-slate-950' : active ? 'text-white' : 'text-slate-300'
                  }`}
                  numberOfLines={1}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Playful Mascot + Active Tracing Target Spotlight */}
        {activeItem ? (
          <View
            key="trace-target-card"
            className="bg-indigo-600 border-2 border-indigo-300 border-b-4 border-b-indigo-900 rounded-3xl p-3.5 mb-3"
          >
            <View className="flex-row items-center justify-between gap-2 mb-2">
              <View className="flex-row items-center flex-1">
                <View className="bg-amber-400 border-2 border-amber-200 rounded-2xl w-14 h-14 items-center justify-center mr-3">
                  <Text className="text-slate-950 text-3xl font-black">{activeItem.label}</Text>
                </View>

                <View className="flex-1">
                  <Text className="text-white font-black text-base" numberOfLines={1}>
                    {activeItem.objectEmoji} {activeItem.objectName}
                    {activeItem.subLabel ? ` (${activeItem.subLabel})` : ''}
                  </Text>
                  <View className="flex-row items-center mt-0.5">
                    <Animated.Text
                      style={{ transform: [{ translateY: mascotBounce }] }}
                      className="text-base mr-1.5"
                    >
                      🦄
                    </Animated.Text>
                    <Text className="text-indigo-100 text-[11px] font-bold flex-1" numberOfLines={1}>
                      {mascotMsg}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Best Earned Stars */}
              <View className="bg-slate-950/40 border border-white/20 px-2.5 py-1.5 rounded-2xl flex-row items-center gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={15}
                    color={activeBestStars >= s ? '#fbbf24' : '#64748b'}
                    fill={activeBestStars >= s ? '#fbbf24' : 'transparent'}
                  />
                ))}
              </View>
            </View>

            {/* Live Tracing Progress Bar */}
            <View className="flex-row items-center gap-2">
              <View className="flex-1 h-2 bg-slate-950/45 rounded-full overflow-hidden">
                <View
                  style={{ width: `${Math.min(100, liveEval.coveragePct)}%` }}
                  className={`h-full rounded-full ${
                    liveEval.completed ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
              </View>
              <Text className="text-amber-200 text-[10px] font-black">
                {liveEval.coveragePct}%
              </Text>
            </View>
          </View>
        ) : (
          <View
            key="trace-freedraw-banner"
            className="bg-amber-500/15 border-2 border-amber-400/60 rounded-3xl px-4 py-3 mb-3 flex-row items-center"
          >
            <Animated.Text
              style={{ transform: [{ translateY: mascotBounce }] }}
              className="text-3xl mr-3"
            >
              🦄
            </Animated.Text>
            <View className="flex-1">
              <Text className="text-amber-200 font-black text-sm">🎨 Magic Free Draw</Text>
              <Text className="text-slate-200 font-bold text-xs">{mascotMsg}</Text>
            </View>
          </View>
        )}

        {/* Item Selector Strip with Prev/Next */}
        {mode !== 'FREE_DRAW' ? (
          <View key="trace-selector-row" className="flex-row items-center gap-1.5 mb-3">
            <Pressable
              onPress={() => handleStepItem(-1)}
              className="bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 p-2 rounded-2xl active:scale-95"
            >
              <ChevronLeft size={18} color="#ffffff" />
            </Pressable>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
              {categoryItems.map((it) => {
                const selected = activeItem?.id === it.id;
                const stars = progress.completedStars[it.id] ?? 0;
                return (
                  <Pressable
                    key={it.id}
                    onPress={() => selectItem(it)}
                    className={`mr-2 px-3.5 py-2 rounded-2xl border-2 border-b-4 items-center ${
                      selected
                        ? 'bg-sky-500 border-amber-300 border-b-sky-800'
                        : stars > 0
                          ? 'bg-emerald-950/70 border-emerald-500/50 border-b-emerald-900'
                          : 'bg-slate-900 border-slate-800 border-b-slate-950'
                    }`}
                  >
                    <Text className="text-white font-black text-sm">{it.label}</Text>
                    {stars > 0 ? (
                      <Text key={`stars_${it.id}`} className="text-[9px] text-amber-300 font-bold">
                        {'★'.repeat(stars)}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => handleStepItem(1)}
              className="bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 p-2 rounded-2xl active:scale-95"
            >
              <ChevronRight size={18} color="#ffffff" />
            </Pressable>
          </View>
        ) : null}

        {/* Interactive SVG Canvas */}
        <View className="mb-3">
          <TracingCanvas
            item={activeItem}
            strokes={strokes}
            activeStroke={activeStroke}
            brushColor={brushColor}
            brushSize={brushSize}
            isRainbow={isRainbow}
            isGlitter={isGlitter}
            isEraser={isEraser}
            onStrokeStart={handleStrokeStart}
            onStrokeMove={handleStrokeMove}
            onStrokeEnd={handleStrokeEnd}
          />
        </View>

        {/* Free Draw Brush Controls */}
        {mode === 'FREE_DRAW' ? (
          <View
            key="freedraw-controls"
            className="bg-slate-900 border-2 border-slate-800 rounded-3xl p-3.5 mb-3 gap-3"
          >
            <View className="flex-row flex-wrap items-center justify-between gap-1.5">
              {BRUSH_COLORS.map((c) => {
                const picked = !isRainbow && !isEraser && brushColor === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => {
                      playTraceTap(soundEffectsEnabled);
                      setBrushColor(c);
                      setIsRainbow(false);
                      setIsEraser(false);
                    }}
                    style={{ backgroundColor: c }}
                    className={`w-8 h-8 rounded-full border-2 ${
                      picked ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                  />
                );
              })}
            </View>

            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsRainbow((v) => !v);
                  setIsEraser(false);
                }}
                className={`px-3 py-2 rounded-2xl border-2 border-b-4 ${
                  isRainbow
                    ? 'bg-fuchsia-600 border-fuchsia-300 border-b-fuchsia-900'
                    : 'bg-slate-800 border-slate-700 border-b-slate-950'
                }`}
              >
                <Text className="text-white text-xs font-black">🌈 Rainbow</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsGlitter((v) => !v);
                  setIsEraser(false);
                }}
                className={`px-3 py-2 rounded-2xl border-2 border-b-4 flex-row items-center ${
                  isGlitter
                    ? 'bg-amber-500 border-amber-300 border-b-amber-800'
                    : 'bg-slate-800 border-slate-700 border-b-slate-950'
                }`}
              >
                <Sparkles size={13} color="#fff" />
                <Text className="text-white text-xs font-black ml-1">Glitter</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsEraser((v) => !v);
                }}
                className={`px-3 py-2 rounded-2xl border-2 border-b-4 flex-row items-center ${
                  isEraser
                    ? 'bg-rose-600 border-rose-300 border-b-rose-900'
                    : 'bg-slate-800 border-slate-700 border-b-slate-950'
                }`}
              >
                <Eraser size={13} color="#fff" />
                <Text className="text-white text-xs font-black ml-1">Eraser</Text>
              </Pressable>

              <View className="flex-row gap-1">
                {BRUSH_SIZES.map((sz) => (
                  <Pressable
                    key={sz.label}
                    onPress={() => {
                      playTraceTap(soundEffectsEnabled);
                      setBrushSize(sz.value);
                    }}
                    className={`px-2.5 py-2 rounded-2xl border-2 border-b-4 ${
                      brushSize === sz.value
                        ? 'bg-sky-500 border-sky-300 border-b-sky-800'
                        : 'bg-slate-800 border-slate-700 border-b-slate-950'
                    }`}
                  >
                    <Text className="text-white text-xs font-black">{sz.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        ) : null}

        {/* 3D Kid-Friendly Action Toolbar */}
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Pressable
            onPress={handleUndo}
            disabled={strokes.length === 0}
            className="bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 px-3 py-2.5 rounded-2xl flex-row items-center disabled:opacity-40"
          >
            <Undo2 size={16} color="#e2e8f0" />
            <Text className="text-slate-200 text-xs font-black ml-1">Undo</Text>
          </Pressable>

          <Pressable
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            className="bg-slate-800 border-2 border-slate-700 border-b-4 border-b-slate-950 px-3 py-2.5 rounded-2xl flex-row items-center disabled:opacity-40"
          >
            <Redo2 size={16} color="#e2e8f0" />
            <Text className="text-slate-200 text-xs font-black ml-1">Redo</Text>
          </Pressable>

          <Pressable
            onPress={handleClear}
            className="bg-rose-950 border-2 border-rose-500/40 border-b-4 border-b-rose-900 px-3 py-2.5 rounded-2xl flex-row items-center"
          >
            <RotateCcw size={16} color="#fda4af" />
            <Text className="text-rose-200 text-xs font-black ml-1">Clear</Text>
          </Pressable>

          {mode === 'FREE_DRAW' ? (
            <View key="freedraw-actions" className="flex-row items-center gap-2">
              <Pressable
                onPress={handleSaveDrawing}
                className="bg-emerald-500 border-b-4 border-emerald-700 px-3.5 py-2.5 rounded-2xl flex-row items-center"
              >
                <Save size={16} color="#fff" />
                <Text className="text-white text-xs font-black ml-1">Save</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setGalleryOpen(true);
                }}
                className="bg-sky-500 border-b-4 border-sky-700 px-3.5 py-2.5 rounded-2xl flex-row items-center"
              >
                <FolderOpen size={16} color="#fff" />
                <Text className="text-white text-xs font-black ml-1">
                  Gallery ({progress.savedDrawings.length})
                </Text>
              </Pressable>
            </View>
          ) : (
            <View key="trace-actions" className="flex-row items-center gap-2">
              <Pressable
                onPress={handleCheckManual}
                className="bg-emerald-500 border-b-4 border-emerald-700 px-3.5 py-2.5 rounded-2xl flex-row items-center"
              >
                <CheckCircle2 size={16} color="#fff" />
                <Text className="text-white text-xs font-black ml-1">Check</Text>
              </Pressable>
              <Pressable
                onPress={() => handleStepItem(1)}
                className="bg-sky-500 border-b-4 border-sky-700 px-4 py-2.5 rounded-2xl"
              >
                <Text className="text-white text-xs font-black">Next →</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Right / Wrong Popup with Star Rating */}
      <CountingFeedbackPopup
        visible={tracePopup !== null}
        variant={tracePopup?.variant ?? 'HAPPY'}
        title={tracePopup?.title ?? ''}
        subtitle={tracePopup?.subtitle ?? ''}
        stars={tracePopup?.stars}
        badgeText={tracePopup?.badgeText}
        onDismiss={() => setTracePopup(null)}
      />

      {/* Rewards & Stickers Modal */}
      <Modal
        visible={rewardsOpen}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setRewardsOpen(false)}
      >
        <View className="flex-1 justify-center items-center px-4 bg-black/80">
          <Pressable className="absolute inset-0" onPress={() => setRewardsOpen(false)} />
          <View className="w-full max-w-md bg-slate-900 border-4 border-amber-400 rounded-3xl overflow-hidden max-h-[80%]">
            <View className="bg-indigo-600 px-5 py-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Award size={22} color="#fbbf24" />
                <Text className="text-white text-lg font-black">Stickers &amp; Badges</Text>
              </View>
              <Pressable
                onPress={() => setRewardsOpen(false)}
                className="bg-rose-500 border-b-2 border-rose-700 p-2 rounded-2xl"
              >
                <X size={16} color="#ffffff" strokeWidth={3} />
              </Pressable>
            </View>

            <View className="p-5">
              <Text className="text-amber-300 font-black text-xs mb-3">
                Total Earned: {progress.totalStars} ⭐ • Completed:{' '}
                {Object.keys(progress.completedStars).length} / {ALL_TRACING_ITEMS.length}
              </Text>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="flex-row flex-wrap justify-between">
                  {STICKER_REWARDS.map((st) => {
                    const unlocked = progress.unlockedStickers.includes(st.id);
                    return (
                      <View
                        key={st.id}
                        style={{ width: '48.5%' }}
                        className={`mb-3 p-3.5 rounded-2xl border-2 items-center ${
                          unlocked
                            ? 'bg-indigo-950/70 border-amber-400/70'
                            : 'bg-slate-950 border-slate-800 opacity-50'
                        }`}
                      >
                        <Text className="text-4xl mb-1">{unlocked ? st.emoji : '🔒'}</Text>
                        <Text className="text-white font-black text-xs">{st.name}</Text>
                        <Text className="text-amber-300 text-[10px] font-bold mt-0.5">
                          {unlocked ? 'Unlocked!' : `Need ${st.starsRequired} ⭐`}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>

      {/* Saved Drawings Gallery Modal */}
      <Modal
        visible={galleryOpen}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => setGalleryOpen(false)}
      >
        <View className="flex-1 justify-center items-center px-4 bg-black/80">
          <Pressable className="absolute inset-0" onPress={() => setGalleryOpen(false)} />
          <View className="w-full max-w-md bg-slate-900 border-4 border-sky-400 rounded-3xl overflow-hidden max-h-[80%]">
            <View className="bg-sky-600 px-5 py-4 flex-row items-center justify-between">
              <Text className="text-white text-lg font-black">🎨 Saved Magic Drawings</Text>
              <Pressable
                onPress={() => setGalleryOpen(false)}
                className="bg-rose-500 border-b-2 border-rose-700 p-2 rounded-2xl"
              >
                <X size={16} color="#ffffff" strokeWidth={3} />
              </Pressable>
            </View>

            <ScrollView className="p-5" showsVerticalScrollIndicator={false}>
              {progress.savedDrawings.length === 0 ? (
                <Text className="text-slate-400 text-xs text-center py-6">
                  No saved drawings yet. Draw something and tap Save!
                </Text>
              ) : (
                progress.savedDrawings.map((d) => (
                  <View
                    key={d.id}
                    className="bg-slate-950 border-2 border-slate-800 rounded-2xl p-3.5 mb-2.5 flex-row items-center justify-between"
                  >
                    <Pressable
                      onPress={() => {
                        setStrokes(d.strokes);
                        setRedoStack([]);
                        setGalleryOpen(false);
                      }}
                      className="flex-1"
                    >
                      <Text className="text-white font-bold text-sm">{d.title}</Text>
                      <Text className="text-slate-400 text-[11px]">
                        {d.createdAt} • Tap to load on canvas
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        const next = progress.savedDrawings.filter((x) => x.id !== d.id);
                        persist({ ...progress, savedDrawings: next });
                      }}
                      className="p-2 bg-rose-950 border border-rose-500/40 rounded-xl"
                    >
                      <Trash2 size={14} color="#fda4af" />
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
