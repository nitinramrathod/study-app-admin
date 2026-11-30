export type TracingCategory = 'ALPHABET' | 'NUMBERS' | 'SHAPES';

export interface Point {
  x: number;
  y: number;
}

export interface TracingStrokeGuide {
  points: Point[];
}

export interface TracingItem {
  id: string;
  category: TracingCategory;
  label: string;
  subLabel?: string; // e.g. lowercase 'a' for 'A'
  pronunciation: string;
  objectEmoji?: string;
  objectName?: string;
  count?: number;
  color: string;
  strokes: TracingStrokeGuide[];
}

export interface StickerReward {
  id: string;
  emoji: string;
  name: string;
  starsRequired: number;
}

export const STICKER_REWARDS: StickerReward[] = [
  { id: 'owl', emoji: '🦉', name: 'Wise Owl', starsRequired: 3 },
  { id: 'unicorn', emoji: '🦄', name: 'Magic Unicorn', starsRequired: 8 },
  { id: 'rocket', emoji: '🚀', name: 'Star Rocket', starsRequired: 15 },
  { id: 'dino', emoji: '🦕', name: 'Happy Dino', starsRequired: 25 },
  { id: 'butterfly', emoji: '🦋', name: 'Rainbow Butterfly', starsRequired: 40 },
  { id: 'crown', emoji: '👑', name: 'Golden Crown', starsRequired: 60 },
  { id: 'trophy', emoji: '🏆', name: 'Tracing Champion', starsRequired: 90 },
  { id: 'wizard', emoji: '🪄', name: 'Magic Master', starsRequired: 120 },
];

// Coordinate space: 280 x 280
function arcPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 32
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const rad = (((startDeg + ((endDeg - startDeg) * i) / steps) * Math.PI) / 180);
    pts.push({
      x: Math.round((cx + rx * Math.cos(rad)) * 10) / 10,
      y: Math.round((cy + ry * Math.sin(rad)) * 10) / 10,
    });
  }
  return pts;
}

function quadPoints(p0: Point, p1: Point, p2: Point, steps = 18): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push({
      x: Math.round((inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x) * 10) / 10,
      y: Math.round((inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y) * 10) / 10,
    });
  }
  return pts;
}

