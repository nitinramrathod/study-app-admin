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
} from 'lucide-react-native';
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

const CONFETTI_EMOJIS = ['🎉', '⭐', '✨', '🌟', '🎊', '💫', '🦄', '🌈'];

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

  // Mascot & celebration state
  const [mascotMsg, setMascotMsg] = useState<string>('Let’s trace together! Follow the glowing dot!');
  const [celebrationStars, setCelebrationStars] = useState<0 | 1 | 2 | 3>(0);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const mascotBounce = useRef(new Animated.Value(0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAutoAdvance = () => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
  };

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
      clearAutoAdvance();
      stopTracingVoice();
    };
  }, [mascotBounce]);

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
    playTraceTap(soundEffectsEnabled);
    setMode(nextMode);
    setStrokes([]);
    setRedoStack([]);
    setCelebrationStars(0);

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
    clearAutoAdvance();
    playTraceTap(soundEffectsEnabled);
    setSelectedId(item.id);
    setStrokes([]);
    setRedoStack([]);
    setCelebrationStars(0);
    persist({ ...progress, lastMode: mode, lastItemId: item.id });
  };

  const triggerConfetti = () => {
    confettiAnim.setValue(0);
    Animated.timing(confettiAnim, {
      toValue: 1,
      duration: 1400,
      useNativeDriver: true,
    }).start();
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
      if (dx * dx + dy * dy < 9) return prev; // skip <3px micro-jitter for silky Bezier curves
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
      if (result.completed && !autoAdvanceRef.current) {
        playTraceCelebration(soundEffectsEnabled);
        triggerConfetti();
        setCelebrationStars(result.starsEarned);
        const praise = `Awesome! You traced ${activeItem.label} and earned ${result.starsEarned} stars!`;
        setMascotMsg(praise);
        speakTracingVoice(praise, globalLanguage, speechEnabled);

        const prevBest = progress.completedStars[activeItem.id] ?? 0;
        const nextCompleted = {
          ...progress.completedStars,
          [activeItem.id]: Math.max(prevBest, result.starsEarned),
        };
        const { totalStars, unlockedStickers } = computeProgressTotals(nextCompleted);
        persist({
          ...progress,
          completedStars: nextCompleted,
          totalStars,
          unlockedStickers,
          lastMode: mode,
          lastItemId: activeItem.id,
        });

        // Auto-advance to the next letter/number/shape after celebration
        autoAdvanceRef.current = setTimeout(() => {
          autoAdvanceRef.current = null;
          const idx = categoryItems.findIndex((i) => i.id === activeItem.id);
          const nextItem = categoryItems[(idx + 1) % categoryItems.length];
          if (nextItem) {
            setSelectedId(nextItem.id);
            setStrokes([]);
            setRedoStack([]);
            setCelebrationStars(0);
          }
        }, 1650);
      }
    }
  };

  const handleCheckManual = () => {
    if (!activeItem) return;
    playTraceTap(soundEffectsEnabled);
    const result = evaluateTracing(activeItem.strokes, strokes);
    if (result.completed) {
      playTraceCelebration(soundEffectsEnabled);
      triggerConfetti();
      setCelebrationStars(result.starsEarned);
      setMascotMsg(`Yay! ${activeItem.label} complete! ${result.starsEarned} stars!`);
    } else {
      playTraceGentleRetry(soundEffectsEnabled);
      const retryMsg = 'Almost there! Try tracing along the dotted line.';
      setMascotMsg(retryMsg);
      speakTracingVoice(retryMsg, globalLanguage, speechEnabled);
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
    playTraceTap(soundEffectsEnabled);
    setStrokes([]);
    setRedoStack([]);
    setCelebrationStars(0);
  };

  const handleNextItem = () => {
    if (!activeItem || categoryItems.length === 0) return;
    playTraceTap(soundEffectsEnabled);
    const idx = categoryItems.findIndex((i) => i.id === activeItem.id);
    const nextItem = categoryItems[(idx + 1) % categoryItems.length];
    selectItem(nextItem);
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
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-950">
      <ScrollView className="flex-1 px-4 pt-2" contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Top Bar: Stars, Rewards, Music Mute */}
        <View className="flex-row items-center justify-between mb-3">
          <Pressable
            onPress={() => {
              playTraceTap(soundEffectsEnabled);
              setRewardsOpen(true);
            }}
            className="flex-row items-center bg-amber-500/20 border border-amber-400/60 px-3.5 py-1.5 rounded-full"
          >
            <Star size={16} color="#fbbf24" fill="#fbbf24" />
            <Text className="text-amber-300 font-black text-xs ml-1.5">
              {progress.totalStars} Stars • Stickers ({progress.unlockedStickers.length})
            </Text>
          </Pressable>

          <View className="flex-row items-center gap-2">
            {activeItem && (
              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  speakTracingVoice(activeItem.pronunciation, globalLanguage, true);
                }}
                className="bg-sky-600/30 border border-sky-400/50 p-2 rounded-full"
              >
                <Volume2 size={16} color="#38bdf8" />
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                playTraceTap(soundEffectsEnabled);
                persist({ ...progress, musicMuted: !progress.musicMuted });
              }}
              className="bg-slate-800 border border-slate-700 p-2 rounded-full"
            >
              {progress.musicMuted ? (
                <VolumeX size={16} color="#94a3b8" />
              ) : (
                <Music size={16} color="#34d399" />
              )}
            </Pressable>
          </View>
        </View>

        {/* 4 Mode Tabs */}
        <View className="flex-row bg-slate-900 border border-slate-800 rounded-2xl p-1 mb-3 gap-1">
          {(
            [
              { key: 'ALPHABET', label: '🔤 A–Z' },
              { key: 'NUMBERS', label: '🔢 0–9' },
              { key: 'SHAPES', label: '⭐ Shapes' },
              { key: 'FREE_DRAW', label: '🎨 Draw' },
            ] as { key: MagicTracingMode; label: string }[]
          ).map((m) => (
            <Pressable
              key={m.key}
              onPress={() => switchMode(m.key)}
              className={`flex-1 py-2 rounded-xl items-center ${
                mode === m.key ? 'bg-fuchsia-600' : 'bg-transparent'
              }`}
            >
              <Text className="text-white font-extrabold text-xs">{m.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Cute Animated Mascot Banner */}
        <View className="bg-indigo-950/70 border border-indigo-400/40 rounded-2xl px-3.5 py-2.5 mb-3 flex-row items-center">
          <Animated.Text
            style={{ transform: [{ translateY: mascotBounce }] }}
            className="text-3xl mr-3"
          >
            🦄
          </Animated.Text>
          <View className="flex-1">
            <Text className="text-white font-bold text-xs leading-4">{mascotMsg}</Text>
          </View>
        </View>

        {/* Guided Header Info: Related Object (A-Z) / Counting Objects (0-9) */}
        {activeItem && (
          <View className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-3">
              <Text className="text-3xl font-black text-amber-300">
                {activeItem.label}
                {activeItem.subLabel ? ` ${activeItem.subLabel}` : ''}
              </Text>
              <View>
                <Text className="text-white font-extrabold text-sm">
                  {activeItem.objectEmoji} {activeItem.objectName}
                </Text>
                {activeItem.category === 'NUMBERS' && typeof activeItem.count === 'number' && (
                  <Text className="text-xs text-amber-300 mt-0.5">
                    {activeItem.count === 0 ? 'Zero (Empty)' : '⭐'.repeat(activeItem.count)}
                  </Text>
                )}
              </View>
            </View>
            <View className="flex-row items-center">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={15}
                  color="#fbbf24"
                  fill={(progress.completedStars[activeItem.id] ?? 0) >= s ? '#fbbf24' : 'transparent'}
                />
              ))}
            </View>
          </View>
        )}

        {/* Item Selector Strip (for Alphabet, Numbers, Shapes) */}
        {mode !== 'FREE_DRAW' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
          >
            {categoryItems.map((it) => {
              const selected = activeItem?.id === it.id;
              const stars = progress.completedStars[it.id] ?? 0;
              return (
                <Pressable
                  key={it.id}
                  onPress={() => selectItem(it)}
                  className={`mr-2 px-3.5 py-2 rounded-2xl border items-center ${
                    selected
                      ? 'bg-sky-600 border-sky-300'
                      : stars > 0
                      ? 'bg-emerald-950/60 border-emerald-500/40'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <Text className="text-white font-black text-sm">{it.label}</Text>
                  {stars > 0 && (
                    <Text className="text-[9px] text-amber-300 font-bold">
                      {'★'.repeat(stars)}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Interactive SVG Canvas */}
        <View className="relative mb-3">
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

          {/* Confetti Celebration Overlay */}
          {celebrationStars > 0 && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                inset: 0,
                opacity: confettiAnim.interpolate({
                  inputRange: [0, 0.2, 0.85, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  {
                    translateY: confettiAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, -40],
                    }),
                  },
                ],
              }}
              className="items-center justify-center"
            >
              <View className="bg-slate-950/90 border-2 border-amber-400 rounded-3xl px-6 py-4 items-center">
                <Text className="text-2xl mb-1">{CONFETTI_EMOJIS.slice(0, 5).join(' ')}</Text>
                <Text className="text-amber-300 font-black text-xl">
                  {'⭐'.repeat(celebrationStars)} Great Job!
                </Text>
              </View>
            </Animated.View>
          )}
        </View>

        {/* Free Draw Brush Controls */}
        {mode === 'FREE_DRAW' && (
          <View className="bg-slate-900 border border-slate-800 rounded-2xl p-3 mb-3 space-y-2.5">
            <View className="flex-row flex-wrap items-center justify-between gap-1.5">
              {BRUSH_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => {
                    playTraceTap(soundEffectsEnabled);
                    setBrushColor(c);
                    setIsRainbow(false);
                    setIsEraser(false);
                  }}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 ${
                    !isRainbow && !isEraser && brushColor === c
                      ? 'border-white scale-110'
                      : 'border-slate-700'
                  }`}
                />
              ))}
            </View>

            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsRainbow((v) => !v);
                  setIsEraser(false);
                }}
                className={`px-3 py-1.5 rounded-xl border ${
                  isRainbow ? 'bg-fuchsia-600 border-fuchsia-300' : 'bg-slate-800 border-slate-700'
                }`}
              >
                <Text className="text-white text-xs font-bold">🌈 Rainbow</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsGlitter((v) => !v);
                  setIsEraser(false);
                }}
                className={`px-3 py-1.5 rounded-xl border flex-row items-center ${
                  isGlitter ? 'bg-amber-500 border-amber-300' : 'bg-slate-800 border-slate-700'
                }`}
              >
                <Sparkles size={13} color="#fff" />
                <Text className="text-white text-xs font-bold ml-1">Glitter</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setIsEraser((v) => !v);
                }}
                className={`px-3 py-1.5 rounded-xl border flex-row items-center ${
                  isEraser ? 'bg-rose-600 border-rose-300' : 'bg-slate-800 border-slate-700'
                }`}
              >
                <Eraser size={13} color="#fff" />
                <Text className="text-white text-xs font-bold ml-1">Eraser</Text>
              </Pressable>

              <View className="flex-row gap-1">
                {BRUSH_SIZES.map((sz) => (
                  <Pressable
                    key={sz.label}
                    onPress={() => {
                      playTraceTap(soundEffectsEnabled);
                      setBrushSize(sz.value);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border ${
                      brushSize === sz.value
                        ? 'bg-sky-600 border-sky-300'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  >
                    <Text className="text-white text-xs font-black">{sz.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Action Toolbar */}
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Pressable
            onPress={handleUndo}
            disabled={strokes.length === 0}
            className="bg-slate-800 px-3 py-2.5 rounded-xl flex-row items-center disabled:opacity-40"
          >
            <Undo2 size={16} color="#e2e8f0" />
            <Text className="text-slate-200 text-xs font-bold ml-1">Undo</Text>
          </Pressable>

          <Pressable
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            className="bg-slate-800 px-3 py-2.5 rounded-xl flex-row items-center disabled:opacity-40"
          >
            <Redo2 size={16} color="#e2e8f0" />
            <Text className="text-slate-200 text-xs font-bold ml-1">Redo</Text>
          </Pressable>

          <Pressable
            onPress={handleClear}
            className="bg-slate-800 px-3 py-2.5 rounded-xl flex-row items-center"
          >
            <RotateCcw size={16} color="#fda4af" />
            <Text className="text-rose-200 text-xs font-bold ml-1">Clear</Text>
          </Pressable>

          {mode === 'FREE_DRAW' ? (
            <>
              <Pressable
                onPress={handleSaveDrawing}
                className="bg-emerald-600 px-3.5 py-2.5 rounded-xl flex-row items-center"
              >
                <Save size={16} color="#fff" />
                <Text className="text-white text-xs font-bold ml-1">Save</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playTraceTap(soundEffectsEnabled);
                  setGalleryOpen(true);
                }}
                className="bg-sky-600 px-3.5 py-2.5 rounded-xl flex-row items-center"
              >
                <FolderOpen size={16} color="#fff" />
                <Text className="text-white text-xs font-bold ml-1">
                  Gallery ({progress.savedDrawings.length})
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={handleCheckManual}
                className="bg-emerald-600 px-3.5 py-2.5 rounded-xl flex-row items-center"
              >
                <CheckCircle2 size={16} color="#fff" />
                <Text className="text-white text-xs font-bold ml-1">Check</Text>
              </Pressable>
              <Pressable
                onPress={handleNextItem}
                className="bg-sky-600 px-4 py-2.5 rounded-xl"
              >
                <Text className="text-white text-xs font-black">Next →</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      {/* Rewards & Stickers Modal */}
      <Modal visible={rewardsOpen} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/75">
          <View className="bg-slate-900 border-t-2 border-amber-400 rounded-t-3xl p-5 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center gap-2">
                <Award size={22} color="#fbbf24" />
                <Text className="text-white text-lg font-black">Stickers &amp; Badges</Text>
              </View>
              <Pressable
                onPress={() => setRewardsOpen(false)}
                className="bg-slate-800 px-3 py-1 rounded-full"
              >
                <Text className="text-slate-300 font-bold text-xs">✕</Text>
              </Pressable>
            </View>

            <Text className="text-amber-300 font-bold text-xs mb-3">
              Total Earned: {progress.totalStars} ⭐ • Completed Items:{' '}
              {Object.keys(progress.completedStars).length} / {ALL_TRACING_ITEMS.length}
            </Text>

            <ScrollView>
              <View className="flex-row flex-wrap justify-between">
                {STICKER_REWARDS.map((st) => {
                  const unlocked = progress.unlockedStickers.includes(st.id);
                  return (
                    <View
                      key={st.id}
                      style={{ width: '48%' }}
                      className={`mb-3 p-3.5 rounded-2xl border items-center ${
                        unlocked
                          ? 'bg-indigo-950/70 border-amber-400/60'
                          : 'bg-slate-950 border-slate-800 opacity-50'
                      }`}
                    >
                      <Text className="text-4xl mb-1">{unlocked ? st.emoji : '🔒'}</Text>
                      <Text className="text-white font-extrabold text-xs">{st.name}</Text>
                      <Text className="text-amber-300 text-[10px] mt-0.5">
                        {unlocked ? 'Unlocked!' : `Need ${st.starsRequired} ⭐`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Saved Drawings Gallery Modal */}
      <Modal visible={galleryOpen} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/75">
          <View className="bg-slate-900 border-t-2 border-sky-400 rounded-t-3xl p-5 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-white text-lg font-black">Saved Magic Drawings</Text>
              <Pressable
                onPress={() => setGalleryOpen(false)}
                className="bg-slate-800 px-3 py-1 rounded-full"
              >
                <Text className="text-slate-300 font-bold text-xs">✕</Text>
              </Pressable>
            </View>

            <ScrollView>
              {progress.savedDrawings.length === 0 ? (
                <Text className="text-slate-400 text-xs text-center py-6">
                  No saved drawings yet. Draw something and tap Save!
                </Text>
              ) : (
                progress.savedDrawings.map((d) => (
                  <View
                    key={d.id}
                    className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 mb-2.5 flex-row items-center justify-between"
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
                      className="p-2 bg-rose-950 rounded-xl"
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
