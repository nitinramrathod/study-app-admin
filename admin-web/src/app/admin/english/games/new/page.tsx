'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import type {
  EnglishGameLevel,
  EnglishGameQuestionPayload,
  EnglishGameType,
  StandardNumber,
} from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const GAME_TYPES: {
  key: EnglishGameType;
  label: string;
  defaultPromptEn: string;
  defaultPromptHi: string;
  questionLabel: string;
  questionPlaceholder: string;
}[] = [
  {
    key: 'MISSING_WORD',
    label: 'Find the Missing Word',
    defaultPromptEn: 'Fill in the blank with the correct word:',
    defaultPromptHi: 'सही शब्द चुनकर रिक्त स्थान भरें:',
    questionLabel: 'Sentence with ___ blank *',
    questionPlaceholder: 'e.g. She ___ to school every morning.',
  },
  {
    key: 'SPELLING_MASTER',
    label: 'Spelling Master',
    defaultPromptEn: 'Listen & choose the correct spelling:',
    defaultPromptHi: 'सुनें और सही वर्तनी (Spelling) चुनें:',
    questionLabel: 'Unscrambled / Clued Word Prompt *',
    questionPlaceholder: 'e.g. Unscramble: E - L - P - A - P (or "Listen & Spell")',
  },
  {
    key: 'MEANING_MATCH',
    label: 'English ↔ Hindi Match',
    defaultPromptEn: 'Match the word to its correct meaning:',
    defaultPromptHi: 'शब्द का सही अर्थ चुनें:',
    questionLabel: 'Source Word (English or Hindi) *',
    questionPlaceholder: 'e.g. Curious (Adjective)',
  },
  {
    key: 'IMAGE_GUESS',
    label: 'Guess the Picture',
    defaultPromptEn: 'Look at the picture & description. Guess the name!',
    defaultPromptHi: 'चित्र और विवरण देखें। सही नाम चुनें!',
    questionLabel: 'Short Clue / Description (English) *',
    questionPlaceholder: 'e.g. A sweet red fruit that grows on trees.',
  },
];

const QUICK_EMOJIS = ['🍎', '🍌', '🥭', '🍊', '🦁', '🐘', '🐶', '🐱', '☀️', '🌙', '🌳', '🌸', '📖', '⏰', '🚂', '✈️', '🏠', '☂️', '🐟', '🦋'];

function createEmptyGameItem(): EnglishGameQuestionPayload {
  return {
    id: '',
    standard: 5,
    level: 1,
    gameType: 'MISSING_WORD',
    prompt: {
      en: GAME_TYPES[0].defaultPromptEn,
      hi: GAME_TYPES[0].defaultPromptHi,
    },
    questionText: '',
    imageEmoji: '🍎',
    description: { en: '', hi: '' },
    hint: { en: '', hi: '' },
    options: ['', '', '', ''],
    correctAnswer: '',
    explanation: { en: '', hi: '' },
    isPublished: true,
    version: 1,
  };
}