const LETTER_PATHS: Record<string, TracingStrokeGuide[]> = {
  A: [
    { points: [{ x: 140, y: 40 }, { x: 65, y: 240 }] },
    { points: [{ x: 140, y: 40 }, { x: 215, y: 240 }] },
    { points: [{ x: 92, y: 168 }, { x: 188, y: 168 }] },
  ],
  B: [
    { points: [{ x: 80, y: 40 }, { x: 80, y: 240 }] },
    { points: [{ x: 80, y: 40 }, ...arcPoints(140, 90, 56, 50, -90, 90, 20), { x: 80, y: 140 }] },
    { points: [{ x: 80, y: 140 }, ...arcPoints(145, 190, 62, 50, -90, 90, 20), { x: 80, y: 240 }] },
  ],
  C: [
    { points: arcPoints(148, 140, 76, 98, -42, -318, 36) },
  ],
  D: [
    { points: [{ x: 80, y: 40 }, { x: 80, y: 240 }] },
    { points: [{ x: 80, y: 40 }, ...arcPoints(125, 140, 88, 100, -90, 90, 28), { x: 80, y: 240 }] },
  ],
  E: [
    { points: [{ x: 85, y: 40 }, { x: 85, y: 240 }] },
    { points: [{ x: 85, y: 40 }, { x: 200, y: 40 }] },
    { points: [{ x: 85, y: 140 }, { x: 175, y: 140 }] },
    { points: [{ x: 85, y: 240 }, { x: 200, y: 240 }] },
  ],
  F: [
    { points: [{ x: 85, y: 40 }, { x: 85, y: 240 }] },
    { points: [{ x: 85, y: 40 }, { x: 200, y: 40 }] },
    { points: [{ x: 85, y: 140 }, { x: 175, y: 140 }] },
  ],
  G: [
    { points: [...arcPoints(145, 140, 75, 98, -35, -345, 36), { x: 218, y: 145 }, { x: 150, y: 145 }] },
  ],
  H: [
    { points: [{ x: 75, y: 40 }, { x: 75, y: 240 }] },
    { points: [{ x: 205, y: 40 }, { x: 205, y: 240 }] },
    { points: [{ x: 75, y: 140 }, { x: 205, y: 140 }] },
  ],
  I: [
    { points: [{ x: 140, y: 40 }, { x: 140, y: 240 }] },
    { points: [{ x: 90, y: 40 }, { x: 190, y: 40 }] },
    { points: [{ x: 90, y: 240 }, { x: 190, y: 240 }] },
  ],
  J: [
    { points: [{ x: 95, y: 40 }, { x: 195, y: 40 }] },
    { points: [{ x: 165, y: 40 }, { x: 165, y: 190 }, ...arcPoints(122, 190, 43, 48, 0, 175, 20)] },
  ],
  K: [
    { points: [{ x: 80, y: 40 }, { x: 80, y: 240 }] },
    { points: [{ x: 200, y: 40 }, { x: 80, y: 145 }] },
    { points: [{ x: 105, y: 125 }, { x: 205, y: 240 }] },
  ],
  L: [
    { points: [{ x: 85, y: 40 }, { x: 85, y: 240 }, { x: 200, y: 240 }] },
  ],
  M: [
    { points: [{ x: 60, y: 240 }, { x: 60, y: 40 }, { x: 140, y: 150 }, { x: 220, y: 40 }, { x: 220, y: 240 }] },
  ],
  N: [
    { points: [{ x: 75, y: 240 }, { x: 75, y: 40 }, { x: 205, y: 240 }, { x: 205, y: 40 }] },
  ],
  O: [
    { points: arcPoints(140, 140, 76, 100, -90, -450, 44) },
  ],
  P: [
    { points: [{ x: 80, y: 40 }, { x: 80, y: 240 }] },
    { points: [{ x: 80, y: 40 }, ...arcPoints(140, 92, 62, 52, -90, 90, 22), { x: 80, y: 144 }] },
  ],
  Q: [
    { points: arcPoints(140, 140, 76, 98, -90, -450, 44) },
    { points: [{ x: 165, y: 185 }, { x: 220, y: 245 }] },
  ],
  R: [
    { points: [{ x: 80, y: 40 }, { x: 80, y: 240 }] },
    { points: [{ x: 80, y: 40 }, ...arcPoints(140, 92, 62, 52, -90, 90, 22), { x: 80, y: 144 }] },
    { points: [{ x: 125, y: 144 }, { x: 205, y: 240 }] },
  ],
  S: [
    {
      points: [
        ...arcPoints(140, 90, 56, 48, -25, -265, 22),
        ...arcPoints(140, 188, 58, 50, -90, 155, 22),
      ],
    },
  ],
  T: [
    { points: [{ x: 65, y: 45 }, { x: 215, y: 45 }] },
    { points: [{ x: 140, y: 45 }, { x: 140, y: 240 }] },
  ],
  U: [
    { points: [{ x: 75, y: 40 }, { x: 75, y: 175 }, ...arcPoints(140, 175, 65, 64, 180, 0, 24), { x: 205, y: 40 }] },
  ],
  V: [
    { points: [{ x: 70, y: 40 }, { x: 140, y: 240 }, { x: 210, y: 40 }] },
  ],
  W: [
    { points: [{ x: 45, y: 40 }, { x: 90, y: 240 }, { x: 140, y: 125 }, { x: 190, y: 240 }, { x: 235, y: 40 }] },
  ],
  X: [
    { points: [{ x: 70, y: 40 }, { x: 210, y: 240 }] },
    { points: [{ x: 210, y: 40 }, { x: 70, y: 240 }] },
  ],
  Y: [
    { points: [{ x: 70, y: 40 }, { x: 140, y: 140 }] },
    { points: [{ x: 210, y: 40 }, { x: 140, y: 140 }, { x: 140, y: 240 }] },
  ],
  Z: [
    { points: [{ x: 70, y: 45 }, { x: 210, y: 45 }, { x: 70, y: 235 }, { x: 210, y: 235 }] },
  ],
};

