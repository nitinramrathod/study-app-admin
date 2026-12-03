import * as SQLite from 'expo-sqlite';
import type {
  DifficultyLevel,
  EnglishGameLevel,
  EnglishGameQuestionPayload,
  EnglishGameType,
  EnglishLessonPayload,
  LanguageCode,
  LessonSource,
  OperationType,
  ReminderFrequency,
  ReminderSubject,
  StandardNumber,
  StudyLessonPayload,
  SubjectType,
  VocabularyWordPayload,
} from '../../shared/contracts';
import { BUNDLED_ENGLISH_LESSONS } from '../data/bundledEnglishLessons';
import { BUNDLED_LESSONS } from '../data/bundledLessons';
import { BUNDLED_VOCABULARY } from '../data/bundledVocabulary';

export interface ProfileRecord {
  id: string;
  name: string;
  avatar: string;
  standard: StandardNumber;
  language: LanguageCode;
  total_marks: number;
  study_points: number;
  games_played: number;
  last_synced_marks: number;
  daily_word_target: number;
  english_streak: number;
  last_vocab_date: string;
  last_math_daily_date: string;
  last_math_weekly_key: string;
  created_at: string;
}

export interface ActivityHistoryRecord {
  id: string;
  profile_id: string;
  subject: SubjectType;
  activity_type: 'GAME' | 'LESSON' | 'VOCAB' | 'ENGLISH_GAME';
  title: string;
  standard: number;
  score: number;
  accuracy_pct: number;
  not_given_count: number;
  points_earned: number;
  created_at: string;
}

export interface GameSessionRecord {
  id: string;
  profile_id: string;
  operation: OperationType;
  level: DifficultyLevel;
  timer_enabled: number;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  not_given_count: number;
  marks_earned: number;
  played_at: string;
}

export interface StoredLessonRow {
  slug: string;
  standard: number;
  chapter_number: number;
  source: LessonSource;
  version: number;
  payload_json: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('math_guru.db');
      await initializeSchema(db);
      return db;
    })();
  }
  return dbPromise;
}

