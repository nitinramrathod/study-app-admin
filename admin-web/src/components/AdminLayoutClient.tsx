'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ConfirmModal } from '@/components/ConfirmModal';
import { hasModuleAccess, type AdminModuleKey, type AdminRole } from '@/lib/rbac';

interface NavSubItem {
  key: AdminModuleKey;
  href: string;
  label: string;
  Icon: LucideIcon;
  matchPrefixes: string[];
}

interface NavItem {
  id: string;
  key?: AdminModuleKey;
  href: string;
  label: string;
  Icon: LucideIcon;
  desc: string;
  matchPrefixes: string[];
  children?: NavSubItem[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    key: 'overview',
    href: '/admin',
    label: 'Dashboard Overview',
    Icon: LayoutDashboard,
    desc: 'Stats & Activity',
    matchPrefixes: ['/admin'],
  },
  {
    id: 'math',
    href: '/admin/math',
    label: 'Math',
    Icon: Calculator,
    desc: 'Lessons, Levels & Games',
    matchPrefixes: ['/admin/math', '/admin/lessons', '/admin/math-levels'],
    children: [
      {
        key: 'math_lessons',
        href: '/admin/math/lessons',
        label: 'Lessons',
        Icon: BookOpen,
        matchPrefixes: ['/admin/math/lessons', '/admin/lessons'],
      },
      {
        key: 'math_levels',
        href: '/admin/math/levels',
        label: 'Levels (1–100)',
        Icon: SlidersHorizontal,
        matchPrefixes: ['/admin/math/levels', '/admin/math-levels'],
      },
      {
        key: 'math_levels',
        href: '/admin/math/games',
        label: 'Games',
        Icon: Gamepad2,
        matchPrefixes: ['/admin/math/games'],
      },
    ],
  },
  {
    id: 'english',
    href: '/admin/english',
    label: 'English',
    Icon: BookOpen,
    desc: 'Lessons, Vocab & Games',
    matchPrefixes: ['/admin/english', '/admin/vocabulary', '/admin/games'],
    children: [
      {
        key: 'english_lessons',
        href: '/admin/english/lessons',
        label: 'Lessons',
        Icon: BookOpen,
        matchPrefixes: ['/admin/english/lessons', '/admin/english/new'],
      },
      {
        key: 'vocabulary',
        href: '/admin/english/vocabulary',
        label: 'Vocabulary',
        Icon: MessageSquareQuote,
        matchPrefixes: ['/admin/english/vocabulary', '/admin/vocabulary'],
      },
      {
        key: 'english_games',
        href: '/admin/english/games',
        label: 'Games',
        Icon: Gamepad2,
        matchPrefixes: ['/admin/english/games', '/admin/games'],
      },
    ],
  },
  {
    id: 'students',
    key: 'students',
    href: '/admin/leaderboard',
    label: 'Students & Scores',
    Icon: Trophy,
    desc: 'Synced App Profiles',
    matchPrefixes: ['/admin/leaderboard'],
  },
  {
    id: 'admin_users',
    key: 'admin_users',
    href: '/admin/users',
    label: 'Admin Users & Roles',
    Icon: ShieldCheck,
    desc: 'RBAC Permissions',
    matchPrefixes: ['/admin/users'],
  },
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
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('mg_admin_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    math: true,
    english: true,
  });
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState<CurrentAdmin | null>(null);

  useEffect(() => {
    fetch('/api/admin/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.user) setCurrentAdmin(data.user);
      })
      .catch(() => {});
  }, []);

  // Parent group stays open by default and can be toggled freely by the user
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

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleNav = useMemo(() => {
    if (!currentAdmin) return NAV_ITEMS;
    return NAV_ITEMS.reduce<NavItem[]>((acc, item) => {
      if (item.children) {
        const filteredChildren = item.children.filter((sub) =>
          hasModuleAccess(currentAdmin.role, currentAdmin.permissions, sub.key)
        );
        if (filteredChildren.length > 0) {
          acc.push({ ...item, children: filteredChildren });
        }
      } else if (
        item.key &&
        hasModuleAccess(currentAdmin.role, currentAdmin.permissions, item.key)
      ) {
        acc.push(item);
      }
      return acc;
    }, []);
  }, [currentAdmin]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      setConfirmLogoutOpen(false);
    } finally {
      router.replace('/login');
    }
  };

  return (
    <MobileSidebarContext.Provider value={{ openMobileMenu: () => setMobileOpen(true) }}>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex">
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-slate-950/40 dark:bg-black/60 backdrop-blur-xs z-30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:sticky lg:top-0 inset-y-0 left-0 z-40 h-screen max-h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between overflow-hidden transition-[width,transform] duration-200 ${
            collapsed ? 'w-72 lg:w-20' : 'w-72'
          } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        >
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className={`px-4 py-4 border-b border-slate-200 dark:border-slate-800 ${collapsed ? 'lg:px-2' : ''}`}>
              <div
                className={`flex items-start ${
                  collapsed ? 'justify-between lg:justify-center' : 'justify-between gap-2'
                }`}
              >
                <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shadow-xs shrink-0 overflow-hidden">
                      <Image
                        src="/app-icon.png"
                        alt="Math English Expert icon"
                        width={28}
                        height={28}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                        Math English Expert
                      </h1>
                      <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                        Dashboard
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleCollapsed}
                    title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                    className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    {collapsed ? (
                      <ChevronsRight className="w-4 h-4" />
                    ) : (
                      <ChevronsLeft className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <nav className="p-2.5 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.Icon;

                if (item.children && item.children.length > 0) {
                  const defaultPageActive = pathname === item.href;
                  const childActive = item.children.some((sub) =>
                    sub.matchPrefixes.some((p) => pathname.startsWith(p))
                  );
                  const groupActive = defaultPageActive || childActive;
                  const isOpen = Boolean(expandedGroups[item.id]);

                  return (
                    <div key={item.id} className="space-y-1">
                      <div
                        className={`flex items-center rounded-xl border transition-all ${
                          collapsed ? 'lg:justify-center' : 'justify-between'
                        } ${
                          defaultPageActive
                            ? 'bg-indigo-50/90 border-indigo-200 text-indigo-950 shadow-2xs dark:bg-indigo-500/15 dark:border-indigo-500/40 dark:text-white'
                            : groupActive
                            ? 'bg-slate-100/80 border-slate-200/80 text-slate-900 dark:bg-slate-800/60 dark:border-slate-700/80 dark:text-white'
                            : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                        }`}
                      >
                        <Link
                          href={item.href}
                          title={item.label}
                          onClick={() => {
                            setExpandedGroups((prev) => ({ ...prev, [item.id]: true }));
                            setMobileOpen(false);
                          }}
                          className={`flex-1 flex items-center gap-3 px-3 py-2.5 min-w-0 ${
                            collapsed ? 'lg:justify-center lg:px-0' : ''
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              groupActive
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                            <div
                              className={`text-sm font-bold truncate ${
                                groupActive ? 'text-indigo-700 dark:text-indigo-300' : ''
                              }`}
                            >
                              {item.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {item.desc}
                            </div>
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => toggleGroup(item.id)}
                          aria-label={`Toggle ${item.label} submenu`}
                          className={`p-2 mr-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700/60 transition-colors cursor-pointer ${
                            collapsed ? 'lg:hidden' : ''
                          }`}
                        >
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {isOpen && (
                        <div
                          className={`ml-5 pl-3 border-l-2 border-slate-200 dark:border-slate-700/80 space-y-0.5 ${
                            collapsed ? 'lg:hidden' : ''
                          }`}
                        >
                          {item.children.map((sub) => {
                            const SubIcon = sub.Icon;
                            const subActive = sub.matchPrefixes.some((p) => pathname.startsWith(p));
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                                  subActive
                                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70'
                                }`}
                              >
                                <SubIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{sub.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : item.matchPrefixes.some((p) => pathname.startsWith(p));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      active
                        ? 'bg-indigo-50/90 border-indigo-200 text-indigo-950 shadow-2xs dark:bg-indigo-500/15 dark:border-indigo-500/40 dark:text-white'
                        : 'border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                      <div
                        className={`text-sm font-bold truncate ${
                          active ? 'text-indigo-700 dark:text-indigo-300' : ''
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.desc}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <Link
              href="/"
              target="_blank"
              title="Open Public App Showcase"
              className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors ${
                collapsed ? 'lg:justify-center lg:px-0' : 'justify-between'
              }`}
            >
              <span className={collapsed ? 'lg:hidden' : ''}>Public App Website</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            </Link>

            {currentAdmin && (
              <div
                title={`${currentAdmin.name} (${currentAdmin.role})`}
                className={`bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex items-center gap-2 ${
                  collapsed ? 'lg:justify-center' : 'justify-between'
                }`}
              >
                <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {currentAdmin.name}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate">
                    @{currentAdmin.username}
                  </div>
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-500/30 shrink-0">
                  {collapsed ? currentAdmin.role.slice(0, 2) : currentAdmin.role}
                </span>
              </div>
            )}

            <button
              onClick={() => setConfirmLogoutOpen(true)}
              disabled={loggingOut}
              title="Sign Out"
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 border border-slate-200 hover:border-rose-200 dark:bg-slate-800 dark:hover:bg-rose-600/20 dark:hover:text-rose-300 dark:border-slate-700 dark:hover:border-rose-500/40 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </span>
            </button>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">{children}</div>
      </div>

      <ConfirmModal
        open={confirmLogoutOpen}
        title="Sign Out?"
        message="Are you sure you want to sign out of Math English Expert Dashboard?"
        confirmLabel="Yes, Sign Out"
        tone="danger"
        busy={loggingOut}
        onCancel={() => setConfirmLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </MobileSidebarContext.Provider>
  );
}