const ALPHABET_META: [string, string, string, string][] = [
  ['A', 'Apple', '🍎', '#f43f5e'],
  ['B', 'Ball', '⚽', '#38bdf8'],
  ['C', 'Cat', '🐱', '#f59e0b'],
  ['D', 'Dog', '🐶', '#10b981'],
  ['E', 'Elephant', '🐘', '#6366f1'],
  ['F', 'Fish', '🐟', '#06b6d4'],
  ['G', 'Grapes', '🍇', '#8b5cf6'],
  ['H', 'House', '🏠', '#f97316'],
  ['I', 'Ice Cream', '🍦', '#ec4899'],
  ['J', 'Jug', '🏺', '#14b8a6'],
  ['K', 'Kite', '🪁', '#d946ef'],
  ['L', 'Lion', '🦁', '#eab308'],
  ['M', 'Mango', '🥭', '#f59e0b'],
  ['N', 'Nest', '🪺', '#84cc16'],
  ['O', 'Orange', '🍊', '#fb923c'],
  ['P', 'Parrot', '🦜', '#22c55e'],
  ['Q', 'Queen', '👑', '#a855f7'],
  ['R', 'Rabbit', '🐰', '#f472b6'],
  ['S', 'Sun', '☀️', '#facc15'],
  ['T', 'Train', '🚂', '#3b82f6'],
  ['U', 'Umbrella', '☂️', '#818cf8'],
  ['V', 'Van', '🚐', '#2dd4bf'],
  ['W', 'Watch', '⌚', '#10b981'],
  ['X', 'Xylophone', '🎵', '#8b5cf6'],
  ['Y', 'Yak', '🐃', '#fb7185'],
  ['Z', 'Zebra', '🦓', '#94a3b8'],
];

export const ALPHABET_ITEMS: TracingItem[] = ALPHABET_META.map(([letter, obj, emoji, color]) => ({
  id: `alpha_${letter}`,
  category: 'ALPHABET',
  label: letter,
  subLabel: letter.toLowerCase(),
  pronunciation: `${letter} for ${obj}`,
  objectEmoji: emoji,
  objectName: obj,
  color,
  strokes: LETTER_PATHS[letter] || LETTER_PATHS.A,
}));

const NUMBER_PATHS: Record<string, TracingStrokeGuide[]> = {
  '0': [{ points: arcPoints(140, 140, 68, 98, -90, -450, 44) }],
  '1': [{ points: [{ x: 105, y: 75 }, { x: 145, y: 40 }, { x: 145, y: 240 }] }, { points: [{ x: 95, y: 240 }, { x: 195, y: 240 }] }],
  '2': [{ points: [...arcPoints(140, 92, 58, 52, -165, 25, 24), ...quadPoints({ x: 192, y: 114 }, { x: 155, y: 170 }, { x: 80, y: 240 }, 16), { x: 205, y: 240 }] }],
  '3': [{ points: [...arcPoints(138, 90, 56, 48, -150, 90, 22), ...arcPoints(138, 190, 62, 50, -90, 155, 24)] }],
  '4': [{ points: [{ x: 175, y: 40 }, { x: 70, y: 170 }, { x: 210, y: 170 }] }, { points: [{ x: 175, y: 40 }, { x: 175, y: 240 }] }],
  '5': [{ points: [{ x: 195, y: 45 }, { x: 95, y: 45 }, { x: 90, y: 125 }, ...arcPoints(142, 180, 60, 58, -135, 145, 26)] }],
  '6': [{ points: [...arcPoints(145, 110, 65, 72, -45, -180, 18), ...arcPoints(140, 185, 60, 55, 180, -180, 36)] }],
  '7': [{ points: [{ x: 75, y: 45 }, { x: 205, y: 45 }, { x: 115, y: 240 }] }],
  '8': [{ points: [...arcPoints(140, 90, 50, 48, 90, -270, 30), ...arcPoints(140, 190, 56, 50, -90, 270, 30)] }],
  '9': [{ points: [...arcPoints(140, 92, 56, 52, 0, -360, 32), { x: 196, y: 100 }, { x: 196, y: 185 }, ...arcPoints(142, 185, 54, 54, 0, 155, 18)] }],
};

