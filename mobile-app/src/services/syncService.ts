import type {
  EnglishSyncResponse,
  ScoreSyncPayload,
  ScoreSyncResponse,
  StandardNumber,
  StudySyncResponse,
} from '../../shared/contracts';
import {
  getApiBaseUrlDb,
  markProfileSynced,
  replaceCloudEnglishGamesForStandard,
  replaceCloudEnglishLessonsForStandard,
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
