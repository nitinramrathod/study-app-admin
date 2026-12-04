'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type { StandardNumber, VocabularyWordPayload } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function AdminVocabularyPage() {
  const [filterStd, setFilterStd] = useState<string>('all');
  const [words, setWords] = useState<VocabularyWordPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingConfirm, setPendingConfirm] = useState<
    { type: 'PUBLISH' | 'DELETE'; word: VocabularyWordPayload } | null
  >(null);
  const [busy, setBusy] = useState(false);

  const loadWords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/english/vocab?standard=${filterStd}`);
      const data = await res.json();
      if (data.ok) setWords(data.words);
    } finally {
      setLoading(false);
    }
  }, [filterStd]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/english/vocab?standard=${filterStd}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) setWords(data.words);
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
        await fetch('/api/admin/english/vocab', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: pendingConfirm.word.slug,
            isPublished: !(pendingConfirm.word.isPublished ?? true),
          }),
        });
      } else {
        await fetch(
          `/api/admin/english/vocab?slug=${encodeURIComponent(pendingConfirm.word.slug)}`,
          { method: 'DELETE' }
        );
      }
      setPendingConfirm(null);
      await loadWords();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="Daily Vocabulary (5 Examples)"
      subtitle="Manage English words with Hindi meanings, pronunciation, and 5 example sentences"
    >
      <div className="bg-cyan-50 border border-cyan-200 dark:bg-cyan-950/40 dark:border-cyan-500/40 rounded-2xl p-4 mb-5 text-xs text-slate-700 dark:text-slate-300">
        <strong className="text-cyan-700 dark:text-cyan-300">Where this appears in Mobile App:</strong>{' '}
        English → <strong>Daily Vocabulary</strong> &amp; the <strong>Daily English Practice</strong>{' '}
        streak card. Each word displays its 5 bilingual example sentences with audio pronunciation.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStd('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              filterStd === 'all'
                ? 'bg-cyan-600 border-cyan-500 dark:border-cyan-400 text-white'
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
                  ? 'bg-cyan-600 border-cyan-500 dark:border-cyan-400 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Std {s}
            </button>
          ))}
        </div>

        <Link
          href="/admin/english/vocabulary/new"
          className="inline-flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Vocabulary Word</span>
        </Link>
      </div>

      <DataTable
        rows={words}
        loading={loading}
        getRowKey={(w) => w.slug}
        getSearchText={(w) => `${w.slug} ${w.word} ${w.hindiMeaning} ${w.partOfSpeech}`}
        getIsPublished={(w) => w.isPublished ?? true}
        searchPlaceholder="Search vocabulary words..."
        emptyMessage="No cloud vocabulary words added for this filter yet. Click '+ Add New Vocabulary Word' to create one."
        defaultSortKey="standard"
        columns={[
          {
            key: 'standard',
            label: 'Std',
            sortValue: (w) => w.standard,
            render: (w) => (
              <span className="text-xs font-bold bg-cyan-50 text-cyan-700 border border-cyan-200 dark:border-transparent dark:bg-cyan-950 dark:text-cyan-300 px-2.5 py-1 rounded-full whitespace-nowrap">
                Std {w.standard}
              </span>
            ),
          },
          {
            key: 'word',
            label: 'Word & Meaning',
            sortValue: (w) => w.word,
            render: (w) => (
              <div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {w.word} <span className="text-xs text-slate-500 dark:text-slate-400">({w.partOfSpeech})</span>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300">{w.hindiMeaning}</div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">{w.slug}</div>
              </div>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            sortValue: (w) => (w.isPublished ?? true ? 1 : 0),
            render: (w) => {
              const pub = w.isPublished ?? true;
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
            render: (w) => {
              const pub = w.isPublished ?? true;
              return (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    onClick={() => setPendingConfirm({ type: 'PUBLISH', word: w })}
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
                    href={`/admin/english/vocabulary/new?slug=${encodeURIComponent(w.slug)}`}
                    className="inline-flex items-center gap-1 text-xs bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/60 dark:hover:bg-sky-800 dark:text-sky-300 px-2.5 py-1 rounded-lg font-bold"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </Link>
                  <button
                    onClick={() => setPendingConfirm({ type: 'DELETE', word: w })}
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
            ? 'Delete Vocabulary Word?'
            : (pendingConfirm?.word.isPublished ?? true)
            ? 'Unpublish Vocabulary Word?'
            : 'Publish Vocabulary Word?'
        }
        message={
          pendingConfirm?.type === 'DELETE'
            ? `Are you sure you want to delete "${pendingConfirm.word.word}"?`
            : (pendingConfirm?.word.isPublished ?? true)
            ? `Unpublishing "${pendingConfirm?.word.word}" will hide it from mobile apps.`
            : `Publishing "${pendingConfirm?.word.word}" will make it visible in mobile apps.`
        }
        confirmLabel={
          pendingConfirm?.type === 'DELETE'
            ? 'Yes, Delete'
            : (pendingConfirm?.word.isPublished ?? true)
            ? 'Yes, Unpublish'
            : 'Yes, Publish'
        }
        tone={
          pendingConfirm?.type === 'DELETE'
            ? 'danger'
            : (pendingConfirm?.word.isPublished ?? true)
            ? 'warning'
            : 'success'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmed}
      />
    </AdminShell>
  );
}