async function initializeSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      standard INTEGER NOT NULL CHECK(standard >= 1 AND standard <= 10),
      language TEXT NOT NULL DEFAULT 'en',
      total_marks INTEGER NOT NULL DEFAULT 0,
      study_points INTEGER NOT NULL DEFAULT 0,
      games_played INTEGER NOT NULL DEFAULT 0,
      last_synced_marks INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS game_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      operation TEXT NOT NULL,
      level INTEGER NOT NULL CHECK(level >= 1 AND level <= 5),
      timer_enabled INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      not_given_count INTEGER NOT NULL,
      marks_earned INTEGER NOT NULL,
      played_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_lessons (
      slug TEXT PRIMARY KEY NOT NULL,
      standard INTEGER NOT NULL,
      chapter_number INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'BUNDLED',
      version INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_progress (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      slug TEXT NOT NULL,
      points_earned INTEGER NOT NULL,
      completed_at TEXT NOT NULL,
      UNIQUE(profile_id, slug),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS english_lessons (
      slug TEXT PRIMARY KEY NOT NULL,
      standard INTEGER NOT NULL,
      chapter_number INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'BUNDLED',
      version INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vocabulary_words (
      slug TEXT PRIMARY KEY NOT NULL,
      standard INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'BUNDLED',
      version INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_vocab_progress (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      word_slug TEXT NOT NULL,
      learned_date TEXT NOT NULL,
      learned_at TEXT NOT NULL,
      UNIQUE(profile_id, word_slug, learned_date),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cloud_english_games (
      id TEXT PRIMARY KEY NOT NULL,
      standard INTEGER NOT NULL,
      level INTEGER NOT NULL,
      game_type TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_history (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      standard INTEGER NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 0,
      not_given_count INTEGER NOT NULL DEFAULT 0,
      points_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );
  `);

  // Safe migrations for existing profiles table
  const alterStatements = [
    'ALTER TABLE profiles ADD COLUMN daily_word_target INTEGER NOT NULL DEFAULT 5',
    'ALTER TABLE profiles ADD COLUMN english_streak INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE profiles ADD COLUMN last_vocab_date TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE profiles ADD COLUMN last_math_daily_date TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE profiles ADD COLUMN last_math_weekly_key TEXT NOT NULL DEFAULT ''",
  ];
  for (const sql of alterStatements) {
    try {
      await db.execAsync(sql);
    } catch {
      // Column already exists
    }
  }

  await seedBundledLessons(db);
  await seedBundledEnglishData(db);
  await ensureDefaultProfile(db);
}

async function seedBundledLessons(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const lesson of BUNDLED_LESSONS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO study_lessons (slug, standard, chapter_number, source, version, payload_json)
       VALUES (?, ?, ?, 'BUNDLED', ?, ?)`,
      [lesson.slug, lesson.standard, lesson.chapterNumber, lesson.version, JSON.stringify(lesson)]
    );
  }
}

async function seedBundledEnglishData(db: SQLite.SQLiteDatabase): Promise<void> {
  for (const lesson of BUNDLED_ENGLISH_LESSONS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO english_lessons (slug, standard, chapter_number, source, version, payload_json)
       VALUES (?, ?, ?, 'BUNDLED', ?, ?)`,
      [lesson.slug, lesson.standard, lesson.chapterNumber, lesson.version, JSON.stringify(lesson)]
    );
  }

  for (const word of BUNDLED_VOCABULARY) {
    await db.runAsync(
      `INSERT OR IGNORE INTO vocabulary_words (slug, standard, source, version, payload_json)
       VALUES (?, ?, 'BUNDLED', ?, ?)`,
      [word.slug, word.standard, word.version, JSON.stringify(word)]
    );
  }
}

async function ensureDefaultProfile(db: SQLite.SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM profiles');
  if (!existing || existing.count === 0) {
    const id = `prof_${Date.now()}`;
    await db.runAsync(
      `INSERT INTO profiles (id, name, avatar, standard, language, total_marks, study_points, games_played, last_synced_marks, created_at)
       VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, ?)`,
      [id, 'Piuu', 'lion', 3, 'en', new Date().toISOString()]
    );
    await db.runAsync(
      `INSERT OR IGNORE INTO app_settings (key, value) VALUES ('active_profile_id', ?)`,
      [id]
    );
  } else if (existing.count === 1) {
    // Migrate untouched legacy default profile ('Aarav', 'owl', Std 5) to ('Piuu', 'lion', Std 3)
    const untouched = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM profiles
       WHERE name = 'Aarav' AND avatar = 'owl' AND standard = 5
         AND total_marks = 0 AND study_points = 0 AND games_played = 0`
    );
    if (untouched) {
      await db.runAsync(
        `UPDATE profiles SET name = 'Piuu', avatar = 'lion', standard = 3 WHERE id = ?`,
        [untouched.id]
      );
    }
  }
}

// ============================================================================
// PROFILES
// ============================================================================

export async function getAllProfiles(): Promise<ProfileRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<ProfileRecord>('SELECT * FROM profiles ORDER BY created_at ASC');
}

export async function createProfile(input: {
  name: string;
  avatar: string;
  standard: StandardNumber;
  language?: LanguageCode;
}): Promise<ProfileRecord> {
  const db = await getDatabase();
  const id = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created_at = new Date().toISOString();
  const lang = input.language ?? 'en';
  await db.runAsync(
    `INSERT INTO profiles (id, name, avatar, standard, language, total_marks, study_points, games_played, last_synced_marks, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0, ?)`,
    [id, input.name.trim(), input.avatar, input.standard, lang, created_at]
  );
  const created = await db.getFirstAsync<ProfileRecord>('SELECT * FROM profiles WHERE id = ?', [id]);
  if (!created) throw new Error('Failed to create profile');
  return created;
}

export async function updateProfileLanguage(profileId: string, language: LanguageCode): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE profiles SET language = ? WHERE id = ?', [language, profileId]);
}

export async function updateProfileStandard(profileId: string, standard: StandardNumber): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE profiles SET standard = ? WHERE id = ?', [standard, profileId]);
}

export async function updateProfileDetails(
  profileId: string,
  input: { name: string; avatar: string; standard: StandardNumber }
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE profiles SET name = ?, avatar = ?, standard = ? WHERE id = ?',
    [input.name.trim(), input.avatar, input.standard, profileId]
  );
}

export async function deleteProfileDb(profileId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM profiles WHERE id = ?', [profileId]);
}

