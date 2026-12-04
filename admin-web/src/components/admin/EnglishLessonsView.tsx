'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Eye, EyeOff, Gamepad2, MessageSquareQuote, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type { EnglishLessonPayload, StandardNumber } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

type ConfirmAction =
  | { type: 'PUBLISH'; lesson: EnglishLessonPayload }
  | { type: 'DELETE'; lesson: EnglishLessonPayload };

export function EnglishLessonsView({ showSectionNav = false }: { showSectionNav?: boolean }) {
  const [filterStd, setFilterStd] = useState<string>('all');
  const [lessons, setLessons] = useState<EnglishLessonPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmAction | null>(null);
  const [busy, setBusy] = useState(false);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/english/lessons?standard=${filterStd}`);
      const data = await res.json();
      if (data.ok) setLessons(data.lessons);
    } finally {
      setLoading(false);
    }
  }, [filterStd]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/english/lessons?standard=${filterStd}`)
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
        await fetch('/api/admin/english/lessons', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: pendingConfirm.lesson.slug,
            isPublished: !(pendingConfirm.lesson.isPublished ?? true),
          }),
        });
      } else {
        await fetch(
          `/api/admin/english/lessons?slug=${encodeURIComponent(pendingConfirm.lesson.slug)}`,
          { method: 'DELETE' }
        );
      }
      setPendingConfirm(null);
      await loadLessons();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title={showSectionNav ? 'English Curriculum & Games' : 'English Grammar & Lessons'}
      subtitle="Manage bilingual (English & Hindi) grammar lessons, daily vocabulary, and English mini-game questions"
    >
      {showSectionNav && (
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <Link
            href="/admin/english/lessons"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-extrabold shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lessons (Default List)</span>
          </Link>
          <Link
            href="/admin/english/vocabulary"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 text-slate-700 hover:text-violet-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-colors"
          >
            <MessageSquareQuote className="w-3.5 h-3.5" />
            <span>Daily Vocabulary</span>
          </Link>
          <Link
            href="/admin/english/games"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-violet-50 text-slate-700 hover:text-violet-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 text-xs font-bold transition-colors"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>English Games</span>
          </Link>
        </div>
      )}

      <div className="bg-violet-50 border border-violet-200 dark:bg-violet-950/40 dark:border-violet-500/40 rounded-2xl p-4 mb-5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <strong className="text-violet-700 dark:text-violet-300">Where this appears in Mobile App:</strong>{' '}
        Switch to <strong>English → Grammar &amp; Lessons → Standard 1–10</strong>. Published
        lessons appear automatically with a <span className="text-sky-700 dark:text-sky-300 font-semibold">Cloud OTA</span> badge.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStd('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              filterStd === 'all'
                ? 'bg-violet-600 border-violet-500 dark:border-violet-400 text-white'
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
                  ? 'bg-violet-600 border-violet-500 dark:border-violet-400 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Std {s}
            </button>
          ))}
        </div>

        <Link
          href="/admin/english/lessons/new"
          className="inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New English Lesson</span>
        </Link>
      </div>

      <DataTable
        rows={lessons}
        loading={loading}
        getRowKey={(l) => l.slug}
        getSearchText={(l) => `${l.slug} ${l.title.en} ${l.title.hi} ${l.summary?.en || ''}`}
        getIsPublished={(l) => l.isPublished ?? true}
        searchPlaceholder="Search English lessons by title or slug..."
        emptyMessage="No English lessons in MongoDB for this filter yet. Click '+ Add New English Lesson' to create one."
        defaultSortKey="standard"
        columns={[
          {
            key: 'standard',
            label: 'Std / Ch',
            sortValue: (l) => l.standard * 100 + l.chapterNumber,
            render: (l) => (
              <span className="text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200 dark:border-transparent dark:bg-violet-950 dark:text-violet-300 px-2.5 py-1 rounded-full whitespace-nowrap">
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
            sortValue: (l) => (l.isPublished ?? true ? 1 : 0),
            render: (l) => {
              const pub = l.isPublished ?? true;
              return (
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    pub
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-500/30'
                      : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-500/30'
                  }`}
                >
                  {pub ? 'Published' : 'Unpublished'}
                </span>
              );
            },
          },
          {
            key: 'actions',
            label: 'Actions',
            align: 'right',
            render: (l) => {
              const pub = l.isPublished ?? true;
              return (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    onClick={() => setPendingConfirm({ type: 'PUBLISH', lesson: l })}
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      pub
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/70 dark:hover:bg-amber-900 dark:text-amber-300'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300'
                    }`}
                  >
                    {pub ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{pub ? 'Unpublish' : 'Publish'}</span>
                  </button>
                  <Link
                    href={`/admin/english/lessons/new?slug=${encodeURIComponent(l.slug)}`}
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
              );
            },
          },
        ]}
      />

      <ConfirmModal
        open={Boolean(pendingConfirm)}
        busy={busy}
        title={
          pendingConfirm?.type === 'DELETE'
            ? 'Delete English Lesson?'
            : (pendingConfirm?.lesson.isPublished ?? true)
            ? 'Unpublish English Lesson?'
            : 'Publish English Lesson?'
        }
        message={
          pendingConfirm?.type === 'DELETE'
            ? `Are you sure you want to permanently delete "${pendingConfirm.lesson.title.en}"?`
            : (pendingConfirm?.lesson.isPublished ?? true)
            ? `Unpublishing "${pendingConfirm?.lesson.title.en}" will hide it from mobile apps on the next sync.`
            : `Publishing "${pendingConfirm?.lesson.title.en}" will make it visible to mobile apps.`
        }
        confirmLabel={
          pendingConfirm?.type === 'DELETE'
            ? 'Yes, Delete'
            : (pendingConfirm?.lesson.isPublished ?? true)
            ? 'Yes, Unpublish'
            : 'Yes, Publish'
        }
        tone={
          pendingConfirm?.type === 'DELETE'
            ? 'danger'
            : (pendingConfirm?.lesson.isPublished ?? true)
            ? 'warning'
            : 'success'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmed}
      />
    </AdminShell>
  );
}
