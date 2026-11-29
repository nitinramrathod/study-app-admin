'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';
import type { StandardNumber, VocabularyWordPayload } from '../../../../../shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function createEmptyWord(seed = '1'): VocabularyWordPayload {
  return {
    slug: `vocab-${seed}`,
    standard: 5,
    word: '',
    partOfSpeech: 'Noun',
    pronunciation: '',
    hindiMeaning: '',
    examples: Array.from({ length: 5 }, () => ({ en: '', hi: '' })),
    isPublished: true,
    version: 1,
  };
}

export default function AdminVocabularyPage() {
  const [filterStd, setFilterStd] = useState<string>('all');
  const [words, setWords] = useState<VocabularyWordPayload[]>([]);
  const [draft, setDraft] = useState<VocabularyWordPayload>(createEmptyWord());
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<
    { type: 'PUBLISH' | 'DELETE'; word: VocabularyWordPayload } | null
  >(null);
  const [busy, setBusy] = useState(false);

  const loadWords = useCallback(async () => {
    const res = await fetch(`/api/admin/english/vocab?standard=${filterStd}`);
    const data = await res.json();
    if (data.ok) setWords(data.words);
  }, [filterStd]);

  useEffect(() => {
    loadWords();
  }, [loadWords]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/english/vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatusMsg('✓ Vocabulary word saved to MongoDB!');
        setDraft(createEmptyWord());
        await loadWords();
      } else {
        setStatusMsg(`✕ ${data.error || 'Failed to save word'}`);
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
      subtitle="Add English words with Hindi meanings, pronunciation, and 5 example sentences"
    >
      <div className="bg-cyan-950/40 border border-cyan-500/40 rounded-2xl p-4 mb-6 text-xs text-slate-300">
        <strong className="text-cyan-300">Where this appears in Mobile App:</strong>{' '}
        English → <strong>Daily Vocabulary</strong> &amp; the <strong>Daily English Practice</strong>{' '}
        streak card. Each word displays its 5 bilingual example sentences with audio pronunciation.
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mb-6">
        <button
          onClick={() => setFilterStd('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
            filterStd === 'all'
              ? 'bg-cyan-600 border-cyan-400 text-white'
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
                ? 'bg-cyan-600 border-cyan-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            Std {s}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <DataTable
          rows={words}
          getRowKey={(w) => w.slug}
          getSearchText={(w) => `${w.slug} ${w.word} ${w.hindiMeaning} ${w.partOfSpeech}`}
          getIsPublished={(w) => w.isPublished ?? true}
          searchPlaceholder="Search vocabulary words..."
          emptyMessage="No cloud vocabulary words added for this filter yet."
          defaultSortKey="standard"
          columns={[
            {
              key: 'standard',
              label: 'Std',
              sortValue: (w) => w.standard,
              render: (w) => (
                <span className="text-xs font-bold bg-cyan-950 text-cyan-300 px-2.5 py-1 rounded-full">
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
                  <div className="font-bold text-white text-sm">
                    {w.word} <span className="text-xs text-slate-400">({w.partOfSpeech})</span>
                  </div>
                  <div className="text-xs text-slate-300">{w.hindiMeaning}</div>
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
              render: (w) => {
                const pub = w.isPublished ?? true;
                return (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => setPendingConfirm({ type: 'PUBLISH', word: w })}
                      className={`text-xs px-2.5 py-1 rounded-lg font-bold ${
                        pub
                          ? 'bg-amber-950/70 hover:bg-amber-900 text-amber-300'
                          : 'bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300'
                      }`}
                    >
                      {pub ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      onClick={() => setDraft(w)}
                      className="text-xs bg-sky-900/60 hover:bg-sky-800 text-sky-300 px-2.5 py-1 rounded-lg font-bold"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setPendingConfirm({ type: 'DELETE', word: w })}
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
            <h3 className="text-base font-extrabold text-white">Add / Edit Vocabulary Word</h3>
            <button
              type="button"
              onClick={() => setDraft(createEmptyWord())}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              Reset Form
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Unique Slug *</label>
              <input
                required
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Standard *</label>
              <select
                value={draft.standard}
                onChange={(e) =>
                  setDraft({ ...draft, standard: Number(e.target.value) as StandardNumber })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                {STANDARDS.map((s) => (
                  <option key={s} value={s}>
                    Standard {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Part of Speech</label>
              <select
                value={draft.partOfSpeech}
                onChange={(e) => setDraft({ ...draft, partOfSpeech: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              >
                {['Noun', 'Verb', 'Adjective', 'Adverb', 'Preposition'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">English Word *</label>
              <input
                required
                value={draft.word}
                onChange={(e) => setDraft({ ...draft, word: e.target.value })}
                placeholder="e.g. Curious"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Pronunciation</label>
              <input
                value={draft.pronunciation}
                onChange={(e) => setDraft({ ...draft, pronunciation: e.target.value })}
                placeholder="e.g. kyoor-ee-uhs"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Hindi Meaning *</label>
              <input
                required
                value={draft.hindiMeaning}
                onChange={(e) => setDraft({ ...draft, hindiMeaning: e.target.value })}
                placeholder="उदा. जिज्ञासु"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold text-cyan-300">5 Bilingual Example Sentences</div>
            {draft.examples.map((ex, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={ex.en}
                  onChange={(e) => {
                    const next = [...draft.examples];
                    next[idx] = { ...next[idx], en: e.target.value };
                    setDraft({ ...draft, examples: next });
                  }}
                  placeholder={`Example ${idx + 1} (English)`}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  value={ex.hi}
                  onChange={(e) => {
                    const next = [...draft.examples];
                    next[idx] = { ...next[idx], hi: e.target.value };
                    setDraft({ ...draft, examples: next });
                  }}
                  placeholder={`Example ${idx + 1} (Hindi)`}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
          >
            {saving ? 'Saving...' : 'Save Vocabulary Word'}
          </button>

          {statusMsg && (
            <div className="text-xs font-bold text-cyan-300 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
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
