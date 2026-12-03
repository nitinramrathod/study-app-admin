'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  CloudCog,
  Database,
  Gamepad2,
  Languages,
  Layers,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';

interface OverviewResponse {
  ok: boolean;
  counts: {
    mathLessons: number;
    englishLessons: number;
    vocabulary: number;
    englishGames: number;
    students: number;
    adminUsers?: number;
  };
  published?: {
    mathLessons: number;
    englishLessons: number;
    vocabulary: number;
    englishGames: number;
  };
  studentSummary?: {
    totalMarks: number;
    totalStudyPoints: number;
    totalGamesPlayed: number;
  };
  gameBreakdown?: {
    gameType: 'MISSING_WORD' | 'SPELLING_MASTER' | 'MEANING_MATCH' | 'IMAGE_GUESS';
    total: number;
    published: number;
  }[];
  standardCoverage?: {
    standard: number;
    mathCount: number;
    englishCount: number;
  }[];
  recentStudents: {
    _id: string;
    name: string;
    avatar: string;
    standard: number;
    totalMarks: number;
    studyPoints: number;
    gamesPlayed: number;
    updatedAt?: string;
  }[];
  topStudents?: {
    _id: string;
    name: string;
    avatar: string;
    standard: number;
    totalMarks: number;
    studyPoints: number;
    gamesPlayed: number;
  }[];
  recentContent?: {
    mathLessons: {
      slug: string;
      standard: number;
      chapterNumber: number;
      title?: { en?: string };
      isPublished?: boolean;
    }[];
    englishLessons: {
      slug: string;
      standard: number;
      chapterNumber: number;
      title?: { en?: string };
      isPublished?: boolean;
    }[];
    vocabulary: {
      slug: string;
      standard: number;
      word: string;
      partOfSpeech: string;
      hindiMeaning: string;
      isPublished?: boolean;
    }[];
  };
}

