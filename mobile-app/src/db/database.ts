import * as SQLite from 'expo-sqlite';
import type {
  EnglishGameLevel,
  EnglishGameQuestionPayload,
  EnglishGameType,
  EnglishLessonPayload,
  LanguageCode,
  LessonSource,
  MathGameType,
  MathLevelConfigPayload,
  OperationType,
  ReminderFrequency,
  ReminderSubject,
  StandardNumber,
  StarRating,
  StudyLessonPayload,
  SubjectType,
  VocabularyWordPayload,
} from '../../shared/contracts';
import {
  calculateLevelStars,
  DEFAULT_MATH_LEVEL_CONFIGS,
} from '../../shared/mathLevelPresets';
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
  level: number;
  timer_enabled: number;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  not_given_count: number;
  marks_earned: number;
  played_at: string;
}

export interface MathLevelProgressRecord {
  id: string;
  profile_id: string;
  game_type: MathGameType;
  level: number;
  completed: number;
  attempts_count: number;
  questions_attempted: number;
  correct_count: number;
  wrong_count: number;
  not_given_count: number;
  accuracy_pct: number;
  best_accuracy_pct: number;
  stars_earned: 0 | StarRating;
  best_stars: 0 | StarRating;
  marks_earned: number;
  synced: number;
  last_played_at: string;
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
      level INTEGER NOT NULL CHECK(level >= 1 AND level <= 100),
      timer_enabled INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      not_given_count INTEGER NOT NULL,
      marks_earned INTEGER NOT NULL,
      played_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS math_level_configs (
      id TEXT PRIMARY KEY NOT NULL,
      game_type TEXT NOT NULL,
      start_level INTEGER NOT NULL,
      end_level INTEGER NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS math_level_progress (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      game_type TEXT NOT NULL,
      level INTEGER NOT NULL CHECK(level >= 1 AND level <= 100),
      completed INTEGER NOT NULL DEFAULT 0,
      attempts_count INTEGER NOT NULL DEFAULT 1,
      questions_attempted INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      wrong_count INTEGER NOT NULL DEFAULT 0,
      not_given_count INTEGER NOT NULL DEFAULT 0,
      accuracy_pct INTEGER NOT NULL DEFAULT 0,
      best_accuracy_pct INTEGER NOT NULL DEFAULT 0,
      stars_earned REAL NOT NULL DEFAULT 0,
      best_stars REAL NOT NULL DEFAULT 0,
      marks_earned INTEGER NOT NULL DEFAULT 0,
      synced INTEGER NOT NULL DEFAULT 0,
      last_played_at TEXT NOT NULL,
      UNIQUE(profile_id, game_type, level),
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

    CREATE TABLE IF NOT EXISTS english_question_progress (
      id TEXT PRIMARY KEY NOT NULL,
      profile_id TEXT NOT NULL,
      game_type TEXT NOT NULL,
      question_key TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      UNIQUE(profile_id, game_type, question_key),
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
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

  // Safe table migration: expand game_sessions CHECK constraint from <= 5 to <= 100 if needed
  try {
    const schemaRow = await db.getFirstAsync<{ sql: string }>(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'game_sessions'"
    );
    if (schemaRow?.sql && schemaRow.sql.includes('level <= 5')) {
      await db.execAsync(`
        PRAGMA foreign_keys = OFF;
        BEGIN TRANSACTION;
        CREATE TABLE game_sessions_new (
          id TEXT PRIMARY KEY NOT NULL,
          profile_id TEXT NOT NULL,
          operation TEXT NOT NULL,
          level INTEGER NOT NULL CHECK(level >= 1 AND level <= 100),
          timer_enabled INTEGER NOT NULL,
          total_questions INTEGER NOT NULL,
          correct_count INTEGER NOT NULL,
          wrong_count INTEGER NOT NULL,
          not_given_count INTEGER NOT NULL,
          marks_earned INTEGER NOT NULL,
          played_at TEXT NOT NULL,
          FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        );
        INSERT INTO game_sessions_new SELECT * FROM game_sessions;
        DROP TABLE game_sessions;
        ALTER TABLE game_sessions_new RENAME TO game_sessions;
        COMMIT;
        PRAGMA foreign_keys = ON;
      `);
    }
  } catch {
    // Ignore if already migrated
  }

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
  await seedDefaultMathLevelConfigs(db);
  await ensureDefaultProfile(db);
}

async function seedDefaultMathLevelConfigs(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM math_level_configs'
  );
  if (row && row.count > 0) return;

  const now = new Date().toISOString();
  for (const cfg of DEFAULT_MATH_LEVEL_CONFIGS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO math_level_configs (id, game_type, start_level, end_level, version, payload_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cfg.id, cfg.gameType, cfg.startLevel, cfg.endLevel, cfg.version || 1, JSON.stringify(cfg), now]
    );
  }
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
  level: number;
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

export async function getAllVocabularyWords(
  preferredStandard?: StandardNumber
): Promise<VocabularyWordPayload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    standard: number;
    source: LessonSource;
    version: number;
    payload_json: string;
  }>(
    preferredStandard
      ? `SELECT standard, source, version, payload_json
         FROM vocabulary_words
         ORDER BY CASE WHEN standard = ? THEN 0 ELSE 1 END, standard ASC, slug ASC`
      : `SELECT standard, source, version, payload_json
         FROM vocabulary_words
         ORDER BY standard ASC, slug ASC`,
    preferredStandard ? [preferredStandard] : []
  );
  return rows.map((r) => ({
    ...(JSON.parse(r.payload_json) as VocabularyWordPayload),
    source: r.source,
    version: r.version,
  }));
}

