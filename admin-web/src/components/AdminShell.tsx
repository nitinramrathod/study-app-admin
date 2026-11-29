'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

interface NavItem {
  href: string;
  label: string;
  badge: string;
  desc: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Dashboard Overview', badge: '📊', desc: 'Stats & Sync Guide' },
  { href: '/admin/lessons', label: 'Math Lessons', badge: '📐', desc: 'Study Room Chapters' },
  { href: '/admin/english', label: 'English Lessons', badge: '📖', desc: 'Grammar & Quizzes' },
  { href: '/admin/vocabulary', label: 'Daily Vocabulary', badge: '🗣️', desc: 'Words & 5 Examples' },
  { href: '/admin/games', label: 'English Games', badge: '🎯', desc: 'Mini-Game Question Bank' },
  { href: '/admin/leaderboard', label: 'Students & Scores', badge: '🏆', desc: 'Synced App Profiles' },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="px-5 py-5 border-b border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full mb-1.5">
                  MongoDB OTA Live
                </span>
                <h1 className="text-lg font-extrabold text-white tracking-tight">
                  Math & English Guru
                </h1>
                <p className="text-xs text-slate-400">Admin Content & Sync Portal</p>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden text-slate-400 hover:text-white text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>
          </div>

          <nav className="p-3 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-sky-600/20 border-sky-500/50 text-white'
                      : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  <span className="text-xl">{item.badge}</span>
                  <div className="min-w-0">
                    <div className={`text-sm font-bold truncate ${active ? 'text-sky-300' : ''}`}>
                      {item.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{item.desc}</div>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 leading-relaxed">
            <div className="font-bold text-slate-200 mb-0.5">Mobile App Sync</div>
            Published items appear automatically in the app when connected to this server URL.
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-rose-600/20 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 text-xs font-bold text-slate-300 transition-colors"
          >
            {loggingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-slate-950/90 backdrop-blur border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-sm font-bold"
            >
              ☰ Menu
            </button>
            <div>
              <h2 className="text-xl font-extrabold text-white">{title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
