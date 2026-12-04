export type StandardNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type DifficultyLevel = 1 | 2 | 3;

export type OperationType =
  | 'ADD'
  | 'SUB'
  | 'MUL'
  | 'DIV'
  | 'SQUARE'
  | 'SQRT'
  | 'BODMAS'
  | 'MIXED';

export type MathGameType = OperationType;

export const MATH_GAME_TYPES: MathGameType[] = [
  'ADD',
  'SUB',
  'MUL',
  'DIV',
  'SQUARE',
  'SQRT',
  'BODMAS',
  'MIXED',
];

export type StarRating = 1 | 1.5 | 2 | 2.5 | 3;

export type MathQuestionPattern =
  | 'STANDARD'
  | 'NO_CARRY'
  | 'WITH_CARRY'
  | 'NO_BORROW'
  | 'WITH_BORROW'
  | 'MISSING_OPERAND'
  | 'EXACT_DIVISION'
  | 'DECIMAL_EXACT'
  | 'PERFECT_SQUARE'
  | 'COMPOUND_ROOT'
  | 'ORDER_BRACKETS'
  | 'MIXED_OPS';

export interface MathLevelConfigPayload {
  id: string;
  gameType: MathGameType;
  startLevel: number;
  endLevel: number;
  label: string;
  description?: string;
  operand1Digits: number;
  operand2Digits: number;
  operand1Min?: number;
  operand1Max?: number;
  operand2Min?: number;
  operand2Max?: number;
  allowDecimals: boolean;
  decimalPlaces: 0 | 1 | 2;
  pattern: MathQuestionPattern;
  allowCarry?: boolean;
  requireCarry?: boolean;
  allowBorrow?: boolean;
  requireBorrow?: boolean;
  allowNegative?: boolean;
  allowMissingOperand?: boolean;
  exactDivisionOnly?: boolean;
  perfectSquareOnly?: boolean;
  includeBrackets?: boolean;
  termCount?: number;
  questionsPerLevel: number;
  timeLimitSeconds: number;
  passAccuracyPct: number;
  isPublished: boolean;
  version: number;
  updatedAt?: string;
}

export interface StudentLevelProgressPayload {
  deviceUserId: string;
  studentName?: string;
  standard?: StandardNumber;
  gameType: MathGameType;
  level: number;
  completed: boolean;
  attemptsCount: number;
  questionsAttempted: number;
  correctCount: number;
  wrongCount: number;
  notGivenCount: number;
  accuracyPct: number;
  bestAccuracyPct: number;
  starsEarned: 0 | StarRating;
  bestStars: 0 | StarRating;
  marksEarned: number;
  lastPlayedAt: string;
}

export interface MathLevelConfigsSyncResponse {
  ok: boolean;
  totalLevelsPerGame: number;
  latestVersion: number;
  configs: MathLevelConfigPayload[];
}

export type LanguageCode = 'en' | 'hi';

export type SubjectType = 'MATH' | 'ENGLISH';

export type EnglishGameType = 'MISSING_WORD' | 'SPELLING_MASTER' | 'MEANING_MATCH' | 'IMAGE_GUESS';

export type EnglishGameLevel = 1 | 2 | 3;

export const ENGLISH_LEVEL_TIMER_SECONDS: Record<EnglishGameLevel, number> = {
  1: 25,
  2: 20,
  3: 15,
};

export type ReminderFrequency = 'OFF' | 'DAILY' | 'WEEKLY';
export type ReminderSubject = 'MATH' | 'ENGLISH' | 'BOTH';

export type LessonSource = 'BUNDLED' | 'CLOUD_OTA';

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface LocalizedStringArray {
  en: string[];
  hi: string[];
}

export interface LessonSection {
  heading: LocalizedText;
  contentMarkdown: LocalizedText;
  formulaBox?: string;
}

export interface SolvedExample {
  question: LocalizedText;
  steps: LocalizedStringArray;
  finalAnswer: string;
}

