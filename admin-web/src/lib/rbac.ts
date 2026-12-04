export type AdminRole = 'SUPER_ADMIN' | 'CONTENT_ADMIN' | 'EDITOR' | 'VIEWER';

export type AdminModuleKey =
  | 'overview'
  | 'math_lessons'
  | 'math_levels'
  | 'english_lessons'
  | 'vocabulary'
  | 'english_games'
  | 'students'
  | 'admin_users';

export const ALL_ADMIN_MODULES: {
  key: AdminModuleKey;
  label: string;
  description: string;
  href: string;
}[] = [
  { key: 'overview', label: 'Dashboard Overview', description: 'View stats & sync guide', href: '/admin' },
  { key: 'math_lessons', label: 'Math Lessons', description: 'Create & publish math chapters', href: '/admin/math/lessons' },
  { key: 'math_levels', label: 'Math Levels & Games', description: '100-level rules & math arena games', href: '/admin/math/levels' },
  { key: 'english_lessons', label: 'English Lessons', description: 'Create & publish grammar lessons', href: '/admin/english/lessons' },
  { key: 'vocabulary', label: 'Daily Vocabulary', description: 'Manage words & 5 examples', href: '/admin/english/vocabulary' },
  { key: 'english_games', label: 'English Games', description: 'Manage mini-game questions', href: '/admin/english/games' },
  { key: 'students', label: 'Students & Scores', description: 'View synced student profiles', href: '/admin/leaderboard' },
  { key: 'admin_users', label: 'Admin Users & Roles', description: 'Super Admin RBAC management', href: '/admin/users' },
];

export const ALL_MODULE_KEYS: AdminModuleKey[] = ALL_ADMIN_MODULES.map((m) => m.key);

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminModuleKey[]> = {
  SUPER_ADMIN: ALL_MODULE_KEYS,
  CONTENT_ADMIN: [
    'overview',
    'math_lessons',
    'math_levels',
    'english_lessons',
    'vocabulary',
    'english_games',
    'students',
  ],
  EDITOR: [
    'overview',
    'math_lessons',
    'math_levels',
    'english_lessons',
    'vocabulary',
    'english_games',
  ],
  VIEWER: ['overview', 'students'],
};

export function requiredModuleForPath(pathname: string): AdminModuleKey | null {
  if (pathname === '/admin' || pathname === '/api/admin/overview') return 'overview';
  if (
    pathname.startsWith('/admin/math/levels') ||
    pathname.startsWith('/admin/math/games') ||
    pathname.startsWith('/admin/math-levels') ||
    pathname.startsWith('/api/admin/math-levels')
  ) {
    return 'math_levels';
  }
  if (
    pathname.startsWith('/admin/math') ||
    pathname.startsWith('/admin/lessons') ||
    pathname.startsWith('/api/admin/lessons')
  ) {
    return 'math_lessons';
  }
  if (
    pathname.startsWith('/admin/english/vocabulary') ||
    pathname.startsWith('/admin/vocabulary') ||
    pathname.startsWith('/api/admin/english/vocab')
  ) {
    return 'vocabulary';
  }
  if (
    pathname.startsWith('/admin/english/games') ||
    pathname.startsWith('/admin/games') ||
    pathname.startsWith('/api/admin/english/games')
  ) {
    return 'english_games';
  }
  if (
    pathname.startsWith('/admin/english') ||
    pathname.startsWith('/api/admin/english/lessons')
  ) {
    return 'english_lessons';
  }
  if (pathname.startsWith('/admin/leaderboard') || pathname.startsWith('/api/admin/leaderboard')) {
    return 'students';
  }
  if (pathname.startsWith('/admin/users') || pathname.startsWith('/api/admin/users')) {
    return 'admin_users';
  }
  return null;
}

export function hasModuleAccess(
  role: AdminRole,
  permissions: AdminModuleKey[],
  moduleKey: AdminModuleKey | null
): boolean {
  if (!moduleKey) return true;
  if (role === 'SUPER_ADMIN') return true;
  if (moduleKey === 'math_levels' && permissions.includes('math_lessons')) return true;
  return permissions.includes(moduleKey);
}
