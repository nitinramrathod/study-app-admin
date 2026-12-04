'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Gamepad2, RefreshCw, SlidersHorizontal, Star, Trophy } from 'lucide-react';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type MathLevelConfigPayload,
  type StudentLevelProgressPayload,
} from '@/shared/contracts';
import { MATH_GAME_METADATA } from '@/shared/mathLevelPresets';
import { AdminShell } from '@/components/AdminShell';
import { DataTable } from '@/components/DataTable';

interface GameStatsRow {
  gameType: MathGameType;
  completions: number;
  totalStars: number;
  avgAccuracy: number;
  uniqueStudents: number;
}

export default function AdminMathGamesPage() {
  const [configs, setConfigs] = useState<MathLevelConfigPayload[]>([]);
  const [statsByGame, setStatsByGame] = useState<GameStatsRow[]>([]);
  const [recentProgress, setRecentProgress] = useState<StudentLevelProgressPayload[]>([]);
  const [loading, setLoading] = useState(true);

  const loadGamesData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/math-levels?gameType=ALL', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setConfigs(data.configs || []);
        setStatsByGame(data.statsByGame || []);
        setRecentProgress(data.recentProgress || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/math-levels?gameType=ALL', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) {
          setConfigs(data.configs || []);
          setStatsByGame(data.statsByGame || []);
          setRecentProgress(data.recentProgress || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminShell
      title="Math Arena Games"
      subtitle="All 8 level-based Math games (Levels 1–100), live coverage, student star stats, and rule shortcuts"
    >
      <div className="space-y-6">
        <div className="bg-indigo-50 border border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-300">
          <div>
            <strong className="text-indigo-700 dark:text-indigo-300">Dynamic Question Arena:</strong>{' '}
            Each Mathematics game runs levels 1–100 dynamically from Admin-published level rules and syncs student 1★–3★ achievements.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadGamesData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/admin/math/levels"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Manage Level Configs</span>
            </Link>
          </div>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MATH_GAME_TYPES.map((gt) => {
            const meta = MATH_GAME_METADATA[gt];
            const gtRules = configs.filter((c) => c.gameType === gt);
            const liveRules = gtRules.filter((c) => c.isPublished !== false);
            const coveredLevels = new Set<number>();
            for (const rule of liveRules) {
              for (let l = Math.max(1, rule.startLevel); l <= Math.min(100, rule.endLevel); l++) {
                coveredLevels.add(l);
              }
            }
            const stats = statsByGame.find((s) => s.gameType === gt);

            return (
              <div
                key={gt}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 text-base font-black flex items-center justify-center">
                      {meta.symbol}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                      {coveredLevels.size}/100 levels live
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {meta.nameEn}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {meta.nameHi} · {meta.shortTag}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5 text-center bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-2">
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {liveRules.length}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Rules</div>
                    </div>
                    <div>
                      <div className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                        {stats?.completions ?? 0}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Clears</div>
                    </div>
                    <div>
                      <div className="text-xs font-black text-amber-600 dark:text-amber-400 inline-flex items-center justify-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {stats?.totalStars ?? 0}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Stars</div>
                    </div>
                  </div>

                  <Link
                    href={`/admin/math/levels?gameType=${gt}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 dark:bg-slate-800 dark:hover:bg-indigo-600 text-white text-xs font-bold transition-colors"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Configure Levels</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Recent Student Level Completions
            </h3>
          </div>

          <DataTable
            rows={recentProgress}
            loading={loading}
            getRowKey={(r) => `${r.deviceUserId}_${r.gameType}_${r.level}_${r.lastPlayedAt}`}
            getSearchText={(r) => `${r.studentName} ${r.gameType} level ${r.level}`}
            searchPlaceholder="Search by student name or game..."
            emptyMessage="No math level progress synced yet. Complete a level in the mobile app."
            defaultSortKey="lastPlayedAt"
            columns={[
              {
                key: 'studentName',
                label: 'Student',
                sortValue: (r) => r.studentName || '',
                render: (r) => (
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {r.studentName || 'Learner'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Std {r.standard || '-'}
                    </div>
                  </div>
                ),
              },
              {
                key: 'gameType',
                label: 'Game & Level',
                sortValue: (r) => `${r.gameType}-${String(r.level).padStart(3, '0')}`,
                render: (r) => (
                  <span className="text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-500/30 px-2.5 py-1 rounded-full">
                    {MATH_GAME_METADATA[r.gameType]?.nameEn || r.gameType} · L{r.level}
                  </span>
                ),
              },
              {
                key: 'accuracyPct',
                label: 'Best Accuracy',
                sortValue: (r) => r.bestAccuracyPct,
                render: (r) => (
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {r.bestAccuracyPct}% ({r.correctCount}/{r.questionsAttempted})
                  </span>
                ),
              },
              {
                key: 'bestStars',
                label: 'Best Stars',
                sortValue: (r) => r.bestStars,
                render: (r) => (
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    ★ {r.bestStars} / 3
                  </span>
                ),
              },
              {
                key: 'lastPlayedAt',
                label: 'Played',
                sortValue: (r) => new Date(r.lastPlayedAt).getTime(),
                render: (r) => (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(r.lastPlayedAt).toLocaleDateString()}
                  </span>
                ),
              },
            ]}
          />
        </section>
      </div>
    </AdminShell>
  );
}
