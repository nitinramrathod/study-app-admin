'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutDashboard, LogIn } from 'lucide-react';

export function HeaderAuthButton({ initialLoggedIn = false }: { initialLoggedIn?: boolean }) {
  const [loggedIn, setLoggedIn] = useState(initialLoggedIn);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/me', { cache: 'no-store' })
      .then((res) => {
        if (active) setLoggedIn(res.ok);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const href = loggedIn ? '/admin' : '/login';
  const label = loggedIn ? 'Dashboard' : 'Login';
  const Icon = loggedIn ? LayoutDashboard : LogIn;

  return (
    <div className="relative group shrink-0">
      <Link
        href={href}
        aria-label={label}
        title={label}
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-colors"
      >
        <Icon className="w-4 h-4" />
      </Link>

      <span
        role="tooltip"
        className="pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shadow-lg border border-slate-700 z-50"
      >
        {label}
      </span>
    </div>
  );
}