export interface QuickCheckQuestion {
  question: LocalizedText;
  options: string[];
  correctIndex: number;
}

export interface StudyLessonPayload {
  slug: string;
  standard: StandardNumber;
  chapterNumber: number;
  title: LocalizedText;
  summary: LocalizedText;
  sections: LessonSection[];
  solvedExamples: SolvedExample[];
  quickCheck: QuickCheckQuestion[];
  studyPointsReward: number;
  youtubeUrl?: string;
  source?: LessonSource;
  isPublished?: boolean;
  version: number;
}

export interface MathQuestion {
  id: string;
  standard?: StandardNumber;
  level: number;
  operation: OperationType;
  configId?: string;
  configLabel?: string;
  prompt: LocalizedText;
  expression: string;
  correctAnswer: number | string;
  options: (number | string)[];
  correctIndex: number;
  explanation: LocalizedText;
  timeLimitSeconds: number;
}

export interface ScoreSyncPayload {
  deviceUserId: string;
  name: string;
  avatar: string;
  standard: StandardNumber;
  totalMarks: number;
  studyPoints: number;
  gamesPlayed: number;
}

export interface ScoreSyncResponse {
  ok: boolean;
  rank: number;
  totalInStandard: number;
  syncedAt: string;
}

export interface StudySyncResponse {
  ok: boolean;
  standard: StandardNumber;
  latestVersion: number;
  lessons: StudyLessonPayload[];
}

export interface LeaderboardEntry {
  deviceUserId: string;
  name: string;
  avatar: string;
  standard: StandardNumber;
  totalMarks: number;
  studyPoints: number;
  gamesPlayed: number;
  rank?: number;
  updatedAt?: string;
}

export const LEVEL_TIMER_SECONDS: Record<DifficultyLevel, number> = {
  1: 25,
  2: 20,
  3: 15,
};

// ============================================================================
// ENGLISH LEARNING, VOCABULARY (5 EXAMPLES) & GAMING CONTRACTS
// ============================================================================

export interface VocabExample {
  en: string;
  hi: string;
}

export interface VocabularyWordPayload {
  slug: string;
  standard: StandardNumber;
  word: string;
  partOfSpeech: string;
  pronunciation: string;
  hindiMeaning: string;
  examples: VocabExample[]; // 5 distinct example sentences + Hindi translations
  source?: LessonSource;
  isPublished?: boolean;
  version: number;
}

export interface EnglishTheoryPoint {
  heading: LocalizedText;
  explanation: LocalizedText;
  ruleHighlight?: string;
}

export interface EnglishIllustratedExample {
  en: string;
  hi: string;
  breakdown?: string;
}

export interface EnglishBasicQuestion {
  question: LocalizedText;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface EnglishLessonPayload {
  slug: string;
  standard: StandardNumber;
  chapterNumber: number;
  title: LocalizedText;
  summary: LocalizedText;
  theoryPoints: EnglishTheoryPoint[];
  examples: EnglishIllustratedExample[];
  basicQuestions: EnglishBasicQuestion[]; // 5-10 interactive basic questions
  studyPointsReward: number;
  youtubeUrl?: string;
  source?: LessonSource;
  isPublished?: boolean;
  version: number;
}

export interface EnglishGameQuestionPayload {
  id: string;
  standard: StandardNumber;
  level: EnglishGameLevel;
  gameType: EnglishGameType;
  prompt: LocalizedText;
  questionText: string;
  imageEmoji?: string;
  imageKey?: string;
  description?: LocalizedText;
  hint?: LocalizedText;
  options?: string[];
  correctAnswer: string;
  explanation: LocalizedText;
  source?: LessonSource;
  isPublished?: boolean;
  version?: number;
}

export interface EnglishSyncResponse {
  ok: boolean;
  standard: StandardNumber;
  lessons: EnglishLessonPayload[];
  vocabulary: VocabularyWordPayload[];
  gameQuestions: EnglishGameQuestionPayload[];
}