const GAME_LABELS: Record<string, { label: string; desc: string; barClass: string; badgeClass: string }> = {
  MISSING_WORD: {
    label: 'Missing Word Fill',
    desc: 'Context grammar sentences',
    barClass: 'bg-sky-500',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  SPELLING_MASTER: {
    label: 'Spelling Master',
    desc: 'Correct spelling & clues',
    barClass: 'bg-indigo-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
  MEANING_MATCH: {
    label: 'Meaning Match',
    desc: 'Synonyms & clear meanings',
    barClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  IMAGE_GUESS: {
    label: 'Picture Word Guess',
    desc: 'Visual emoji & clue bank',
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
};

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const json = await res.json();
      if (json.ok) setData(json);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (active && json.ok) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = data?.counts;
  const published = data?.published;
  const studentSummary = data?.studentSummary;
  const totalCurriculumItems =
    (counts?.mathLessons ?? 0) +
    (counts?.englishLessons ?? 0) +
    (counts?.vocabulary ?? 0) +
    (counts?.englishGames ?? 0);

  const totalPublishedItems =
    (published?.mathLessons ?? 0) +
    (published?.englishLessons ?? 0) +
    (published?.vocabulary ?? 0) +
    (published?.englishGames ?? 0);

  const publishRate =
    totalCurriculumItems > 0 ? Math.round((totalPublishedItems / totalCurriculumItems) * 100) : 0;

  const statCards = [
    {
      label: 'Math Lessons',
      value: counts?.mathLessons ?? 0,
      pub: published?.mathLessons ?? 0,
      href: '/admin/lessons',
      Icon: Calculator,
      iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
      borderHover: 'hover:border-indigo-300 dark:hover:border-indigo-500/50',
      barColor: 'bg-indigo-600',
    },
    {
      label: 'English Lessons',
      value: counts?.englishLessons ?? 0,
      pub: published?.englishLessons ?? 0,
      href: '/admin/english',
      Icon: BookOpen,
      iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
      borderHover: 'hover:border-emerald-300 dark:hover:border-emerald-500/50',
      barColor: 'bg-emerald-600',
    },
    {
      label: 'Vocabulary Bank',
      value: counts?.vocabulary ?? 0,
      pub: published?.vocabulary ?? 0,
      href: '/admin/vocabulary',
      Icon: MessageSquareQuote,
      iconBg: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
      borderHover: 'hover:border-sky-300 dark:hover:border-sky-500/50',
      barColor: 'bg-sky-600',
    },
    {
      label: 'English Games',
      value: counts?.englishGames ?? 0,
      pub: published?.englishGames ?? 0,
      href: '/admin/games',
      Icon: Gamepad2,
      iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
      borderHover: 'hover:border-amber-300 dark:hover:border-amber-500/50',
      barColor: 'bg-amber-500',
    },
    {
      label: 'Synced Students',
      value: counts?.students ?? 0,
      pub: null as number | null,
      subLabel: `${(studentSummary?.totalGamesPlayed ?? 0).toLocaleString()} total games played`,
      href: '/admin/leaderboard',
      Icon: Trophy,
      iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
      borderHover: 'hover:border-rose-300 dark:hover:border-rose-500/50',
      barColor: 'bg-rose-500',
    },
  ];

  const maxStdTotal = Math.max(
    1,
    ...(data?.standardCoverage?.map((s) => s.mathCount + s.englishCount) ?? [1])
  );

  return (
    <AdminShell
      title="Math English Expert Dashboard"
      subtitle="Live MongoDB curriculum stats, publication health, game distribution, and synced learners."
    >
      <div className="w-full space-y-6">
        {/* Top Action & Status Banner */}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-sky-600 to-violet-600 dark:from-indigo-950 dark:via-slate-900 dark:to-violet-950 p-5 sm:p-6 text-white shadow-lg shadow-indigo-600/15 border border-indigo-500/30 dark:border-slate-800">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold text-amber-200 backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5" />
                MongoDB Live OTA · {publishRate}% Published ({totalPublishedItems}/{totalCurriculumItems} items)
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                Welcome to Math English Expert Control Center
              </h1>
              <p className="text-xs sm:text-sm text-sky-100 leading-relaxed">
                Manage Standards 1–10 lessons, bilingual English/Hindi vocabulary with 5 sentence examples, and the 4 English mini-game question banks synced directly to mobile learners.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={loadOverview}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <Link
                href="/admin/lessons/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-sky-50 text-xs font-extrabold shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Math Lesson</span>
              </Link>
              <Link
                href="/admin/english/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-extrabold shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>English Lesson</span>
              </Link>
              <Link
                href="/admin/vocabulary/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vocab Word</span>
              </Link>
              <Link
                href="/admin/games/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900/40 hover:bg-slate-900/60 border border-white/25 text-white text-xs font-extrabold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Game Question</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Primary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {statCards.map((card) => {
            const Icon = card.Icon;
            const pct =
              card.pub !== null && card.value > 0
                ? Math.round((card.pub / card.value) * 100)
                : 100;
            return (
              <Link
                key={card.label}
                href={card.href}
                className={`group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${card.borderHover} rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                </div>

                <div>
                  <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    {loading ? '—' : card.value.toLocaleString()}
                  </div>
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                    {card.label}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${card.barColor}`}
                      style={{ width: `${loading ? 0 : pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    {card.pub !== null ? (
                      <>
                        <span>{card.pub} published</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{pct}%</span>
                      </>
                    ) : (
                      <span className="truncate">{card.subLabel}</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Secondary Metrics Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Published Content</div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {loading ? '—' : `${totalPublishedItems.toLocaleString()} / ${totalCurriculumItems.toLocaleString()}`}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Student Total Marks</div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {loading ? '—' : (studentSummary?.totalMarks ?? 0).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Study Points Earned</div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {loading ? '—' : (studentSummary?.totalStudyPoints ?? 0).toLocaleString()}
              </div>
            </div>
          </div>

          <Link
            href="/admin/users"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/50 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Admin Accounts</div>
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {loading ? '—' : counts?.adminUsers ?? 0} RBAC Users
              </div>
            </div>
          </Link>
        </section>

        {/* Middle Grid: Game Bank Distribution + Standard Coverage + Sync Architecture */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* English Games Breakdown + Standards Chart */}
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 flex items-center justify-center">
                    <Gamepad2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      English Mini-Game Question Bank
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Breakdown across all 4 mobile English games in MongoDB
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/games"
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                  Manage Bank <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(data?.gameBreakdown ?? []).map((item) => {
                  const meta = GAME_LABELS[item.gameType];
                  const share =
                    (counts?.englishGames ?? 0) > 0
                      ? Math.round((item.total / (counts?.englishGames ?? 1)) * 100)
                      : 0;
                  return (
                    <div
                      key={item.gameType}
                      className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {meta.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {meta.desc}
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}>
                          {item.total} Q&amp;As
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${meta.barClass}`}
                          style={{ width: `${Math.max(4, share)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{item.published} live in app</span>
                        <span>{share}% of bank</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Standards 1-10 Lesson Distribution */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Curriculum Coverage (Standards 1–10)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Math &amp; English Study Room chapters per grade
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500" /> Math
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> English
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-2">
                {(data?.standardCoverage ?? []).map((row) => {
                  const total = row.mathCount + row.englishCount;
                  const mathH = Math.round((row.mathCount / maxStdTotal) * 76);
                  const engH = Math.round((row.englishCount / maxStdTotal) * 76);
                  return (
                    <div
                      key={row.standard}
                      className="flex flex-col items-center gap-1.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2"
                      title={`Std ${row.standard}: ${row.mathCount} Math, ${row.englishCount} English`}
                    >
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {total}
                      </span>
                      <div className="h-20 flex items-end gap-1">
                        <div
                          className="w-2.5 rounded-t-sm bg-indigo-500"
                          style={{ height: `${Math.max(row.mathCount > 0 ? 6 : 2, mathH)}px` }}
                        />
                        <div
                          className="w-2.5 rounded-t-sm bg-emerald-500"
                          style={{ height: `${Math.max(row.englishCount > 0 ? 6 : 2, engH)}px` }}
                        />
                      </div>
                      <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-300">
                        S{row.standard}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Top Leaderboard + Mobile OTA Architecture */}
          <div className="xl:col-span-5 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Top Synced Learners
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Highest Cloud Leaderboard scores from app devices
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/leaderboard"
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                  All Students <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {(data?.topStudents ?? []).length === 0 ? (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No student profiles synced yet. Open the mobile app and tap Sync Now.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(data?.topStudents ?? []).map((st, idx) => (
                    <div
                      key={st._id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/90 dark:border-slate-800 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                              ? 'bg-orange-300 text-slate-950'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {st.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Std {st.standard} · {st.gamesPlayed} games
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                          {st.totalMarks.toLocaleString()} pts
                        </div>
                        <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                          {st.studyPoints} study pts
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 flex items-center justify-center">
                  <CloudCog className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Live OTA Sync Architecture
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    How edits reach React Native mobile devices
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3">
                  <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">MongoDB Single Source</div>
                    <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                      Changes in Math, English, Vocabulary &amp; Games save directly to MongoDB with `isPublished` &amp; `version` tracking.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3">
                  <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Offline-First SQLite Bootstrap</div>
                    <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                      The app merges `/api/sync/bootstrap` into local Expo SQLite so kids study smoothly offline and online.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3">
                  <Languages className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">Bilingual EN &amp; HI Delivery</div>
                    <div className="text-slate-600 dark:text-slate-400 mt-0.5">
                      Every chapter and vocabulary card supports instant English &amp; Hindi audio + UI switching inside the app.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Section: Recent Content + Recent Active Devices */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Recent Math Chapters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <Calculator className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Recent Math Chapters</span>
              </div>
              <Link href="/admin/lessons" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.recentContent?.mathLessons ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">No Math lessons yet.</p>
              ) : (
                (data?.recentContent?.mathLessons ?? []).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/admin/lessons/new?slug=${encodeURIComponent(item.slug)}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 hover:bg-indigo-50/60 dark:bg-slate-950/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.title?.en || item.slug}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Std {item.standard} · Ch {item.chapterNumber}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.isPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {item.isPublished ? 'Live' : 'Draft'}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Recent English Chapters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Recent English Chapters</span>
              </div>
              <Link href="/admin/english" className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.recentContent?.englishLessons ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">No English lessons yet.</p>
              ) : (
                (data?.recentContent?.englishLessons ?? []).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/admin/english/new?slug=${encodeURIComponent(item.slug)}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 hover:bg-emerald-50/60 dark:bg-slate-950/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.title?.en || item.slug}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Std {item.standard} · Ch {item.chapterNumber}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.isPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {item.isPublished ? 'Live' : 'Draft'}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Recent Vocabulary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                <MessageSquareQuote className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Recent Vocabulary</span>
              </div>
              <Link href="/admin/vocabulary" className="text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {(data?.recentContent?.vocabulary ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">No vocabulary words yet.</p>
              ) : (
                (data?.recentContent?.vocabulary ?? []).map((item) => (
                  <Link
                    key={item.slug}
                    href={`/admin/vocabulary/new?slug=${encodeURIComponent(item.slug)}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 hover:bg-sky-50/60 dark:bg-slate-950/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.word}{' '}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          · {item.hindiMeaning}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Std {item.standard} · {item.partOfSpeech}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        item.isPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {item.isPublished ? 'Live' : 'Draft'}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Recent Synced Student Activity */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Recent Synced Student Profiles
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest device activity received via Cloud Leaderboard sync
                </p>
              </div>
            </div>
            <Link
              href="/admin/leaderboard"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Manage Students</span>
            </Link>
          </div>

          {(data?.recentStudents ?? []).length === 0 ? (
            <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No student profiles synced yet. Open the mobile app and tap Sync Now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {(data?.recentStudents ?? []).map((st) => (
                <div
                  key={st._id}
                  className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {st.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Std {st.standard} · {st.gamesPlayed} games played
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-amber-600 dark:text-amber-400">
                      {st.totalMarks.toLocaleString()} pts
                    </div>
                    <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                      {st.studyPoints} study pts
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
