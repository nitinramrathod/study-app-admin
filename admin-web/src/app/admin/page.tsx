'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/AdminShell';
import type { LeaderboardEntry } from '../../../../shared/contracts';

interface OverviewCounts {
  mathLessons: number;
  englishLessons: number;
  vocabulary: number;
  englishGames: number;
  students: number;
}

const CONTENT_GUIDE = [
  {
    title: 'Math Lessons',
    href: '/admin/lessons',
    where: 'Mobile App → Mathematics → Study Room (filtered by Standard 1–10)',
    how: 'Add a unique slug, choose Standard & Chapter, write bilingual EN/HI Theory, Solved Examples, and 3+ Quick Check quiz questions.',
    color: 'border-indigo-500/40 bg-indigo-950/30',
  },
  {
    title: 'English Lessons',
    href: '/admin/english',
    where: 'Mobile App → English → Grammar & Lessons (filtered by Standard 1–10)',
    how: 'Add bilingual EN/HI Theory Points, Illustrated Examples, and 5+ Basic Quiz questions. Published lessons appear with a Cloud OTA badge.',
    color: 'border-violet-500/40 bg-violet-950/30',
  },
  {
    title: 'Daily Vocabulary',
    href: '/admin/vocabulary',
    where: 'Mobile App → English → Daily Vocabulary (and Daily Practice card)',
    how: 'Add a word, part of speech, pronunciation, Hindi meaning, and 5 example sentences (English + Hindi) per word.',
    color: 'border-cyan-500/40 bg-cyan-950/30',
  },
  {
    title: 'English Games',
    href: '/admin/games',
    where: 'Mobile App → English → English Mini-Games (Missing Word / Spelling / Meaning / Picture)',
    how: 'Add custom questions for any Standard (1–10), Level (1–3), and Game Type. Synced questions are prioritized in the app.',
    color: 'border-emerald-500/40 bg-emerald-950/30',
  },
];

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState<OverviewCounts | null>(null);
  const [recentStudents, setRecentStudents] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/overview')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setCounts(data.counts);
          setRecentStudents(data.recentStudents || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Math Lessons', value: counts?.mathLessons ?? '—', href: '/admin/lessons', color: 'text-indigo-400' },
    { label: 'English Lessons', value: counts?.englishLessons ?? '—', href: '/admin/english', color: 'text-violet-400' },
    { label: 'Vocabulary Words', value: counts?.vocabulary ?? '—', href: '/admin/vocabulary', color: 'text-cyan-400' },
    { label: 'English Game Items', value: counts?.englishGames ?? '—', href: '/admin/games', color: 'text-emerald-400' },
    { label: 'Synced Students', value: counts?.students ?? '—', href: '/admin/leaderboard', color: 'text-amber-400' },
  ];

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle="Manage all mobile app lessons, vocabulary, mini-games, and synced student profiles in MongoDB"
    >
      {/* Live Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-2xl p-4 transition-colors"
          >
            <div className="text-xs font-semibold text-slate-400">{c.label}</div>
            <div className={`text-3xl font-black mt-1 ${c.color}`}>
              {loading ? '...' : c.value}
            </div>
          </Link>
        ))}
      </div>

      {/* Sync Guide Banner */}
      <div className="bg-sky-950/40 border border-sky-500/40 rounded-2xl p-5 mb-8">
        <h3 className="text-sm font-extrabold text-sky-300 uppercase tracking-wider mb-1.5">
          How Mobile App Sync Works
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          1. In the mobile app, open <strong>Menu (☰) → Admin Server Sync</strong> and enter this
          server&apos;s URL (for local Wi-Fi testing use your PC&apos;s IP like{' '}
          <code className="bg-slate-900 px-1.5 py-0.5 rounded text-sky-300">http://192.168.x.x:3000</code>,
          or your deployed HTTPS URL).
          <br />
          2. Tap <strong>Save &amp; Sync Now</strong> (or switch Standards in the app) to pull all
          published Math/English lessons, Vocabulary, and Games, and push student profiles &amp; scores to MongoDB.
        </p>
      </div>

      {/* Content Placement Guide */}
      <h3 className="text-base font-extrabold text-white mb-3">
        Where Admin Content Appears in the Mobile App
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {CONTENT_GUIDE.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className={`rounded-2xl border p-4 hover:opacity-95 transition-opacity ${item.color}`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="font-extrabold text-white text-sm">{item.title}</h4>
              <span className="text-xs font-bold text-sky-300">Open →</span>
            </div>
            <p className="text-xs text-emerald-300 font-semibold mb-1">{item.where}</p>
            <p className="text-xs text-slate-300 leading-relaxed">{item.how}</p>
          </Link>
        ))}
      </div>

      {/* Recently Synced Student Profiles */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-white">Recently Synced Student Profiles</h3>
            <p className="text-xs text-slate-400">
              Automatically synced from the mobile app whenever profiles are created or scores update
            </p>
          </div>
          <Link
            href="/admin/leaderboard"
            className="text-xs font-bold text-sky-400 hover:underline"
          >
            View All →
          </Link>
        </div>

        {recentStudents.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No student profiles synced yet. Create a profile in the mobile app and tap Sync.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentStudents.map((st) => (
              <div
                key={st.deviceUserId}
                className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-white text-sm">{st.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Standard {st.standard} • {st.gamesPlayed} games
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-emerald-400">{st.totalMarks} marks</div>
                  <div className="text-[11px] text-sky-400">{st.studyPoints} SP</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
