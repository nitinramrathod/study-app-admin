export type StandardNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type DifficultyLevel = 1 | 2 | 3;

export type OperationType = 'ADD' | 'SUB' | 'MUL' | 'DIV' | 'SQRT' | 'BODMAS' | 'MIXED';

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
  standard: StandardNumber;
  level: DifficultyLevel;
  operation: OperationType;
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
