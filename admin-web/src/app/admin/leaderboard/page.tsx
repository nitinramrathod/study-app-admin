'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import type { LeaderboardEntry, StandardNumber } from '../../../../../shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const AVATAR_EMOJI: Record<string, string> = {
  owl: '🦉',
  fox: '🦊',
  panda: '🐼',
  rocket: '🚀',
  star: '🌟',
};

export default function AdminLeaderboardPage() {
  const [students, setStudents] = useState<LeaderboardEntry[]>([]);
  const [filterStd, setFilterStd] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStudents = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/leaderboard?standard=${filterStd}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) setStudents(data.students);
      })
      .finally(() => setLoading(false));
  }, [filterStd]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.deviceUserId.toLowerCase().includes(q)
    );
  }, [search, students]);

  return (
    <AdminShell
      title="Students & Global Scoreboard"
      subtitle="View all student profiles, total marks, study points, and games played synced from the mobile app"
    >
      <div className="bg-sky-50 border border-sky-200 dark:bg-sky-950/30 dark:border-sky-500/30 rounded-2xl p-4 mb-5 text-xs text-slate-700 dark:text-slate-300">
        <strong className="text-sky-700 dark:text-sky-300">Mobile App Sync:</strong> Student profiles created or edited
        on the mobile app are stored in MongoDB (<code className="text-sky-700 dark:text-sky-200">LeaderboardUser</code>)
        and updated automatically after games, lessons, and daily vocabulary practice.
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStd('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              filterStd === 'all'
                ? 'bg-sky-600 border-sky-500 dark:border-sky-400 text-white'
                : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All Standards
          </button>
          {STANDARDS.map((s) => (
            <button
              key={s}
              onClick={() => setFilterStd(String(s))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                filterStd === String(s)
                  ? 'bg-sky-600 border-sky-500 dark:border-sky-400 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Std {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 w-56"
            />
          </div>
          <button
            onClick={fetchStudents}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
          Loading synced student profiles...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
          <p className="text-slate-700 dark:text-slate-300 font-semibold text-sm">No synced student profiles found.</p>
          <p className="text-slate-500 text-xs mt-1">
            Create a profile in the mobile app and tap Save &amp; Sync Now in Settings.
          </p>
        </div>
      ) : (
        <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100/80 dark:bg-slate-950/70 text-slate-600 dark:text-slate-400 text-xs uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Standard</th>
                <th className="px-4 py-3">Total Marks</th>
                <th className="px-4 py-3">Study Points</th>
                <th className="px-4 py-3">Games</th>
                <th className="px-4 py-3">Last Synced</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((st, idx) => (
                <tr key={st.deviceUserId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-extrabold text-amber-600 dark:text-amber-400">#{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{AVATAR_EMOJI[st.avatar] ?? '🦉'}</span>
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{st.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{st.deviceUserId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-semibold">Std {st.standard}</td>
                  <td className="px-4 py-3 font-extrabold text-emerald-600 dark:text-emerald-400">{st.totalMarks}</td>
                  <td className="px-4 py-3 font-bold text-sky-600 dark:text-sky-400">{st.studyPoints} SP</td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{st.gamesPlayed}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {st.updatedAt ? new Date(st.updatedAt).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