function EnglishGameEditorInner({ editId }: { editId: string | null }) {
  const router = useRouter();

  const [draft, setDraft] = useState<EnglishGameQuestionPayload>(createEmptyGameItem);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    fetch('/api/admin/english/games?standard=all', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.ok && Array.isArray(data.items)) {
          const found = data.items.find((g: EnglishGameQuestionPayload) => g.id === editId);
          if (found) setDraft(found);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editId]);

  const activeMeta = GAME_TYPES.find((g) => g.key === draft.gameType) ?? GAME_TYPES[0];

  const handleGameTypeChange = (nextType: EnglishGameType) => {
    const meta = GAME_TYPES.find((g) => g.key === nextType) ?? GAME_TYPES[0];
    setDraft((prev) => ({
      ...prev,
      gameType: nextType,
      prompt: { en: meta.defaultPromptEn, hi: meta.defaultPromptHi },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload: EnglishGameQuestionPayload = {
        ...draft,
        description:
          draft.gameType === 'IMAGE_GUESS'
            ? {
                en: draft.description?.en || draft.questionText,
                hi: draft.description?.hi || draft.questionText,
              }
            : undefined,
      };
      const res = await fetch('/api/admin/english/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/admin/english/games');
      } else {
        setErrorMsg(data.error || 'Failed to save game question');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={editId ? 'Edit English Game Question' : 'Add New English Game Question'}
      subtitle="Structured form tailored to all 4 mobile English mini-game types"
    >
      <div className="mb-5">
        <Link
          href="/admin/english/games"
          className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 dark:text-slate-300 dark:hover:text-white dark:bg-slate-900 dark:border-slate-700 px-3.5 py-2 rounded-xl"
        >
          ← Back to English Games List
        </Link>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading game question...
        </div>
      ) : (
        <form
          key={editId ? `edit-${editId}` : 'new-game'}
          autoComplete="off"
          onSubmit={handleSave}
          className="space-y-6 w-full"
        >
          {/* 1. Game Type & Targeting */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">1. Game Type &amp; Target Level</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {GAME_TYPES.map((g) => {
                const selected = draft.gameType === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => handleGameTypeChange(g.key)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 dark:bg-emerald-950/60 dark:border-emerald-400 dark:text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{g.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{g.key}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Question ID *</label>
                <input
                  required
                  value={draft.id}
                  onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                  placeholder="e.g. eng_ota_q_101"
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
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Difficulty Level</label>
                <select
                  value={draft.level}
                  onChange={(e) =>
                    setDraft({ ...draft, level: Number(e.target.value) as EnglishGameLevel })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  <option value={1}>Level 1 (Easy • 25s)</option>
                  <option value={2}>Level 2 (Medium • 20s)</option>
                  <option value={3}>Level 3 (Hard • 15s)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Question Content (Dynamic per Game Type) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">2. Question &amp; Clue Content</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Instruction Prompt (English)
                </label>
                <input
                  value={draft.prompt.en}
                  onChange={(e) =>
                    setDraft({ ...draft, prompt: { ...draft.prompt, en: e.target.value } })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Instruction Prompt (Hindi)
                </label>
                <input
                  value={draft.prompt.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, prompt: { ...draft.prompt, hi: e.target.value } })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {draft.gameType === 'IMAGE_GUESS' && (
              <div className="bg-sky-50 border border-sky-200 dark:bg-sky-950/30 dark:border-sky-500/30 rounded-xl p-4 space-y-3">
                <label className="block text-xs font-bold text-sky-700 dark:text-sky-300">
                  Picture Emoji / Visual Icon (for Guess the Picture)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setDraft({ ...draft, imageEmoji: em })}
                      className={`text-xl p-2 rounded-lg border ${
                        draft.imageEmoji === em
                          ? 'bg-sky-600 border-sky-400'
                          : 'bg-white border-slate-200 dark:bg-slate-950 dark:border-slate-800'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <input
                  value={draft.imageEmoji || ''}
                  onChange={(e) => setDraft({ ...draft, imageEmoji: e.target.value })}
                  placeholder="Or paste any emoji (e.g. 🦁)"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
                <label className="block text-xs font-bold text-sky-700 dark:text-sky-300 pt-1">
                  Hindi Description (read aloud when app language is Hindi)
                </label>
                <input
                  value={draft.description?.hi || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      description: { en: draft.questionText, hi: e.target.value },
                    })
                  }
                  placeholder="उदा. एक मीठा लाल फल जो पेड़ पर उगता है।"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {activeMeta.questionLabel}
              </label>
              <input
                required
                value={draft.questionText}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    questionText: e.target.value,
                    description:
                      draft.gameType === 'IMAGE_GUESS'
                        ? { en: e.target.value, hi: draft.description?.hi || '' }
                        : draft.description,
                  })
                }
                placeholder={activeMeta.questionPlaceholder}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(draft.options || ['', '', '', '']).map((opt, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Option {idx + 1} *
                  </label>
                  <input
                    required
                    value={opt}
                    onChange={(e) => {
                      const opts = [...(draft.options || ['', '', '', ''])];
                      opts[idx] = e.target.value;
                      setDraft({ ...draft, options: opts });
                    }}
                    placeholder={`Choice ${idx + 1}`}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Exact Correct Answer *
              </label>
              <input
                required
                value={draft.correctAnswer}
                onChange={(e) => setDraft({ ...draft, correctAnswer: e.target.value })}
                placeholder="Must match one of the 4 options above"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-300 font-bold"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Hint (English)</label>
                <input
                  value={draft.hint?.en || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, hint: { en: e.target.value, hi: draft.hint?.hi || '' } })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Hint (Hindi)</label>
                <input
                  value={draft.hint?.hi || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, hint: { en: draft.hint?.en || '', hi: e.target.value } })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Explanation (English)
                </label>
                <input
                  value={draft.explanation.en}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      explanation: { ...draft.explanation, en: e.target.value },
                    })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Explanation (Hindi)
                </label>
                <input
                  value={draft.explanation.hi}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      explanation: { ...draft.explanation, hi: e.target.value },
                    })
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Save Bar */}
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
                href="/admin/english/games"
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white"
              >
                {saving ? 'Saving...' : 'Save Game Question'}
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

function EnglishGameEditorKeyed() {
  const searchParams = useSearchParams();
  const editId = searchParams.get('id');
  return (
    <EnglishGameEditorInner
      key={editId ? `edit-${editId}` : 'new-game'}
      editId={editId}
    />
  );
}

export default function NewEnglishGamePage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Loading game editor...</div>}>
      <EnglishGameEditorKeyed />
    </Suspense>
  );
}
