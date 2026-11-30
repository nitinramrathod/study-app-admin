'use client';

import type { ReactNode } from 'react';
import { useAdminMobileMenu } from '@/components/AdminLayoutClient';

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const { openMobileMenu } = useAdminMobileMenu();

  return (
    <>
      <header className="sticky top-0 z-20 bg-slate-950/90 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={openMobileMenu}
            className="lg:hidden px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-sm font-bold shrink-0"
          >
            ☰ Menu
          </button>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-white truncate">{title}</h2>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{subtitle}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">{children}</main>
    </>
  );
}