export async function getActiveProfileIdDb(): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'active_profile_id'"
  );
  return row?.value || null;
}

export async function setActiveProfileIdDb(profileId: string | null): Promise<void> {
  const db = await getDatabase();
  if (!profileId) {
    await db.runAsync("DELETE FROM app_settings WHERE key = 'active_profile_id'");
    return;
  }
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('active_profile_id', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [profileId]
  );
}

export async function getGlobalLanguage(): Promise<LanguageCode> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'language'"
  );
  return (row?.value as LanguageCode) || 'en';
}

export async function setGlobalLanguageDb(language: LanguageCode): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('language', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [language]
  );
}

export async function markProfileSynced(profileId: string, syncedMarks: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE profiles SET last_synced_marks = ? WHERE id = ?', [syncedMarks, profileId]);
}

// ============================================================================
// GAME SESSIONS
// ============================================================================

export async function recordGameSession(input: {
  profileId: string;
  operation: OperationType;
  level: DifficultyLevel;
  timerEnabled: boolean;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  notGivenCount: number;
  marksEarned: number;
}): Promise<GameSessionRecord> {
  const db = await getDatabase();
  const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const played_at = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO game_sessions (id, profile_id, operation, level, timer_enabled, total_questions, correct_count, wrong_count, not_given_count, marks_earned, played_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.profileId,
      input.operation,
      input.level,
      input.timerEnabled ? 1 : 0,
      input.totalQuestions,
      input.correctCount,
      input.wrongCount,
      input.notGivenCount,
      input.marksEarned,
      played_at,
    ]
  );

  await db.runAsync(
    `UPDATE profiles
     SET total_marks = total_marks + ?, games_played = games_played + 1
     WHERE id = ?`,
    [input.marksEarned, input.profileId]
  );

  const row = await db.getFirstAsync<GameSessionRecord>('SELECT * FROM game_sessions WHERE id = ?', [id]);
  if (!row) throw new Error('Failed to record session');
  return row;
}

export async function getGameSessionsForProfile(profileId: string, limit = 30): Promise<GameSessionRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<GameSessionRecord>(
    'SELECT * FROM game_sessions WHERE profile_id = ? ORDER BY played_at DESC LIMIT ?',
    [profileId, limit]
  );
}

// ============================================================================
// STUDY LESSONS & PROGRESS
// ============================================================================

export async function getLessonsForStandard(standard: StandardNumber): Promise<StudyLessonPayload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<StoredLessonRow>(
    'SELECT * FROM study_lessons WHERE standard = ? ORDER BY chapter_number ASC',
    [standard]
  );
  return rows.map((r) => ({
    ...(JSON.parse(r.payload_json) as StudyLessonPayload),
    source: r.source,
    version: r.version,
  }));
}

export async function getLessonsByTopic(topic: 'BODMAS' | 'SQRT'): Promise<StudyLessonPayload[]> {
  const db = await getDatabase();
  const pattern = topic === 'BODMAS' ? '%bodmas%' : '%square%';
  const rows = await db.getAllAsync<StoredLessonRow>(
    'SELECT * FROM study_lessons WHERE LOWER(slug) LIKE ? OR LOWER(payload_json) LIKE ? ORDER BY standard ASC, chapter_number ASC',
    [pattern, pattern]
  );
  return rows.map((r) => ({
    ...(JSON.parse(r.payload_json) as StudyLessonPayload),
    source: r.source,
    version: r.version,
  }));
}

export async function getLessonBySlug(slug: string): Promise<StudyLessonPayload | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<StoredLessonRow>('SELECT * FROM study_lessons WHERE slug = ?', [slug]);
  if (!row) return null;
  return {
    ...(JSON.parse(row.payload_json) as StudyLessonPayload),
    source: row.source,
    version: row.version,
  };
}

export async function getMaxCloudVersionForStandard(standard: StandardNumber): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ maxVer: number | null }>(
    "SELECT MAX(version) as maxVer FROM study_lessons WHERE standard = ? AND source = 'CLOUD_OTA'",
    [standard]
  );
  return row?.maxVer ?? 0;
}

