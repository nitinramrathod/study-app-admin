'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import type { StandardNumber, VocabularyWordPayload } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function createEmptyWord(): VocabularyWordPayload {
  return {
    slug: '',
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

function VocabularyEditorInner({ editSlug }: { editSlug: string | null }) {
  const router = useRouter();

  const [draft, setDraft] = useState<VocabularyWordPayload>(createEmptyWord);
  const [loading, setLoading] = useState(Boolean(editSlug));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editSlug) return;
    let cancelled = false;
    fetch('/api/admin/english/vocab?standard=all', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.ok && Array.isArray(data.words)) {
          const found = data.words.find((w: VocabularyWordPayload) => w.slug === editSlug);
          if (found) setDraft(found);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editSlug]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/english/vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/admin/english/vocabulary');
      } else {
        setErrorMsg(data.error || 'Failed to save vocabulary word');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={editSlug ? 'Edit Vocabulary Word' : 'Add New Vocabulary Word'}
      subtitle="Add a word with Hindi meaning, pronunciation, and 5 bilingual example sentences"
    >
      <div className="mb-5">
        <Link
          href="/admin/english/vocabulary"
          className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 dark:text-slate-300 dark:hover:text-white dark:bg-slate-900 dark:border-slate-700 px-3.5 py-2 rounded-xl"
        >
          ← Back to Vocabulary List
        </Link>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading vocabulary word...
        </div>
      ) : (
        <form
          key={editSlug ? `edit-${editSlug}` : 'new-vocab'}
          autoComplete="off"
          onSubmit={handleSave}
          className="space-y-6 w-full"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">1. Word Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Unique Slug *</label>
                <input
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="e.g. vocab-std5-curious"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Standard *</label>
                <select
                  value={draft.standard}
                  onChange={(e) =>
                    setDraft({ ...draft, standard: Number(e.target.value) as StandardNumber })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>
                      Standard {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Part of Speech</label>
                <select
                  value={draft.partOfSpeech}
                  onChange={(e) => setDraft({ ...draft, partOfSpeech: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {['Noun', 'Verb', 'Adjective', 'Adverb', 'Preposition'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">English Word *</label>
                <input
                  required
                  value={draft.word}
                  onChange={(e) => setDraft({ ...draft, word: e.target.value })}
                  placeholder="e.g. Curious"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Pronunciation</label>
                <input
                  value={draft.pronunciation}
                  onChange={(e) => setDraft({ ...draft, pronunciation: e.target.value })}
                  placeholder="e.g. kyoor-ee-uhs"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Hindi Meaning *</label>
                <input
                  required
                  value={draft.hindiMeaning}
                  onChange={(e) => setDraft({ ...draft, hindiMeaning: e.target.value })}
                  placeholder="उदा. जिज्ञासु"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-cyan-700 dark:text-cyan-300">
              2. 5 Bilingual Example Sentences
            </h3>
            {draft.examples.map((ex, idx) => (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5"
              >
                <div className="text-xs font-bold text-slate-600 dark:text-slate-400">Example #{idx + 1}</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={ex.en}
                    onChange={(e) => {
                      const next = [...draft.examples];
                      next[idx] = { ...next[idx], en: e.target.value };
                      setDraft({ ...draft, examples: next });
                    }}
                    placeholder={`Example ${idx + 1} (English)`}
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={ex.hi}
                    onChange={(e) => {
                      const next = [...draft.examples];
                      next[idx] = { ...next[idx], hi: e.target.value };
                      setDraft({ ...draft, examples: next });
                    }}
                    placeholder={`Example ${idx + 1} (Hindi)`}
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <label className="flex items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 font-semibold">
              <input
                type="checkbox"
                checked={draft.isPublished ?? true}
                onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
              />
              Publish immediately to mobile apps
            </label>
            <div className="flex items-center gap-3">
              <Link
                href="/admin/english/vocabulary"
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-extrabold text-white"
              >
                {saving ? 'Saving...' : 'Save Vocabulary Word'}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-500/40 rounded-xl p-3">
              {errorMsg}
            </div>
          )}
        </form>
      )}
    </AdminShell>
  );
}

function VocabularyEditorKeyed() {
  const searchParams = useSearchParams();
  const editSlug = searchParams.get('slug');
  return (
    <VocabularyEditorInner
      key={editSlug ? `edit-${editSlug}` : 'new-vocab'}
      editSlug={editSlug}
    />
  );
}

export default function NewVocabularyPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Loading vocabulary editor...</div>}>
      <VocabularyEditorKeyed />
    </Suspense>
  );
}
