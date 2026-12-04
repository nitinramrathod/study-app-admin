'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type { EnglishGameQuestionPayload, StandardNumber } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function AdminGamesPage() {
  const [filterStd, setFilterStd] = useState<string>('all');
  const [items, setItems] = useState<EnglishGameQuestionPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingConfirm, setPendingConfirm] = useState<{
    type: 'PUBLISH' | 'DELETE';
    item: EnglishGameQuestionPayload;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadGames = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/english/games?standard=${filterStd}`);
      const data = await res.json();
      if (data.ok) setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, [filterStd]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/english/games?standard=${filterStd}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) setItems(data.items);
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
        await fetch('/api/admin/english/games', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: pendingConfirm.item.id,
            isPublished: !(pendingConfirm.item.isPublished ?? true),
          }),
        });
      } else {
        await fetch(
          `/api/admin/english/games?id=${encodeURIComponent(pendingConfirm.item.id)}`,
          { method: 'DELETE' }
        );
      }
      setPendingConfirm(null);
      await loadGames();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell
      title="English Game Question Bank"
      subtitle="Manage questions for Missing Word, Spelling Master, Meaning Match, and Guess the Picture"
    >
      <div className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-500/40 rounded-2xl p-4 mb-5 text-xs text-slate-700 dark:text-slate-300">
        <strong className="text-emerald-700 dark:text-emerald-300">Where this appears in Mobile App:</strong>{' '}
        English → <strong>English Games</strong>. Synced questions for the selected Standard,
        Level, and Game Type are mixed in first during gameplay.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStd('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              filterStd === 'all'
                ? 'bg-emerald-600 border-emerald-500 dark:border-emerald-400 text-white'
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
                  ? 'bg-emerald-600 border-emerald-500 dark:border-emerald-400 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Std {s}
            </button>
          ))}
        </div>

        <Link
          href="/admin/english/games/new"
          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Game Question</span>
        </Link>
      </div>

      <DataTable
        rows={items}
        loading={loading}
        getRowKey={(g) => g.id}
        getSearchText={(g) => `${g.id} ${g.gameType} ${g.questionText} ${g.correctAnswer}`}
        getIsPublished={(g) => g.isPublished ?? true}
        searchPlaceholder="Search game questions..."
        emptyMessage="No custom game questions added for this filter yet. Click '+ Add New Game Question' to create one."
        defaultSortKey="standard"
        columns={[
          {
            key: 'standard',
            label: 'Std / Lvl',
            sortValue: (g) => g.standard * 10 + g.level,
            render: (g) => (
              <span className="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:border-transparent dark:bg-emerald-950 dark:text-emerald-300 px-2.5 py-1 rounded-full whitespace-nowrap">
                Std {g.standard} • L{g.level}
              </span>
            ),
          },
          {
            key: 'gameType',
            label: 'Game Type',
            sortValue: (g) => g.gameType,
            render: (g) => (
              <span className="text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                {g.gameType}
              </span>
            ),
          },
          {
            key: 'questionText',
            label: 'Question & Answer',
            sortValue: (g) => g.questionText,
            render: (g) => (
              <div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {g.imageEmoji ? `${g.imageEmoji} ` : ''}
                  {g.questionText}
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-400">Answer: {g.correctAnswer}</div>
              </div>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            sortValue: (g) => (g.isPublished ?? true ? 1 : 0),
            render: (g) => {
              const pub = g.isPublished ?? true;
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
            render: (g) => {
              const pub = g.isPublished ?? true;
              return (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    onClick={() => setPendingConfirm({ type: 'PUBLISH', item: g })}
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
                    href={`/admin/english/games/new?id=${encodeURIComponent(g.id)}`}
                    className="inline-flex items-center gap-1 text-xs bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/60 dark:hover:bg-sky-800 dark:text-sky-300 px-2.5 py-1 rounded-lg font-bold"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </Link>
                  <button
                    onClick={() => setPendingConfirm({ type: 'DELETE', item: g })}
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
            ? 'Delete Game Question?'
            : (pendingConfirm?.item.isPublished ?? true)
            ? 'Unpublish Game Question?'
            : 'Publish Game Question?'
        }
        message={
          pendingConfirm?.type === 'DELETE'
            ? `Are you sure you want to delete "${pendingConfirm.item.questionText}"?`
            : (pendingConfirm?.item.isPublished ?? true)
            ? `Unpublishing "${pendingConfirm?.item.questionText}" will hide it from mobile apps.`
            : `Publishing "${pendingConfirm?.item.questionText}" will make it active in mobile apps.`
        }
        confirmLabel={
          pendingConfirm?.type === 'DELETE'
            ? 'Yes, Delete'
            : (pendingConfirm?.item.isPublished ?? true)
            ? 'Yes, Unpublish'
            : 'Yes, Publish'
        }
        tone={
          pendingConfirm?.type === 'DELETE'
            ? 'danger'
            : (pendingConfirm?.item.isPublished ?? true)
            ? 'warning'
            : 'success'
        }
        onCancel={() => setPendingConfirm(null)}
        onConfirm={executeConfirmed}
      />
    </AdminShell>
  );
}