export async function upsertCloudLessons(lessons: StudyLessonPayload[]): Promise<void> {
  const db = await getDatabase();
  for (const lesson of lessons) {
    await db.runAsync(
      `INSERT INTO study_lessons (slug, standard, chapter_number, source, version, payload_json)
       VALUES (?, ?, ?, 'CLOUD_OTA', ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         standard = excluded.standard,
         chapter_number = excluded.chapter_number,
         source = 'CLOUD_OTA',
         version = excluded.version,
         payload_json = excluded.payload_json`,
      [lesson.slug, lesson.standard, lesson.chapterNumber, lesson.version, JSON.stringify({ ...lesson, source: 'CLOUD_OTA' })]
    );
  }
}

export async function getCompletedLessonSlugs(profileId: string): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ slug: string }>(
    'SELECT slug FROM study_progress WHERE profile_id = ?',
    [profileId]
  );
  return rows.map((r) => r.slug);
}

export async function completeStudyLesson(
  profileId: string,
  slug: string,
  pointsEarned: number
): Promise<boolean> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM study_progress WHERE profile_id = ? AND slug = ?',
    [profileId, slug]
  );
  if (existing) {
    return false; // Already completed
  }

  const id = `prog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await db.runAsync(
    `INSERT INTO study_progress (id, profile_id, slug, points_earned, completed_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, profileId, slug, pointsEarned, new Date().toISOString()]
  );

  await db.runAsync('UPDATE profiles SET study_points = study_points + ? WHERE id = ?', [
    pointsEarned,
    profileId,
  ]);
  return true;
}

// ============================================================================
// ENGLISH LESSONS, VOCABULARY, DAILY TARGET & UNIFIED TIMESTAMPED HISTORY
// ============================================================================

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function updateProfileDailyTarget(
  profileId: string,
  target: number
): Promise<void> {
  const db = await getDatabase();
  const safeTarget = Math.max(1, Math.min(50, Math.round(target)));
  await db.runAsync('UPDATE profiles SET daily_word_target = ? WHERE id = ?', [
    safeTarget,
    profileId,
  ]);
}

export async function getEnglishLessonsForStandard(
  standard: StandardNumber
): Promise<EnglishLessonPayload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    source: LessonSource;
    version: number;
    payload_json: string;
  }>(
    'SELECT source, version, payload_json FROM english_lessons WHERE standard = ? ORDER BY chapter_number ASC',
    [standard]
  );
  return rows.map((r) => ({
    ...(JSON.parse(r.payload_json) as EnglishLessonPayload),
    source: r.source,
    version: r.version,
  }));
}

export async function getEnglishLessonBySlug(
  slug: string
): Promise<EnglishLessonPayload | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    source: LessonSource;
    version: number;
    payload_json: string;
  }>('SELECT source, version, payload_json FROM english_lessons WHERE slug = ?', [slug]);
  if (!row) return null;
  return {
    ...(JSON.parse(row.payload_json) as EnglishLessonPayload),
    source: row.source,
    version: row.version,
  };
}

export async function upsertCloudEnglishLessons(
  lessons: EnglishLessonPayload[]
): Promise<void> {
  const db = await getDatabase();
  for (const lesson of lessons) {
    await db.runAsync(
      `INSERT INTO english_lessons (slug, standard, chapter_number, source, version, payload_json)
       VALUES (?, ?, ?, 'CLOUD_OTA', ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         standard = excluded.standard,
         chapter_number = excluded.chapter_number,
         source = 'CLOUD_OTA',
         version = excluded.version,
         payload_json = excluded.payload_json`,
      [
        lesson.slug,
        lesson.standard,
        lesson.chapterNumber,
        lesson.version,
        JSON.stringify({ ...lesson, source: 'CLOUD_OTA' }),
      ]
    );
  }
}

export async function upsertCloudVocabulary(words: VocabularyWordPayload[]): Promise<void> {
  const db = await getDatabase();
  for (const w of words) {
    await db.runAsync(
      `INSERT INTO vocabulary_words (slug, standard, source, version, payload_json)
       VALUES (?, ?, 'CLOUD_OTA', ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         standard = excluded.standard,
         source = 'CLOUD_OTA',
         version = excluded.version,
         payload_json = excluded.payload_json`,
      [w.slug, w.standard, w.version, JSON.stringify({ ...w, source: 'CLOUD_OTA' })]
    );
  }
}

