import { create } from 'zustand';
import type {
  DifficultyLevel,
  EnglishGameType,
  EnglishLessonPayload,
  LanguageCode,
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
import { DEFAULT_MATH_LEVEL_CONFIGS } from '../../shared/mathLevelPresets';
import {
  completeStudyLesson,
  createProfile,
  deleteProfileDb,
  getActiveProfileIdDb,
  getAllProfiles,
  getAllVocabularyWords,
  getApiBaseUrlDb,
  getBackgroundMusicEnabledDb,
  getCompletedLessonSlugs,
  getEnglishLessonsForStandard,
  getGlobalLanguage,
  getLearnedVocabEntries,
  getLearnedVocabSlugsToday,
  getLessonsForStandard,
  getLocalDateKey,
  getLocalWeekKey,
  getMathLevelConfigsDb,
  getMathLevelProgressForProfile,
  getReminderSettings,
  markDailyMathSolvedDb,
  markVocabWordLearned,
  recordActivityHistory,
  recordEnglishGameSession,
  recordGameSession,
  recordMathLevelAchievement,
  setActiveProfileIdDb,
  setApiBaseUrlDb,
  setBackgroundMusicEnabledDb,
  setGlobalLanguageDb,
  setReminderSettingsDb,
  updateProfileDailyTarget,
  updateProfileDetails,
  updateProfileStandard,
  type LearnedVocabEntry,
  type MathLevelProgressRecord,
  type ProfileRecord,
} from '../db/database';
import i18n from '../i18n';
import { syncReminderNotifications } from '../services/notificationService';
import {
  syncEnglishDataInBackground,
  syncMathLevelConfigsInBackground,
  syncMathLevelProgressInBackground,
  syncScoreDeltaInBackground,
  syncStudyLessonsInBackground,
} from '../services/syncService';

function computeMathDoneForFrequency(
  profile: ProfileRecord,
  frequency: ReminderFrequency
): boolean {
  return frequency === 'WEEKLY'
    ? profile.last_math_weekly_key === getLocalWeekKey()
    : profile.last_math_daily_date === getLocalDateKey();
}

function triggerReminderSync(
  profile: ProfileRecord | null,
  opts: {
    frequency: ReminderFrequency;
    subject: ReminderSubject;
    learnedVocabToday: string[];
    language: LanguageCode;
  }
): void {
  if (!profile) {
    void syncReminderNotifications({
      studentName: 'Student',
      frequency: 'OFF',
      subject: opts.subject,
      mathDone: true,
      englishDone: true,
      standard: 1,
      pendingWords: 0,
      dailyWordTarget: 5,
      language: opts.language,
    });
    return;
  }
  const mathDone = computeMathDoneForFrequency(profile, opts.frequency);
  const dailyWordTarget = profile.daily_word_target || 5;
  const pendingWords = Math.max(0, dailyWordTarget - opts.learnedVocabToday.length);
  void syncReminderNotifications({
    studentName: profile.name,
    frequency: opts.frequency,
    subject: opts.subject,
    mathDone,
    englishDone: pendingWords === 0,
    standard: profile.standard,
    pendingWords,
    dailyWordTarget,
    language: opts.language,
  });
}

interface AppState {
  isReady: boolean;
  isLoadingLessons: boolean;
  isSyncingLessons: boolean;
  isLoadingEnglishData: boolean;
  isSyncingEnglishData: boolean;
  isSyncingMathConfigs: boolean;
  profiles: ProfileRecord[];
  activeProfile: ProfileRecord | null;
  globalLanguage: LanguageCode;
  activeSubject: SubjectType;
  lessons: StudyLessonPayload[];
  mathLevelConfigs: MathLevelConfigPayload[];
  mathLevelProgress: MathLevelProgressRecord[];
  englishLessons: EnglishLessonPayload[];
  dailyVocabWords: VocabularyWordPayload[];
  learnedVocabToday: string[];
  learnedVocabAllSlugs: string[];
  learnedVocabEntries: LearnedVocabEntry[];
  completedSlugs: string[];
  cloudRank: { rank: number; totalInStandard: number } | null;
  soundEffectsEnabled: boolean;
  backgroundMusicEnabled: boolean;
  speechEnabled: boolean;
  reminderFrequency: ReminderFrequency;
  reminderSubject: ReminderSubject;
  dailyMathDone: boolean;
  apiBaseUrl: string;

  initialize: () => Promise<void>;
  setApiBaseUrl: (url: string) => Promise<void>;
  syncAllNow: () => Promise<boolean>;
  setActiveSubject: (subject: SubjectType) => void;
  setReminderConfig: (frequency: ReminderFrequency, subject: ReminderSubject) => Promise<void>;
  completeDailyMath: () => Promise<void>;
  switchProfile: (profileId: string) => Promise<void>;
  addProfile: (name: string, avatar: string, standard: StandardNumber) => Promise<void>;
  editProfile: (profileId: string, name: string, avatar: string, standard: StandardNumber) => Promise<void>;
  deleteProfile: (profileId: string) => Promise<void>;
  setGlobalLanguage: (language: LanguageCode) => Promise<void>;
  setDailyWordTarget: (target: number) => Promise<void>;
  setSoundEffectsEnabled: (enabled: boolean) => void;
  setBackgroundMusicEnabled: (enabled: boolean) => Promise<void>;
  setSpeechEnabled: (enabled: boolean) => void;
  changeStandard: (standard: StandardNumber) => Promise<void>;
  loadLessons: (standard?: StandardNumber) => Promise<void>;
  loadMathLevelConfigs: () => Promise<void>;
  loadEnglishData: (standard?: StandardNumber) => Promise<void>;
  finishGameRound: (params: {
    operation: OperationType;
    level: DifficultyLevel;
    timerEnabled: boolean;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    notGivenCount: number;
    marksEarned: number;
  }) => Promise<void>;
  finishMathLevelRound: (params: {
    gameType: MathGameType;
    level: number;
    timerEnabled: boolean;
    totalQuestions: number;
    correctCount: number;
    wrongCount: number;
    notGivenCount: number;
    marksEarned: number;
    passAccuracyPct?: number;
  }) => Promise<{
    completed: boolean;
    starsEarned: 0 | StarRating;
    bestStars: 0 | StarRating;
    accuracyPct: number;
  } | null>;
  finishStudyLesson: (slug: string, points: number, title?: string) => Promise<boolean>;
  finishEnglishLesson: (slug: string, title: string, standard: StandardNumber, points: number) => Promise<boolean>;
  learnVocabWord: (slug: string, word: string, standard: StandardNumber) => Promise<boolean>;
  finishEnglishGameRound: (params: {
    gameType: EnglishGameType;
    standard: StandardNumber;
    level: number;
    totalQuestions: number;
    correctCount: number;
    notGivenCount: number;
    marksEarned: number;
  }) => Promise<void>;
}

let latestMathLoadId = 0;
let latestEnglishLoadId = 0;

export const useAppStore = create<AppState>((set, get) => ({
  isReady: false,
  isLoadingLessons: false,
  isSyncingLessons: false,
  isLoadingEnglishData: false,
  isSyncingEnglishData: false,
  isSyncingMathConfigs: false,
  profiles: [],
  activeProfile: null,
  globalLanguage: 'en',
  activeSubject: 'MATH',
  lessons: [],
  mathLevelConfigs: DEFAULT_MATH_LEVEL_CONFIGS,
  mathLevelProgress: [],
  englishLessons: [],
  dailyVocabWords: [],
  learnedVocabToday: [],
  learnedVocabAllSlugs: [],
  learnedVocabEntries: [],
  completedSlugs: [],
  cloudRank: null,
  soundEffectsEnabled: true,
  backgroundMusicEnabled: true,
  speechEnabled: true,
  reminderFrequency: 'DAILY',
  reminderSubject: 'BOTH',
  dailyMathDone: false,
  apiBaseUrl: 'http://localhost:3000',

  setActiveSubject: (subject: SubjectType) => set({ activeSubject: subject }),
  setSoundEffectsEnabled: (enabled: boolean) => set({ soundEffectsEnabled: enabled }),
  setBackgroundMusicEnabled: async (enabled: boolean) => {
    set({ backgroundMusicEnabled: enabled });
    await setBackgroundMusicEnabledDb(enabled);
  },
  setSpeechEnabled: (enabled: boolean) => set({ speechEnabled: enabled }),

  setReminderConfig: async (frequency: ReminderFrequency, subject: ReminderSubject) => {
    await setReminderSettingsDb(frequency, subject);
    const active = get().activeProfile;
    const mathDone = active ? computeMathDoneForFrequency(active, frequency) : false;
    set({ reminderFrequency: frequency, reminderSubject: subject, dailyMathDone: mathDone });
    if (active) {
      triggerReminderSync(active, {
        frequency,
        subject,
        learnedVocabToday: get().learnedVocabToday,
        language: get().globalLanguage,
      });
    }
  },

  completeDailyMath: async () => {
    const active = get().activeProfile;
    if (!active) return;
    await markDailyMathSolvedDb(active.id);
    const profiles = await getAllProfiles();
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    set({ profiles, activeProfile: updated, dailyMathDone: true });
    triggerReminderSync(updated, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday: get().learnedVocabToday,
      language: get().globalLanguage,
    });
  },

  initialize: async () => {
    const [
      profiles,
      savedActiveId,
      globalLanguage,
      reminder,
      apiBaseUrl,
      backgroundMusicEnabled,
    ] = await Promise.all([
      getAllProfiles(),
      getActiveProfileIdDb(),
      getGlobalLanguage(),
      getReminderSettings(),
      getApiBaseUrlDb(),
      getBackgroundMusicEnabledDb(),
    ]);
    await i18n.changeLanguage(globalLanguage);
    set({ apiBaseUrl, backgroundMusicEnabled });
    const active =
      (savedActiveId ? profiles.find((p) => p.id === savedActiveId) : undefined) ??
      profiles[0] ??
      null;
    if (active && active.id !== savedActiveId) {
      await setActiveProfileIdDb(active.id);
    }
    if (active) {
      const [
        lessons,
        englishLessons,
        dailyVocabWords,
        learnedVocabToday,
        learnedVocabEntries,
        completedSlugs,
        mathLevelConfigs,
        mathLevelProgress,
      ] = await Promise.all([
        getLessonsForStandard(active.standard),
        getEnglishLessonsForStandard(active.standard),
        getAllVocabularyWords(active.standard),
        getLearnedVocabSlugsToday(active.id),
        getLearnedVocabEntries(active.id),
        getCompletedLessonSlugs(active.id),
        getMathLevelConfigsDb(),
        getMathLevelProgressForProfile(active.id),
      ]);
      const learnedVocabAllSlugs = learnedVocabEntries.map((e) => e.word_slug);
      const isDailyMathDone = computeMathDoneForFrequency(active, reminder.frequency);
      set({
        isReady: true,
        profiles,
        activeProfile: active,
        globalLanguage,
        lessons,
        mathLevelConfigs,
        mathLevelProgress,
        englishLessons,
        dailyVocabWords,
        learnedVocabToday,
        learnedVocabAllSlugs,
        learnedVocabEntries,
        completedSlugs,
        reminderFrequency: reminder.frequency,
        reminderSubject: reminder.subject,
        dailyMathDone: isDailyMathDone,
      });
      triggerReminderSync(active, {
        frequency: reminder.frequency,
        subject: reminder.subject,
        learnedVocabToday,
        language: globalLanguage,
      });
      // Fire-and-forget background OTA checks + profile sync
      syncScoreDeltaInBackground(active, true).then((res) => {
        if (res) {
          set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
        }
      });
      syncMathLevelConfigsInBackground().then((freshConfigs) => {
        if (freshConfigs) set({ mathLevelConfigs: freshConfigs });
      });
      void syncMathLevelProgressInBackground(active);
      syncStudyLessonsInBackground(active.standard).then(async (ok) => {
        if (ok) {
          const updated = await getLessonsForStandard(active.standard);
          set({ lessons: updated });
        }
      });
      syncEnglishDataInBackground(active.standard).then(async (ok) => {
        if (ok) {
          const [engL, voc] = await Promise.all([
            getEnglishLessonsForStandard(active.standard),
            getAllVocabularyWords(active.standard),
          ]);
          set({ englishLessons: engL, dailyVocabWords: voc });
        }
      });
    } else {
      set({ isReady: true, profiles: [], activeProfile: null, globalLanguage });
    }
  },

  setApiBaseUrl: async (url: string) => {
    const cleaned = await setApiBaseUrlDb(url);
    set({ apiBaseUrl: cleaned });
  },

  syncAllNow: async () => {
    const active = get().activeProfile;
    const std = active?.standard ?? 5;
    const [mathOk, engOk, freshConfigs] = await Promise.all([
      syncStudyLessonsInBackground(std),
      syncEnglishDataInBackground(std),
      syncMathLevelConfigsInBackground(),
    ]);
    if (active) {
      const [rank] = await Promise.all([
        syncScoreDeltaInBackground(active, true),
        syncMathLevelProgressInBackground(active),
      ]);
      if (rank) {
        set({ cloudRank: { rank: rank.rank, totalInStandard: rank.totalInStandard } });
      }
    }
    const [lessons, englishLessons, dailyVocabWords, mathLevelConfigs] = await Promise.all([
      getLessonsForStandard(std),
      getEnglishLessonsForStandard(std),
      getAllVocabularyWords(std),
      getMathLevelConfigsDb(),
    ]);
    set({
      lessons,
      englishLessons,
      dailyVocabWords,
      mathLevelConfigs: freshConfigs ?? mathLevelConfigs,
    });
    return mathOk || engOk || Boolean(freshConfigs);
  },

  switchProfile: async (profileId: string) => {
    const profiles = await getAllProfiles();
    const target = profiles.find((p) => p.id === profileId) ?? profiles[0] ?? null;
    if (!target) return;
    await setActiveProfileIdDb(target.id);
    const [
      lessons,
      englishLessons,
      dailyVocabWords,
      learnedVocabToday,
      learnedVocabEntries,
      completedSlugs,
      mathLevelProgress,
    ] = await Promise.all([
      getLessonsForStandard(target.standard),
      getEnglishLessonsForStandard(target.standard),
      getAllVocabularyWords(target.standard),
      getLearnedVocabSlugsToday(target.id),
      getLearnedVocabEntries(target.id),
      getCompletedLessonSlugs(target.id),
      getMathLevelProgressForProfile(target.id),
    ]);
    const learnedVocabAllSlugs = learnedVocabEntries.map((e) => e.word_slug);
    const dailyMathDone = computeMathDoneForFrequency(target, get().reminderFrequency);
    set({
      profiles,
      activeProfile: target,
      lessons,
      mathLevelProgress,
      englishLessons,
      dailyVocabWords,
      learnedVocabToday,
      learnedVocabAllSlugs,
      learnedVocabEntries,
      completedSlugs,
      dailyMathDone,
      cloudRank: null,
    });
    triggerReminderSync(target, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday,
      language: get().globalLanguage,
    });
  },

  addProfile: async (name: string, avatar: string, standard: StandardNumber) => {
    const created = await createProfile({
      name,
      avatar,
      standard,
      language: get().globalLanguage,
    });
    await setActiveProfileIdDb(created.id);
    const profiles = await getAllProfiles();
    const [lessons, englishLessons, dailyVocabWords, completedSlugs] = await Promise.all([
      getLessonsForStandard(created.standard),
      getEnglishLessonsForStandard(created.standard),
      getAllVocabularyWords(created.standard),
      getCompletedLessonSlugs(created.id),
    ]);
    set({
      profiles,
      activeProfile: created,
      lessons,
      englishLessons,
      dailyVocabWords,
      learnedVocabToday: [],
      learnedVocabAllSlugs: [],
      learnedVocabEntries: [],
      completedSlugs,
      mathLevelProgress: [],
      dailyMathDone: false,
      cloudRank: null,
    });
    triggerReminderSync(created, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday: [],
      language: get().globalLanguage,
    });
    void syncScoreDeltaInBackground(created, true).then((res) => {
      if (res) set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
    });
  },

  editProfile: async (
    profileId: string,
    name: string,
    avatar: string,
    standard: StandardNumber
  ) => {
    await updateProfileDetails(profileId, { name, avatar, standard });
    const profiles = await getAllProfiles();
    const active = get().activeProfile;
    const updatedActive =
      active && active.id === profileId
        ? profiles.find((p) => p.id === profileId) ?? active
        : active;
    const lessons = updatedActive
      ? await getLessonsForStandard(updatedActive.standard)
      : get().lessons;
    set({ profiles, activeProfile: updatedActive, lessons });
    if (updatedActive) {
      triggerReminderSync(updatedActive, {
        frequency: get().reminderFrequency,
        subject: get().reminderSubject,
        learnedVocabToday: get().learnedVocabToday,
        language: get().globalLanguage,
      });
      void syncScoreDeltaInBackground(updatedActive, true).then((res) => {
        if (res) set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
      });
    }
  },

  deleteProfile: async (profileId: string) => {
    await deleteProfileDb(profileId);
    const profiles = await getAllProfiles();
    const currentActive = get().activeProfile;
    const nextActive =
      currentActive && currentActive.id !== profileId
        ? profiles.find((p) => p.id === currentActive.id) ?? profiles[0] ?? null
        : profiles[0] ?? null;

    if (!nextActive) {
      await setActiveProfileIdDb(null);
      set({
        profiles: [],
        activeProfile: null,
        lessons: [],
        englishLessons: [],
        dailyVocabWords: [],
        learnedVocabToday: [],
        learnedVocabAllSlugs: [],
        learnedVocabEntries: [],
        completedSlugs: [],
        dailyMathDone: false,
        cloudRank: null,
      });
      triggerReminderSync(null, {
        frequency: get().reminderFrequency,
        subject: get().reminderSubject,
        learnedVocabToday: [],
        language: get().globalLanguage,
      });
      return;
    }

    const [
      lessons,
      englishLessons,
      dailyVocabWords,
      learnedVocabToday,
      learnedVocabEntries,
      completedSlugs,
    ] = await Promise.all([
      getLessonsForStandard(nextActive.standard),
      getEnglishLessonsForStandard(nextActive.standard),
      getAllVocabularyWords(nextActive.standard),
      getLearnedVocabSlugsToday(nextActive.id),
      getLearnedVocabEntries(nextActive.id),
      getCompletedLessonSlugs(nextActive.id),
    ]);
    const learnedVocabAllSlugs = learnedVocabEntries.map((e) => e.word_slug);
    const dailyMathDone = computeMathDoneForFrequency(nextActive, get().reminderFrequency);
    await setActiveProfileIdDb(nextActive.id);
    set({
      profiles,
      activeProfile: nextActive,
      lessons,
      englishLessons,
      dailyVocabWords,
      learnedVocabToday,
      learnedVocabAllSlugs,
      learnedVocabEntries,
      completedSlugs,
      dailyMathDone,
      cloudRank: null,
    });
    triggerReminderSync(nextActive, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday,
      language: get().globalLanguage,
    });
  },

  setGlobalLanguage: async (language: LanguageCode) => {
    await setGlobalLanguageDb(language);
    await i18n.changeLanguage(language);
    set({ globalLanguage: language });
    triggerReminderSync(get().activeProfile, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday: get().learnedVocabToday,
      language,
    });
  },

  setDailyWordTarget: async (target: number) => {
    const active = get().activeProfile;
    if (!active) return;
    await updateProfileDailyTarget(active.id, target);
    const profiles = await getAllProfiles();
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    const dailyVocabWords = await getAllVocabularyWords(updated.standard);
    set({ profiles, activeProfile: updated, dailyVocabWords });
    triggerReminderSync(updated, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday: get().learnedVocabToday,
      language: get().globalLanguage,
    });
  },

  changeStandard: async (standard: StandardNumber) => {
    const active = get().activeProfile;
    if (!active) return;
    await updateProfileStandard(active.id, standard);
    const profiles = await getAllProfiles();
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    const lessons = await getLessonsForStandard(standard);
    set({ profiles, activeProfile: updated, lessons });
    triggerReminderSync(updated, {
      frequency: get().reminderFrequency,
      subject: get().reminderSubject,
      learnedVocabToday: get().learnedVocabToday,
      language: get().globalLanguage,
    });
    syncStudyLessonsInBackground(standard).then(async (ok) => {
      if (ok) {
        const refreshed = await getLessonsForStandard(standard);
        set({ lessons: refreshed });
      }
    });
    void syncScoreDeltaInBackground(updated, true);
  },

  loadLessons: async (standard?: StandardNumber) => {
    const reqId = ++latestMathLoadId;
    const targetStd = standard ?? get().activeProfile?.standard ?? 5;
    set({ isLoadingLessons: true, isSyncingLessons: true });
    try {
      const lessons = await getLessonsForStandard(targetStd);
      if (reqId === latestMathLoadId) {
        set({ lessons, isLoadingLessons: false });
      }
    } catch {
      if (reqId === latestMathLoadId) {
        set({ isLoadingLessons: false });
      }
    }
    syncStudyLessonsInBackground(targetStd)
      .then(async (ok) => {
        if (ok && reqId === latestMathLoadId) {
          const refreshed = await getLessonsForStandard(targetStd);
          if (reqId === latestMathLoadId) {
            set({ lessons: refreshed });
          }
        }
      })
      .finally(() => {
        if (reqId === latestMathLoadId) {
          set({ isSyncingLessons: false });
        }
      });
  },

  loadMathLevelConfigs: async () => {
    set({ isSyncingMathConfigs: true });
    try {
      const cached = await getMathLevelConfigsDb();
      set({ mathLevelConfigs: cached });
      const fresh = await syncMathLevelConfigsInBackground();
      if (fresh) {
        set({ mathLevelConfigs: fresh });
      }
    } finally {
      set({ isSyncingMathConfigs: false });
    }
  },

  loadEnglishData: async (standard?: StandardNumber) => {
    const reqId = ++latestEnglishLoadId;
    const active = get().activeProfile;
    const targetStd = standard ?? active?.standard ?? 5;
    set({ isLoadingEnglishData: true, isSyncingEnglishData: true });
    try {
      const [englishLessons, dailyVocabWords, learnedVocabToday, learnedVocabEntries] =
        await Promise.all([
          getEnglishLessonsForStandard(targetStd),
          getAllVocabularyWords(targetStd),
          active ? getLearnedVocabSlugsToday(active.id) : Promise.resolve([]),
          active ? getLearnedVocabEntries(active.id) : Promise.resolve([]),
        ]);
      const learnedVocabAllSlugs = learnedVocabEntries.map((e) => e.word_slug);
      if (reqId === latestEnglishLoadId) {
        set({
          englishLessons,
          dailyVocabWords,
          learnedVocabToday,
          learnedVocabAllSlugs,
          learnedVocabEntries,
          isLoadingEnglishData: false,
        });
      }
    } catch {
      if (reqId === latestEnglishLoadId) {
        set({ isLoadingEnglishData: false });
      }
    }
    syncEnglishDataInBackground(targetStd)
      .then(async (ok) => {
        if (ok && reqId === latestEnglishLoadId) {
          const [refreshedLessons, refreshedVocab] = await Promise.all([
            getEnglishLessonsForStandard(targetStd),
            getAllVocabularyWords(targetStd),
          ]);
          if (reqId === latestEnglishLoadId) {
            set({ englishLessons: refreshedLessons, dailyVocabWords: refreshedVocab });
          }
        }
      })
      .finally(() => {
        if (reqId === latestEnglishLoadId) {
          set({ isSyncingEnglishData: false });
        }
      });
  },

  finishGameRound: async (params) => {
    const active = get().activeProfile;
    if (!active) return;
    await recordGameSession({ profileId: active.id, ...params });
    const accuracyPct =
      params.totalQuestions > 0
        ? Math.round((params.correctCount / params.totalQuestions) * 100)
        : 0;
    await recordActivityHistory({
      profileId: active.id,
      subject: 'MATH',
      activityType: 'GAME',
      title: `${params.operation} (L${params.level})`,
      standard: active.standard,
      score: params.marksEarned,
      accuracyPct,
      notGivenCount: params.notGivenCount,
      pointsEarned: params.marksEarned,
    });
    const profiles = await getAllProfiles();
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    set({ profiles, activeProfile: updated });

    // Background delta score sync
    syncScoreDeltaInBackground(updated).then((res) => {
      if (res) {
        set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
      }
    });
  },

  finishMathLevelRound: async (params) => {
    const active = get().activeProfile;
    if (!active) return null;

    await recordGameSession({
      profileId: active.id,
      operation: params.gameType,
      level: params.level,
      timerEnabled: params.timerEnabled,
      totalQuestions: params.totalQuestions,
      correctCount: params.correctCount,
      wrongCount: params.wrongCount,
      notGivenCount: params.notGivenCount,
      marksEarned: params.marksEarned,
    });

    const savedProgress = await recordMathLevelAchievement({
      profileId: active.id,
      gameType: params.gameType,
      level: params.level,
      questionsAttempted: params.totalQuestions,
      correctCount: params.correctCount,
      wrongCount: params.wrongCount,
      notGivenCount: params.notGivenCount,
      marksEarned: params.marksEarned,
      passAccuracyPct: params.passAccuracyPct,
    });

    await recordActivityHistory({
      profileId: active.id,
      subject: 'MATH',
      activityType: 'GAME',
      title: `${params.gameType} · Level ${params.level} (${savedProgress.stars_earned}★)`,
      standard: active.standard,
      score: params.marksEarned,
      accuracyPct: savedProgress.accuracy_pct,
      notGivenCount: params.notGivenCount,
      pointsEarned: params.marksEarned,
    });

    const [profiles, mathLevelProgress] = await Promise.all([
      getAllProfiles(),
      getMathLevelProgressForProfile(active.id),
    ]);
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    set({ profiles, activeProfile: updated, mathLevelProgress });

    syncScoreDeltaInBackground(updated, true).then((res) => {
      if (res) {
        set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
      }
    });
    void syncMathLevelProgressInBackground(updated);

    return {
      completed: Boolean(savedProgress.completed),
      starsEarned: savedProgress.stars_earned,
      bestStars: savedProgress.best_stars,
      accuracyPct: savedProgress.accuracy_pct,
    };
  },

  finishStudyLesson: async (slug: string, points: number, title?: string) => {
    const active = get().activeProfile;
    if (!active) return false;
    const awarded = await completeStudyLesson(active.id, slug, points);
    if (awarded) {
      await recordActivityHistory({
        profileId: active.id,
        subject: 'MATH',
        activityType: 'LESSON',
        title: title || slug,
        standard: active.standard,
        score: 100,
        accuracyPct: 100,
        notGivenCount: 0,
        pointsEarned: points,
      });
      const [profiles, completedSlugs] = await Promise.all([
        getAllProfiles(),
        getCompletedLessonSlugs(active.id),
      ]);
      const updated = profiles.find((p) => p.id === active.id) ?? active;
      set({ profiles, activeProfile: updated, completedSlugs });
      void syncScoreDeltaInBackground(updated, true);
    }
    return awarded;
  },

  finishEnglishLesson: async (
    slug: string,
    title: string,
    standard: StandardNumber,
    points: number
  ) => {
    const active = get().activeProfile;
    if (!active) return false;
    const awarded = await completeStudyLesson(active.id, slug, points);
    if (awarded) {
      await recordActivityHistory({
        profileId: active.id,
        subject: 'ENGLISH',
        activityType: 'LESSON',
        title,
        standard,
        score: 100,
        accuracyPct: 100,
        notGivenCount: 0,
        pointsEarned: points,
      });
      const [profiles, completedSlugs] = await Promise.all([
        getAllProfiles(),
        getCompletedLessonSlugs(active.id),
      ]);
      const updated = profiles.find((p) => p.id === active.id) ?? active;
      set({ profiles, activeProfile: updated, completedSlugs });
      void syncScoreDeltaInBackground(updated, true);
    }
    return awarded;
  },

  learnVocabWord: async (slug: string, word: string, standard: StandardNumber) => {
    const active = get().activeProfile;
    if (!active) return false;
    const awarded = await markVocabWordLearned(active.id, slug, word, standard);
    if (awarded) {
      const [profiles, learnedVocabToday, learnedVocabEntries] = await Promise.all([
        getAllProfiles(),
        getLearnedVocabSlugsToday(active.id),
        getLearnedVocabEntries(active.id),
      ]);
      const learnedVocabAllSlugs = learnedVocabEntries.map((e) => e.word_slug);
      const updated = profiles.find((p) => p.id === active.id) ?? active;
      set({
        profiles,
        activeProfile: updated,
        learnedVocabToday,
        learnedVocabAllSlugs,
        learnedVocabEntries,
      });
      triggerReminderSync(updated, {
        frequency: get().reminderFrequency,
        subject: get().reminderSubject,
        learnedVocabToday,
        language: get().globalLanguage,
      });
      void syncScoreDeltaInBackground(updated, true);
    }
    return awarded;
  },

  finishEnglishGameRound: async (params) => {
    const active = get().activeProfile;
    if (!active) return;
    await recordEnglishGameSession({ profileId: active.id, ...params });
    const profiles = await getAllProfiles();
    const updated = profiles.find((p) => p.id === active.id) ?? active;
    set({ profiles, activeProfile: updated });
    void syncScoreDeltaInBackground(updated, true).then((res) => {
      if (res) set({ cloudRank: { rank: res.rank, totalInStandard: res.totalInStandard } });
    });
  },
}));
