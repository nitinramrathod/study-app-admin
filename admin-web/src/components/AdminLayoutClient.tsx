'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { hasModuleAccess, type AdminModuleKey, type AdminRole } from '@/lib/rbac';

interface NavItem {
  key: AdminModuleKey;
  href: string;
  label: string;
  badge: string;
  desc: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', href: '/admin', label: 'Dashboard Overview', badge: '📊', desc: 'Stats & Sync Guide' },
  { key: 'math_lessons', href: '/admin/lessons', label: 'Math Lessons', badge: '📐', desc: 'Study Room Chapters' },
  { key: 'english_lessons', href: '/admin/english', label: 'English Lessons', badge: '📖', desc: 'Grammar & Quizzes' },
  { key: 'vocabulary', href: '/admin/vocabulary', label: 'Daily Vocabulary', badge: '🗣️', desc: 'Words & 5 Examples' },
  { key: 'english_games', href: '/admin/games', label: 'English Games', badge: '🎯', desc: 'Mini-Game Question Bank' },
  { key: 'students', href: '/admin/leaderboard', label: 'Students & Scores', badge: '🏆', desc: 'Synced App Profiles' },
  { key: 'admin_users', href: '/admin/users', label: 'Admin Users & Roles', badge: '🛡️', desc: 'RBAC Permissions' },
];

interface CurrentAdmin {
  username: string;
  name: string;
  role: AdminRole;
  permissions: AdminModuleKey[];
}

const MobileSidebarContext = createContext<{ openMobileMenu: () => void }>({
  openMobileMenu: () => {},
});

export function useAdminMobileMenu() {
  return useContext(MobileSidebarContext);
}

export function AdminLayoutClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState<CurrentAdmin | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem('mg_admin_sidebar_collapsed') === '1') {
        setCollapsed(true);
      }
    } catch {
      // Ignore
    }
    fetch('/api/admin/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.user) setCurrentAdmin(data.user);
      })
      .catch(() => {});
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mg_admin_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const visibleNav = currentAdmin
    ? NAV_ITEMS.filter((item) =>
        hasModuleAccess(currentAdmin.role, currentAdmin.permissions, item.key)
      )
    : NAV_ITEMS;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
    }
  };

  return (
    <MobileSidebarContext.Provider value={{ openMobileMenu: () => setMobileOpen(true) }}>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex">
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 z-40 h-screen max-h-screen bg-slate-900 border-r border-slate-800 flex flex-col justify-between overflow-hidden transition-[width,transform] duration-200 ${
            collapsed ? 'w-72 lg:w-20' : 'w-72'
          } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className={`px-4 py-5 border-b border-slate-800 ${collapsed ? 'lg:px-2' : ''}`}>
              <div
                className={`flex items-center ${
                  collapsed ? 'justify-between lg:justify-center' : 'justify-between'
                }`}
              >
                <div className={collapsed ? 'lg:hidden' : ''}>
                  <span className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full mb-1.5">
                    MongoDB OTA Live
                  </span>
                  <h1 className="text-lg font-extrabold text-white tracking-tight">
                    Math &amp; English Guru
                  </h1>
                  <p className="text-xs text-slate-400">Admin Content &amp; Sync Portal</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleCollapsed}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold border border-slate-700"
                  >
                    {collapsed ? '»' : '«'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="lg:hidden text-slate-400 hover:text-white text-sm font-bold px-2 py-1"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>

            <nav className="p-2.5 space-y-1.5">
              {visibleNav.map((item) => {
                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      active
                        ? 'bg-sky-600/20 border-sky-500/50 text-white'
                        : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    <span className="text-xl shrink-0">{item.badge}</span>
                    <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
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

          <div className="p-3 border-t border-slate-800 space-y-2.5">
            {currentAdmin && (
              <div
                title={`${currentAdmin.name} (${currentAdmin.role})`}
                className={`bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex items-center gap-2 ${
                  collapsed ? 'lg:justify-center' : 'justify-between'
                }`}
              >
                <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-xs font-bold text-white truncate">{currentAdmin.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono truncate">
                    @{currentAdmin.username}
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-500/30 shrink-0">
                  {collapsed ? currentAdmin.role.slice(0, 2) : currentAdmin.role}
                </span>
              </div>
            )}
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              title="Sign Out"
              className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-rose-600/20 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 text-xs font-bold text-slate-300 transition-colors"
            >
              {collapsed ? '⏻' : loggingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">{children}</div>
      </div>
    </MobileSidebarContext.Provider>
  );
}