const NUMBER_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const NUMBER_COLORS = ['#94a3b8', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#f43f5e', '#60a5fa'];

export const NUMBER_ITEMS: TracingItem[] = Array.from({ length: 10 }, (_, n) => ({
  id: `num_${n}`,
  category: 'NUMBERS',
  label: String(n),
  pronunciation: `${n}. ${NUMBER_WORDS[n]}`,
  objectEmoji: '⭐',
  objectName: NUMBER_WORDS[n],
  count: n,
  color: NUMBER_COLORS[n],
  strokes: NUMBER_PATHS[String(n)],
}));

export const SHAPE_ITEMS: TracingItem[] = [
  {
    id: 'shape_circle',
    category: 'SHAPES',
    label: 'Circle',
    pronunciation: 'Circle',
    objectEmoji: '⭕',
    objectName: 'Round Circle',
    color: '#38bdf8',
    strokes: [{ points: arcPoints(140, 140, 98, 98, -90, 270, 48) }],
  },
  {
    id: 'shape_square',
    category: 'SHAPES',
    label: 'Square',
    pronunciation: 'Square',
    objectEmoji: '🟦',
    objectName: '4 Equal Sides',
    color: '#34d399',
    strokes: [{ points: [{ x: 55, y: 55 }, { x: 225, y: 55 }, { x: 225, y: 225 }, { x: 55, y: 225 }, { x: 55, y: 55 }] }],
  },
  {
    id: 'shape_triangle',
    category: 'SHAPES',
    label: 'Triangle',
    pronunciation: 'Triangle',
    objectEmoji: '🔺',
    objectName: '3 Sides',
    color: '#fbbf24',
    strokes: [{ points: [{ x: 140, y: 40 }, { x: 45, y: 230 }, { x: 235, y: 230 }, { x: 140, y: 40 }] }],
  },
  {
    id: 'shape_rectangle',
    category: 'SHAPES',
    label: 'Rectangle',
    pronunciation: 'Rectangle',
    objectEmoji: '▭',
    objectName: 'Long & Short Sides',
    color: '#a78bfa',
    strokes: [{ points: [{ x: 35, y: 75 }, { x: 245, y: 75 }, { x: 245, y: 205 }, { x: 35, y: 205 }, { x: 35, y: 75 }] }],
  },
  {
    id: 'shape_star',
    category: 'SHAPES',
    label: 'Star',
    pronunciation: 'Star',
    objectEmoji: '⭐',
    objectName: 'Twinkle Star',
    color: '#facc15',
    strokes: [{ points: [{ x: 140, y: 30 }, { x: 168, y: 102 }, { x: 245, y: 105 }, { x: 185, y: 152 }, { x: 205, y: 230 }, { x: 140, y: 185 }, { x: 75, y: 230 }, { x: 95, y: 152 }, { x: 35, y: 105 }, { x: 112, y: 102 }, { x: 140, y: 30 }] }],
  },
  {
    id: 'shape_heart',
    category: 'SHAPES',
    label: 'Heart',
    pronunciation: 'Heart',
    objectEmoji: '❤️',
    objectName: 'Lovely Heart',
    color: '#f43f5e',
    strokes: [
      {
        points: [
          ...quadPoints({ x: 140, y: 235 }, { x: 42, y: 165 }, { x: 48, y: 90 }, 18),
          ...arcPoints(94, 90, 46, 46, 180, 360, 20),
          ...arcPoints(186, 90, 46, 46, 180, 360, 20),
          ...quadPoints({ x: 232, y: 90 }, { x: 238, y: 165 }, { x: 140, y: 235 }, 18),
        ],
      },
    ],
  },
];

export const ALL_TRACING_ITEMS: TracingItem[] = [
  ...ALPHABET_ITEMS,
  ...NUMBER_ITEMS,
  ...SHAPE_ITEMS,
];
