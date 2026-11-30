import { getDatabase } from '../../db/database';
import { STICKER_REWARDS } from './tracingData';
import type { DrawnStroke } from './tracingEngine';

export type MagicTracingMode = 'ALPHABET' | 'NUMBERS' | 'SHAPES' | 'FREE_DRAW';

export interface SavedDrawing {
  id: string;
  title: string;
  strokes: DrawnStroke[];
  createdAt: string;
}

export interface MagicTracingProgress {
  completedStars: Record<string, number>; // itemId -> 1..3 stars
  totalStars: number;
  unlockedStickers: string[];
  lastMode: MagicTracingMode;
  lastItemId: string;
  savedDrawings: SavedDrawing[];
  musicMuted: boolean;
}

const STORAGE_KEY = 'magic_tracing_progress_v1';

const DEFAULT_PROGRESS: MagicTracingProgress = {
  completedStars: {},
  totalStars: 0,
  unlockedStickers: [],
  lastMode: 'ALPHABET',
  lastItemId: 'alpha_A',
  savedDrawings: [],
  musicMuted: false,
};

export function computeProgressTotals(
  completedStars: Record<string, number>
): { totalStars: number; unlockedStickers: string[] } {
  const totalStars = Object.values(completedStars).reduce((sum, s) => sum + s, 0);
  const unlockedStickers = STICKER_REWARDS.filter((st) => totalStars >= st.starsRequired).map(
    (st) => st.id
  );
  return { totalStars, unlockedStickers };
}

export async function loadMagicTracingProgress(): Promise<MagicTracingProgress> {
  try {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [STORAGE_KEY]
    );
    if (!row?.value) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(row.value) as Partial<MagicTracingProgress>;
    const completedStars = parsed.completedStars || {};
    const { totalStars, unlockedStickers } = computeProgressTotals(completedStars);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedStars,
      totalStars,
      unlockedStickers,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export async function saveMagicTracingProgress(
  progress: MagicTracingProgress
): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [STORAGE_KEY, JSON.stringify(progress)]
    );
  } catch {
    // Ignore storage errors gracefully
  }
}
