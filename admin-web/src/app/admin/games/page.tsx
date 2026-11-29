'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type {
  EnglishGameLevel,
  EnglishGameQuestionPayload,
  EnglishGameType,
  StandardNumber,
} from '../../../../../shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const GAME_TYPES: { key: EnglishGameType; label: string }[] = [
  { key: 'MISSING_WORD', label: 'Find the Missing Word' },
  { key: 'SPELLING_MASTER', label: 'Spelling Master' },
  { key: 'MEANING_MATCH', label: 'English ↔ Hindi Match' },
  { key: 'IMAGE_GUESS', label: 'Guess the Picture' },
];

function createEmptyGameItem(seed = '1'): EnglishGameQuestionPayload {
  return {
    id: `eng_ota_${seed}`,
    standard: 5,
    level: 1,
    gameType: 'MISSING_WORD',
    prompt: { en: 'Find the Missing Word:', hi: 'सही शब्द चुनें:' },
    questionText: '',
    imageEmoji: '',
    hint: { en: '', hi: '' },
    options: ['', '', '', ''],
    correctAnswer: '',
    explanation: { en: '', hi: '' },
    version: 1,
  };
}

export default function AdminGamesPage() {
  const [filterStd, setFilterStd] = useState<string>('all');
  const [items, setItems] = useState<EnglishGameQuestionPayload[]>([]);
  const [draft, setDraft] = useState<EnglishGameQuestionPayload>(createEmptyGameItem());
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<
    { type: 'PUBLISH' | 'DELETE'; item: EnglishGameQuestionPayload } | null
  >(null);
  const [busy, setBusy] = useState(false);

  const loadGames = useCallback(async () => {
    const res = await fetch(`/api/admin/english/games?standard=${filterStd}`);
    const data = await res.json();
    if (data.ok) setItems(data.items);
  }, [filterStd]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/english/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatusMsg('✓ Game question saved to MongoDB!');
        setDraft(createEmptyGameItem());
        await loadGames();
      } else {
        setStatusMsg(`✕ ${data.error || 'Failed to save question'}`);
      }
    } finally {
      setSaving(false);
    }
  };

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
      title="English Mini-Game Question Bank"
      subtitle="Add custom questions for Missing Word, Spelling Master, Meaning Match, and Guess the Picture"
    >
      <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-4 mb-6 text-xs text-slate-300">
        <strong className="text-emerald-300">Where this appears in Mobile App:</strong>{' '}
        English → <strong>English Mini-Games</strong>. Synced questions for the selected Standard,
        Level, and Game Type are mixed in first during gameplay.
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mb-6">
        <button
          onClick={() => setFilterStd('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
            filterStd === 'all'
              ? 'bg-emerald-600 border-emerald-400 text-white'
              : 'bg-slate-900 border-slate-800 text-slate-400'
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
                ? 'bg-emerald-600 border-emerald-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            Std {s}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <DataTable
          rows={items}
          getRowKey={(g) => g.id}
          getSearchText={(g) => `${g.id} ${g.gameType} ${g.questionText} ${g.correctAnswer}`}
          getIsPublished={(g) => g.isPublished ?? true}
          searchPlaceholder="Search game questions..."
          emptyMessage="No custom game questions added for this filter yet."
          defaultSortKey="standard"
          columns={[
            {
              key: 'standard',
              label: 'Std / Lvl',
              sortValue: (g) => g.standard * 10 + g.level,
              render: (g) => (
                <span className="text-xs font-bold bg-emerald-950 text-emerald-300 px-2.5 py-1 rounded-full whitespace-nowrap">
                  Std {g.standard} • L{g.level}
                </span>
              ),
            },
            {
              key: 'gameType',
              label: 'Game Type',
              sortValue: (g) => g.gameType,
              render: (g) => (
                <span className="text-xs font-semibold text-sky-300">{g.gameType}</span>
              ),
            },
            {
              key: 'questionText',
              label: 'Question & Answer',
              sortValue: (g) => g.questionText,
              render: (g) => (
                <div>
                  <div className="font-bold text-white text-sm">{g.questionText}</div>
                  <div className="text-xs text-emerald-400">Answer: {g.correctAnswer}</div>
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
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-950 text-amber-400 border border-amber-500/30'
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
                      className={`text-xs px-2.5 py-1 rounded-lg font-bold ${
                        pub
                          ? 'bg-amber-950/70 hover:bg-amber-900 text-amber-300'
                          : 'bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300'
                      }`}
                    >
                      {pub ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      onClick={() => setDraft(g)}
                      className="text-xs bg-sky-900/60 hover:bg-sky-800 text-sky-300 px-2.5 py-1 rounded-lg font-bold"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setPendingConfirm({ type: 'DELETE', item: g })}
                      className="text-xs bg-rose-950/60 hover:bg-rose-900 text-rose-300 px-2.5 py-1 rounded-lg font-bold"
                    >
                      Delete
                    </button>
                  </div>
                );
              },
            },
          ]}
        />

        <form
          onSubmit={handleSave}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white">Add / Edit Game Question</h3>
            <button
              type="button"
              onClick={() => setDraft(createEmptyGameItem())}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              Reset Form
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Question ID *</label>
              <input
                required
                value={draft.id}
                onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Game Type *</label>
              <select
                value={draft.gameType}
                onChange={(e) =>
                  setDraft({ ...draft, gameType: e.target.value as EnglishGameType })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                {GAME_TYPES.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Standard &amp; Level
              </label>
              <div className="flex gap-2">
                <select
                  value={draft.standard}
                  onChange={(e) =>
                    setDraft({ ...draft, standard: Number(e.target.value) as StandardNumber })
                  }
                  className="w-1/2 bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-xs text-white"
                >
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>
                      Std {s}
                    </option>
                  ))}
                </select>
                <select
                  value={draft.level}
                  onChange={(e) =>
                    setDraft({ ...draft, level: Number(e.target.value) as EnglishGameLevel })
                  }
                  className="w-1/2 bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-xs text-white"
                >
                  {[1, 2, 3].map((l) => (
                    <option key={l} value={l}>
                      L{l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Prompt (English)</label>
              <input
                value={draft.prompt.en}
                onChange={(e) =>
                  setDraft({ ...draft, prompt: { ...draft.prompt, en: e.target.value } })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Prompt (Hindi)</label>
              <input
                value={draft.prompt.hi}
                onChange={(e) =>
                  setDraft({ ...draft, prompt: { ...draft.prompt, hi: e.target.value } })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Question / Clue Text *
            </label>
            <input
              required
              value={draft.questionText}
              onChange={(e) => setDraft({ ...draft, questionText: e.target.value })}
              placeholder="e.g. She ___ to school every day."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(draft.options || ['', '', '', '']).map((opt, idx) => (
              <div key={idx}>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Option {idx + 1}
                </label>
                <input
                  value={opt}
                  onChange={(e) => {
                    const opts = [...(draft.options || ['', '', '', ''])];
                    opts[idx] = e.target.value;
                    setDraft({ ...draft, options: opts });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Exact Correct Answer *
            </label>
            <input
              required
              value={draft.correctAnswer}
              onChange={(e) => setDraft({ ...draft, correctAnswer: e.target.value })}
              placeholder="Must match one of the 4 options above"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-300 font-bold"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Explanation (English)
              </label>
              <input
                value={draft.explanation.en}
                onChange={(e) =>
                  setDraft({ ...draft, explanation: { ...draft.explanation, en: e.target.value } })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Explanation (Hindi)
              </label>
              <input
                value={draft.explanation.hi}
                onChange={(e) =>
                  setDraft({ ...draft, explanation: { ...draft.explanation, hi: e.target.value } })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
          >
            {saving ? 'Saving...' : 'Save Game Question'}
          </button>

          {statusMsg && (
            <div className="text-xs font-bold text-emerald-300 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              {statusMsg}
            </div>
          )}
        </form>
      </div>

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
