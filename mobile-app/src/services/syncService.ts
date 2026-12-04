import type {
  EnglishSyncResponse,
  MathLevelConfigPayload,
  MathLevelConfigsSyncResponse,
  ScoreSyncPayload,
  ScoreSyncResponse,
  StandardNumber,
  StudentLevelProgressPayload,
  StudySyncResponse,
} from '../../shared/contracts';
import {
  getApiBaseUrlDb,
  getUnsyncedMathLevelProgress,
  markMathLevelProgressSynced,
  markProfileSynced,
  replaceCloudEnglishGamesForStandard,
  replaceCloudEnglishLessonsForStandard,
  replaceCloudMathLevelConfigs,
  replaceCloudStudyLessonsForStandard,
  replaceCloudVocabularyForStandard,
  type ProfileRecord,
} from '../db/database';

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 5000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Syncs published Math Study Lessons for a standard from admin-web MongoDB.
 * Replaces CLOUD_OTA rows for that standard so additions, edits, and deletions reflect immediately.
 */
export async function syncStudyLessonsInBackground(standard: StandardNumber): Promise<boolean> {
  try {
    const baseUrl = await getApiBaseUrlDb();
    const res = await fetchWithTimeout(
      `${baseUrl}/api/v1/study?standard=${standard}&sinceVersion=0`
    );
    if (!res.ok) return false;
    const data = (await res.json()) as StudySyncResponse;
    if (!data.ok || !Array.isArray(data.lessons)) return false;
    await replaceCloudStudyLessonsForStandard(standard, data.lessons);
    return true;
  } catch {
    return false;
  }
}

/**
 * Syncs student profile, total marks, study points, and games played to admin-web MongoDB.
 * Set force=true on profile creation/edits/lesson completion so profiles always appear in Admin.
 */
export async function syncScoreDeltaInBackground(
  profile: ProfileRecord,
  force = false
): Promise<ScoreSyncResponse | null> {
  if (!force && profile.total_marks <= profile.last_synced_marks) {
    return null;
  }

  try {
    const baseUrl = await getApiBaseUrlDb();
    const payload: ScoreSyncPayload = {
      deviceUserId: profile.id,
      name: profile.name,
      avatar: profile.avatar,
      standard: profile.standard,
      totalMarks: profile.total_marks,
      studyPoints: profile.study_points,
      gamesPlayed: profile.games_played,
    };

    const res = await fetchWithTimeout(`${baseUrl}/api/v1/scores/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as ScoreSyncResponse;
    if (data.ok) {
      await markProfileSynced(profile.id, profile.total_marks);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Syncs published English Lessons, Vocabulary, and English Game Questions from admin-web MongoDB.
 */
export async function syncEnglishDataInBackground(standard: StandardNumber): Promise<boolean> {
  try {
    const baseUrl = await getApiBaseUrlDb();
    const res = await fetchWithTimeout(
      `${baseUrl}/api/v1/english/sync?standard=${standard}`
    );
    if (!res.ok) return false;
    const data = (await res.json()) as EnglishSyncResponse;
    if (!data.ok) return false;

    await Promise.all([
      replaceCloudEnglishLessonsForStandard(
        standard,
        Array.isArray(data.lessons) ? data.lessons : []
      ),
      replaceCloudVocabularyForStandard(
        standard,
        Array.isArray(data.vocabulary) ? data.vocabulary : []
      ),
      replaceCloudEnglishGamesForStandard(
        standard,
        Array.isArray(data.gameQuestions) ? data.gameQuestions : []
      ),
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Fetches latest published 100-level math configurations from Admin Dashboard backend.
 * When offline or unreachable, returns null so local SQLite cached rules keep working.
 */
export async function syncMathLevelConfigsInBackground(): Promise<
  MathLevelConfigPayload[] | null
> {
  try {
    const baseUrl = await getApiBaseUrlDb();
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/math/configs`, {}, 3000);
    if (!res.ok) return null;
    const data = (await res.json()) as MathLevelConfigsSyncResponse;
    if (!data.ok || !Array.isArray(data.configs) || data.configs.length === 0) {
      return null;
    }
    await replaceCloudMathLevelConfigs(data.configs);
    return data.configs;
  } catch {
    return null;
  }
}

/**
 * Syncs unsynced student per-game, per-level star achievements to MongoDB.
 */
export async function syncMathLevelProgressInBackground(
  profile: ProfileRecord
): Promise<boolean> {
  try {
    const pending = await getUnsyncedMathLevelProgress(profile.id);
    if (pending.length === 0) return true;

    const baseUrl = await getApiBaseUrlDb();
    const items: StudentLevelProgressPayload[] = pending.map((row) => ({
      deviceUserId: profile.id,
      studentName: profile.name,
      standard: profile.standard,
      gameType: row.game_type,
      level: row.level,
      completed: Boolean(row.completed),
      attemptsCount: row.attempts_count,
      questionsAttempted: row.questions_attempted,
      correctCount: row.correct_count,
      wrongCount: row.wrong_count,
      notGivenCount: row.not_given_count,
      accuracyPct: row.accuracy_pct,
      bestAccuracyPct: row.best_accuracy_pct,
      starsEarned: row.stars_earned,
      bestStars: row.best_stars,
      marksEarned: row.marks_earned,
      lastPlayedAt: row.last_played_at,
    }));

    const res = await fetchWithTimeout(`${baseUrl}/api/v1/math/progress/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { ok?: boolean };
    if (!json.ok) return false;

    await markMathLevelProgressSynced(
      profile.id,
      pending.map((p) => ({ gameType: p.game_type, level: p.level }))
    );
    return true;
  } catch {
    return false;
  }
}
