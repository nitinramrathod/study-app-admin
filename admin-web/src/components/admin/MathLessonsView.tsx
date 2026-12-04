'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator, Eye, EyeOff, Gamepad2, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type { StandardNumber, StudyLessonPayload } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

type ConfirmAction =
  | { type: 'PUBLISH'; lesson: StudyLessonPayload }
  | { type: 'DELETE'; lesson: StudyLessonPayload };

export function MathLessonsView({ showSectionNav = false }: { showSectionNav?: boolean }) {
  const [lessons, setLessons] = useState<StudyLessonPayload[]>([]);
  const [filterStd, setFilterStd] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchLessons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/lessons?standard=${filterStd}`);
      const data = await res.json();
      if (data.ok) setLessons(data.lessons);
    } finally {
      setLoading(false);
    }
  }, [filterStd]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/lessons?standard=${filterStd}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) setLessons(data.lessons);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterStd]);

  const executeConfirmed = async () => {
    if (!pendingConfirm) return;
    setBusy(true);
    try {
      if (pendingConfirm.type === 'PUBLISH') {
        await fetch(`/api/admin/lessons/${pendingConfirm.lesson.slug}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isPublished: !pendingConfirm.lesson.isPublished }),
        });
      } else {
        await fetch(`/api/admin/lessons/${pendingConfirm.lesson.slug}`, { method: 'DELETE' });
      }
      setPendingConfirm(null);
      await fetchLessons();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title={showSectionNav ? 'Math Curriculum & Games' : 'Math Study Lessons'}
      subtitle="Manage bilingual (EN / HI) math chapters, formulas, solved examples, 100-level rules, and Math Arena games"
    >
      {showSectionNav && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <Link
            href="/admin/math/lessons"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold shadow-xs"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Lessons (Default List)</span>
          </Link>
          <Link
            href="/admin/math/levels"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Levels (1–100 Rules)</span>
          </Link>
          <Link
            href="/admin/math/games"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Math Games</span>
          </Link>
        </div>
      )}

      <div className="bg-indigo-50 border border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-500/40 rounded-2xl p-4 mb-5 text-xs text-slate-700 dark:text-slate-300">
        <strong className="text-indigo-700 dark:text-indigo-300">Where this appears in Mobile App:</strong>{' '}
        Mathematics → <strong>Study Room</strong> → Standard 1–10. Published lessons appear with a{' '}
        <span className="text-sky-700 dark:text-sky-300 font-semibold">Cloud OTA</span> badge and award Study Points when completed.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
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

        <Link
          href="/admin/math/lessons/new"
          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Math Lesson</span>
        </Link>
      </div>

      <DataTable
        rows={lessons}
        loading={loading}
        getRowKey={(l) => l.slug}
        getSearchText={(l) => `${l.slug} ${l.title.en} ${l.title.hi} ${l.summary.en}`}
        getIsPublished={(l) => Boolean(l.isPublished)}
        searchPlaceholder="Search math lessons by title or slug..."
        emptyMessage="No extra OTA math lessons yet. Click '+ Add New Math Lesson' to create one."
        defaultSortKey="standard"
        columns={[
          {
            key: 'standard',
            label: 'Std / Ch',
            sortValue: (l) => l.standard * 100 + l.chapterNumber,
            render: (l) => (
              <span className="text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:border-transparent dark:bg-indigo-950 dark:text-indigo-300 px-2.5 py-1 rounded-full whitespace-nowrap">
                Std {l.standard} • Ch {l.chapterNumber}
              </span>
            ),
          },
          {
            key: 'title',
            label: 'Lesson Title (EN / HI)',
            sortValue: (l) => l.title.en,
            render: (l) => (
              <div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">{l.title.en}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">{l.title.hi}</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">{l.slug}</div>
              </div>
            ),
          },
          {
            key: 'version',
            label: 'Ver',
            sortValue: (l) => l.version,
            render: (l) => <span className="text-xs text-slate-500 dark:text-slate-400">v{l.version}</span>,
          },
          {
            key: 'status',
            label: 'Status',
            sortValue: (l) => (l.isPublished ? 1 : 0),
            render: (l) => (
              <span
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                  l.isPublished
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-500/30'
                    : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-500/30'
                }`}
              >
                {l.isPublished ? 'Published' : 'Unpublished'}
              </span>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            align: 'right',
            render: (l) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  onClick={() => setPendingConfirm({ type: 'PUBLISH', lesson: l })}
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    l.isPublished
                      ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/70 dark:hover:bg-amber-900 dark:text-amber-300'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300'
                  }`}
                >
                  {l.isPublished ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{l.isPublished ? 'Unpublish' : 'Publish'}</span>
                </button>
                <Link
                  href={`/admin/math/lessons/new?slug=${encodeURIComponent(l.slug)}`}
                  className="inline-flex items-center gap-1 text-xs bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/60 dark:hover:bg-sky-800 dark:text-sky-300 px-2.5 py-1 rounded-lg font-bold"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </Link>
                <button
                  onClick={() => setPendingConfirm({ type: 'DELETE', lesson: l })}
                  className="inline-flex items-center gap-1 text-xs bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/60 dark:hover:bg-rose-900 dark:text-rose-300 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            ),
          },
        ]}
      />

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        busy={busy}
        title={
          pendingConfirm?.type === 'DELETE'
            ? 'Delete Math Lesson?'
            : pendingConfirm?.lesson.isPublished
            ? 'Unpublish Math Lesson?'
            : 'Publish Math Lesson?'
        }
        message={
          pendingConfirm?.type === 'DELETE'
            ? `Are you sure you want to permanently delete "${pendingConfirm.lesson.title.en}"?`
            : pendingConfirm?.lesson.isPublished
            ? `Unpublishing "${pendingConfirm?.lesson.title.en}" will hide it from mobile apps on the next sync.`
            : `Publishing "${pendingConfirm?.lesson.title.en}" will make it visible to mobile apps.`
        }
        confirmLabel={
          pendingConfirm?.type === 'DELETE'
            ? 'Yes, Delete'
            : pendingConfirm?.lesson.isPublished
            ? 'Yes, Unpublish'
            : 'Yes, Publish'
        }
        tone={
          pendingConfirm?.type === 'DELETE'
            ? 'danger'
            : pendingConfirm?.lesson.isPublished
            ? 'warning'
            : 'success'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmed}
      />
    </AdminShell>
  );
}