export async function getVocabularyForStandard(
  standard: StandardNumber,
  limit = 20
): Promise<VocabularyWordPayload[]> {
  const db = await getDatabase();
  // Prioritize exact standard words, then nearby standards so daily target is always filled
  const rows = await db.getAllAsync<{
    standard: number;
    source: LessonSource;
    version: number;
    payload_json: string;
  }>(
    `SELECT standard, source, version, payload_json
     FROM vocabulary_words
     ORDER BY ABS(standard - ?) ASC, slug ASC
     LIMIT ?`,
    [standard, limit]
  );
  return rows.map((r) => ({
    ...(JSON.parse(r.payload_json) as VocabularyWordPayload),
    source: r.source,
    version: r.version,
  }));
}

export async function getLearnedVocabSlugsToday(profileId: string): Promise<string[]> {
  const db = await getDatabase();
  const today = getLocalDateKey();
  const rows = await db.getAllAsync<{ word_slug: string }>(
    'SELECT word_slug FROM daily_vocab_progress WHERE profile_id = ? AND learned_date = ?',
    [profileId, today]
  );
  return rows.map((r) => r.word_slug);
}

export async function markVocabWordLearned(
  profileId: string,
  wordSlug: string,
  wordText: string,
  standard: StandardNumber
): Promise<boolean> {
  const db = await getDatabase();
  const today = getLocalDateKey();
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM daily_vocab_progress WHERE profile_id = ? AND word_slug = ? AND learned_date = ?',
    [profileId, wordSlug, today]
  );
  if (existing) return false;

  const nowIso = new Date().toISOString();
  const id = `voc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await db.runAsync(
    `INSERT INTO daily_vocab_progress (id, profile_id, word_slug, learned_date, learned_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, profileId, wordSlug, today, nowIso]
  );

  // Award +2 Study Points per word & update streak if first word today
  const profile = await db.getFirstAsync<ProfileRecord>(
    'SELECT * FROM profiles WHERE id = ?',
    [profileId]
  );
  if (profile) {
    let nextStreak = profile.english_streak || 0;
    if (profile.last_vocab_date !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = getLocalDateKey(yesterday);
      nextStreak = profile.last_vocab_date === yKey ? nextStreak + 1 : 1;
    }
    await db.runAsync(
      `UPDATE profiles
       SET study_points = study_points + 2, english_streak = ?, last_vocab_date = ?
       WHERE id = ?`,
      [nextStreak, today, profileId]
    );
  }

  await recordActivityHistory({
    profileId,
    subject: 'ENGLISH',
    activityType: 'VOCAB',
    title: `Word Learned: ${wordText}`,
    standard,
    score: 1,
    accuracyPct: 100,
    notGivenCount: 0,
    pointsEarned: 2,
  });

  return true;
}

export async function recordActivityHistory(input: {
  profileId: string;
  subject: SubjectType;
  activityType: 'GAME' | 'LESSON' | 'VOCAB' | 'ENGLISH_GAME';
  title: string;
  standard: number;
  score: number;
  accuracyPct: number;
  notGivenCount: number;
  pointsEarned: number;
}): Promise<void> {
  const db = await getDatabase();
  const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await db.runAsync(
    `INSERT INTO activity_history
      (id, profile_id, subject, activity_type, title, standard, score, accuracy_pct, not_given_count, points_earned, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.profileId,
      input.subject,
      input.activityType,
      input.title,
      input.standard,
      input.score,
      input.accuracyPct,
      input.notGivenCount,
      input.pointsEarned,
      new Date().toISOString(),
    ]
  );
}

export async function recordEnglishGameSession(input: {
  profileId: string;
  gameType: EnglishGameType;
  standard: StandardNumber;
  level: number;
  totalQuestions: number;
  correctCount: number;
  notGivenCount: number;
  marksEarned: number;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE profiles
     SET total_marks = total_marks + ?, games_played = games_played + 1
     WHERE id = ?`,
    [input.marksEarned, input.profileId]
  );

  const accuracyPct =
    input.totalQuestions > 0
      ? Math.round((input.correctCount / input.totalQuestions) * 100)
      : 0;

  const titleMap: Record<EnglishGameType, string> = {
    MISSING_WORD: `Missing Word (L${input.level})`,
    SPELLING_MASTER: `Spelling Master (L${input.level})`,
    MEANING_MATCH: `Meaning Match (L${input.level})`,
    IMAGE_GUESS: `Guess the Picture (L${input.level})`,
  };

  await recordActivityHistory({
    profileId: input.profileId,
    subject: 'ENGLISH',
    activityType: 'ENGLISH_GAME',
    title: titleMap[input.gameType],
    standard: input.standard,
    score: input.marksEarned,
    accuracyPct,
    notGivenCount: input.notGivenCount,
    pointsEarned: input.marksEarned,
  });
}