export async function getVocabularyForStandard(
  standard: StandardNumber,
  limit = 500
): Promise<VocabularyWordPayload[]> {
  const all = await getAllVocabularyWords(standard);
  return all.slice(0, limit);
}

export interface LearnedVocabEntry {
  word_slug: string;
  learned_date: string;
  learned_at: string;
}

export async function getLearnedVocabEntries(profileId: string): Promise<LearnedVocabEntry[]> {
  const db = await getDatabase();
  return db.getAllAsync<LearnedVocabEntry>(
    `SELECT word_slug, MAX(learned_date) AS learned_date, MAX(learned_at) AS learned_at
     FROM daily_vocab_progress
     WHERE profile_id = ?
     GROUP BY word_slug
     ORDER BY learned_at DESC`,
    [profileId]
  );
}

export async function getAllLearnedVocabSlugs(profileId: string): Promise<string[]> {
  const entries = await getLearnedVocabEntries(profileId);
  return entries.map((e) => e.word_slug);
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

export async function getBackgroundMusicEnabledDb(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_settings WHERE key = 'background_music_enabled'"
  );
  return row ? row.value !== '0' : true;
}

export async function setBackgroundMusicEnabledDb(enabled: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES ('background_music_enabled', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [enabled ? '1' : '0']
  );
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

export async function replaceAllCloudVocabulary(
  words: VocabularyWordPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM vocabulary_words WHERE source = 'CLOUD_OTA'");
    if (words.length === 0) return;
    const stmt = await db.prepareAsync(
      `INSERT INTO vocabulary_words (slug, standard, source, version, payload_json)
       VALUES (?, ?, 'CLOUD_OTA', ?, ?)
       ON CONFLICT(slug) DO UPDATE SET
         standard = excluded.standard,
         source = 'CLOUD_OTA',
         version = excluded.version,
         payload_json = excluded.payload_json`
    );
    try {
      for (const w of words) {
        await stmt.executeAsync([
          w.slug,
          w.standard,
          w.version ?? 1,
          JSON.stringify({ ...w, source: 'CLOUD_OTA' }),
        ]);
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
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

export async function replaceAllCloudEnglishGames(
  items: EnglishGameQuestionPayload[]
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM cloud_english_games');
    if (items.length === 0) return;
    const stmt = await db.prepareAsync(
      `INSERT INTO cloud_english_games (id, standard, level, game_type, payload_json)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         standard = excluded.standard,
         level = excluded.level,
         game_type = excluded.game_type,
         payload_json = excluded.payload_json`
    );
    try {
      for (const item of items) {
        await stmt.executeAsync([
          item.id,
          item.standard,
          item.level,
          item.gameType,
          JSON.stringify({ ...item, source: 'CLOUD_OTA' }),
        ]);
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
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

export async function getCloudEnglishGamesForGame(
  gameType: EnglishGameType,
  preferredStandard?: StandardNumber
): Promise<EnglishGameQuestionPayload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ payload_json: string }>(
    preferredStandard
      ? `SELECT payload_json FROM cloud_english_games
         WHERE game_type = ?
         ORDER BY CASE WHEN standard = ? THEN 0 ELSE 1 END, standard ASC, level ASC, id ASC`
      : `SELECT payload_json FROM cloud_english_games
         WHERE game_type = ?
         ORDER BY standard ASC, level ASC, id ASC`,
    preferredStandard ? [gameType, preferredStandard] : [gameType]
  );
  return rows.map((r) => JSON.parse(r.payload_json) as EnglishGameQuestionPayload);
}

export async function getCompletedEnglishQuestionKeys(
  profileId: string,
  gameType: EnglishGameType
): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ question_key: string }>(
    'SELECT question_key FROM english_question_progress WHERE profile_id = ? AND game_type = ?',
    [profileId, gameType]
  );
  return rows.map((r) => r.question_key);
}

export async function markEnglishQuestionsCompleted(
  profileId: string,
  gameType: EnglishGameType,
  questionKeys: string[]
): Promise<void> {
  if (questionKeys.length === 0) return;
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const stmt = await db.prepareAsync(
      `INSERT INTO english_question_progress (id, profile_id, game_type, question_key, completed_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(profile_id, game_type, question_key) DO UPDATE SET
         completed_at = excluded.completed_at`
    );
    try {
      for (const key of questionKeys) {
        const id = `eqp_${profileId}_${gameType}_${key}`.slice(0, 120);
        await stmt.executeAsync([id, profileId, gameType, key, now]);
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
}

export async function getEnglishGameProgressSummary(
  profileId: string
): Promise<Record<EnglishGameType, { completed: number; totalDb: number }>> {
  const db = await getDatabase();
  const [totalRows, doneRows] = await Promise.all([
    db.getAllAsync<{ game_type: EnglishGameType; cnt: number }>(
      'SELECT game_type, COUNT(*) as cnt FROM cloud_english_games GROUP BY game_type'
    ),
    db.getAllAsync<{ game_type: EnglishGameType; cnt: number }>(
      'SELECT game_type, COUNT(*) as cnt FROM english_question_progress WHERE profile_id = ? GROUP BY game_type',
      [profileId]
    ),
  ]);

  const summary: Record<EnglishGameType, { completed: number; totalDb: number }> = {
    MISSING_WORD: { completed: 0, totalDb: 0 },
    SPELLING_MASTER: { completed: 0, totalDb: 0 },
    MEANING_MATCH: { completed: 0, totalDb: 0 },
    IMAGE_GUESS: { completed: 0, totalDb: 0 },
  };
  for (const r of totalRows) {
    if (summary[r.game_type]) summary[r.game_type].totalDb = Number(r.cnt) || 0;
  }
  for (const r of doneRows) {
    if (summary[r.game_type]) summary[r.game_type].completed = Number(r.cnt) || 0;
  }
  return summary;
}

// ============================================================================
// MATH 100-LEVEL CONFIGS (OFFLINE CACHE) & LEVEL ACHIEVEMENTS
// ============================================================================

export async function getMathLevelConfigsDb(
  gameType?: MathGameType
): Promise<MathLevelConfigPayload[]> {
  const db = await getDatabase();
  const rows = gameType
    ? await db.getAllAsync<{ payload_json: string }>(
        'SELECT payload_json FROM math_level_configs WHERE game_type = ? ORDER BY start_level ASC, end_level ASC',
        [gameType]
      )
    : await db.getAllAsync<{ payload_json: string }>(
        'SELECT payload_json FROM math_level_configs ORDER BY game_type ASC, start_level ASC, end_level ASC'
      );
  if (rows.length === 0) {
    return gameType
      ? DEFAULT_MATH_LEVEL_CONFIGS.filter((c) => c.gameType === gameType)
      : DEFAULT_MATH_LEVEL_CONFIGS;
  }
  return rows.map((r) => JSON.parse(r.payload_json) as MathLevelConfigPayload);
}

export async function replaceCloudMathLevelConfigs(
  configs: MathLevelConfigPayload[]
): Promise<void> {
  if (!Array.isArray(configs) || configs.length === 0) return;
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM math_level_configs');
    for (const cfg of configs) {
      await db.runAsync(
        `INSERT INTO math_level_configs (id, game_type, start_level, end_level, version, payload_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          cfg.id,
          cfg.gameType,
          cfg.startLevel,
          cfg.endLevel,
          cfg.version || 1,
          JSON.stringify(cfg),
          now,
        ]
      );
    }
  });
}

export async function recordMathLevelAchievement(input: {
  profileId: string;
  gameType: MathGameType;
  level: number;
  questionsAttempted: number;
  correctCount: number;
  wrongCount: number;
  notGivenCount: number;
  marksEarned: number;
  passAccuracyPct?: number;
}): Promise<MathLevelProgressRecord> {
  const db = await getDatabase();
  const accuracyPct =
    input.questionsAttempted > 0
      ? Math.round((input.correctCount / input.questionsAttempted) * 100)
      : 0;
  const { completed, starsEarned } = calculateLevelStars(
    accuracyPct,
    input.passAccuracyPct ?? 40
  );
  const now = new Date().toISOString();

  const existing = await db.getFirstAsync<MathLevelProgressRecord>(
    'SELECT * FROM math_level_progress WHERE profile_id = ? AND game_type = ? AND level = ?',
    [input.profileId, input.gameType, input.level]
  );

  const nextCompleted = existing?.completed || completed ? 1 : 0;
  const nextAttempts = (existing?.attempts_count ?? 0) + 1;
  const bestAccuracy = Math.max(existing?.best_accuracy_pct ?? 0, accuracyPct);
  const bestStars = Math.max(existing?.best_stars ?? 0, starsEarned);
  const id = existing?.id || `mlp_${input.profileId}_${input.gameType}_${input.level}`;

  await db.runAsync(
    `INSERT INTO math_level_progress (
       id, profile_id, game_type, level, completed, attempts_count,
       questions_attempted, correct_count, wrong_count, not_given_count,
       accuracy_pct, best_accuracy_pct, stars_earned, best_stars,
       marks_earned, synced, last_played_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
     ON CONFLICT(profile_id, game_type, level) DO UPDATE SET
       completed = excluded.completed,
       attempts_count = excluded.attempts_count,
       questions_attempted = excluded.questions_attempted,
       correct_count = excluded.correct_count,
       wrong_count = excluded.wrong_count,
       not_given_count = excluded.not_given_count,
       accuracy_pct = excluded.accuracy_pct,
       best_accuracy_pct = excluded.best_accuracy_pct,
       stars_earned = excluded.stars_earned,
       best_stars = excluded.best_stars,
       marks_earned = excluded.marks_earned,
       synced = 0,
       last_played_at = excluded.last_played_at`,
    [
      id,
      input.profileId,
      input.gameType,
      input.level,
      nextCompleted,
      nextAttempts,
      input.questionsAttempted,
      input.correctCount,
      input.wrongCount,
      input.notGivenCount,
      accuracyPct,
      bestAccuracy,
      starsEarned,
      bestStars,
      input.marksEarned,
      now,
    ]
  );

  const saved = await db.getFirstAsync<MathLevelProgressRecord>(
    'SELECT * FROM math_level_progress WHERE profile_id = ? AND game_type = ? AND level = ?',
    [input.profileId, input.gameType, input.level]
  );
  if (!saved) throw new Error('Failed to save level progress');
  return saved;
}

export async function getMathLevelProgressForProfile(
  profileId: string,
  gameType?: MathGameType
): Promise<MathLevelProgressRecord[]> {
  const db = await getDatabase();
  if (gameType) {
    return db.getAllAsync<MathLevelProgressRecord>(
      'SELECT * FROM math_level_progress WHERE profile_id = ? AND game_type = ? ORDER BY level ASC',
      [profileId, gameType]
    );
  }
  return db.getAllAsync<MathLevelProgressRecord>(
    'SELECT * FROM math_level_progress WHERE profile_id = ? ORDER BY game_type ASC, level ASC',
    [profileId]
  );
}

export async function getUnsyncedMathLevelProgress(
  profileId: string
): Promise<MathLevelProgressRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<MathLevelProgressRecord>(
    'SELECT * FROM math_level_progress WHERE profile_id = ? AND synced = 0 ORDER BY last_played_at ASC',
    [profileId]
  );
}

export async function markMathLevelProgressSynced(
  profileId: string,
  records: { gameType: MathGameType; level: number }[]
): Promise<void> {
  if (records.length === 0) return;
  const db = await getDatabase();
  for (const r of records) {
    await db.runAsync(
      'UPDATE math_level_progress SET synced = 1 WHERE profile_id = ? AND game_type = ? AND level = ?',
      [profileId, r.gameType, r.level]
    );
  }
}