export async function getActivityHistory(
  profileId: string,
  limit = 50
): Promise<ActivityHistoryRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<ActivityHistoryRecord>(
    'SELECT * FROM activity_history WHERE profile_id = ? ORDER BY created_at DESC LIMIT ?',
    [profileId, limit]
  );
}

export function getLocalWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function getReminderSettings(): Promise<{
  frequency: ReminderFrequency;
  subject: ReminderSubject;
}> {
  const db = await getDatabase();
  const freqRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'reminder_frequency'"
  );
  const subjRow = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'reminder_subject'"
  );
  return {
    frequency: (freqRow?.value as ReminderFrequency) || 'DAILY',
    subject: (subjRow?.value as ReminderSubject) || 'BOTH',
  };
}

export async function setReminderSettingsDb(
  frequency: ReminderFrequency,
  subject: ReminderSubject
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('reminder_frequency', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [frequency]
  );
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('reminder_subject', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [subject]
  );
}

export async function markDailyMathSolvedDb(profileId: string): Promise<void> {
  const db = await getDatabase();
  const today = getLocalDateKey();
  const week = getLocalWeekKey();
  await db.runAsync(
    'UPDATE profiles SET last_math_daily_date = ?, last_math_weekly_key = ? WHERE id = ?',
    [today, week, profileId]
  );
}

const DEFAULT_API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000'
)
  .trim()
  .replace(/\/+$/, '');

export async function getApiBaseUrlDb(): Promise<string> {
  return DEFAULT_API_BASE_URL;
}

export async function setApiBaseUrlDb(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL;
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('api_base_url', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [cleaned]
  );
  return cleaned;
}

export async function replaceCloudStudyLessonsForStandard(
  standard: StandardNumber,
  lessons: StudyLessonPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "DELETE FROM study_lessons WHERE standard = ? AND source = 'CLOUD_OTA'",
    [standard]
  );
  if (lessons.length > 0) {
    await upsertCloudLessons(lessons);
  }
}

export async function replaceCloudEnglishLessonsForStandard(
  standard: StandardNumber,
  lessons: EnglishLessonPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "DELETE FROM english_lessons WHERE standard = ? AND source = 'CLOUD_OTA'",
    [standard]
  );
  if (lessons.length > 0) {
    await upsertCloudEnglishLessons(lessons);
  }
}

export async function replaceCloudVocabularyForStandard(
  standard: StandardNumber,
  words: VocabularyWordPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "DELETE FROM vocabulary_words WHERE standard = ? AND source = 'CLOUD_OTA'",
    [standard]
  );
  if (words.length > 0) {
    await upsertCloudVocabulary(words);
  }
}

export async function replaceCloudEnglishGamesForStandard(
  standard: StandardNumber,
  items: EnglishGameQuestionPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM cloud_english_games WHERE standard = ?', [standard]);
  for (const item of items) {
    await db.runAsync(
      `INSERT INTO cloud_english_games (id, standard, level, game_type, payload_json)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         standard = excluded.standard,
         level = excluded.level,
         game_type = excluded.game_type,
         payload_json = excluded.payload_json`,
      [
        item.id,
        item.standard,
        item.level,
        item.gameType,
        JSON.stringify({ ...item, source: 'CLOUD_OTA' }),
      ]
    );
  }
}

export async function getCloudEnglishGames(
  standard: StandardNumber,
  level: EnglishGameLevel,
  gameType: EnglishGameType
): Promise<EnglishGameQuestionPayload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ payload_json: string }>(
    'SELECT payload_json FROM cloud_english_games WHERE standard = ? AND level = ? AND game_type = ?',
    [standard, level, gameType]
  );
  return rows.map((r) => JSON.parse(r.payload_json) as EnglishGameQuestionPayload);
}
