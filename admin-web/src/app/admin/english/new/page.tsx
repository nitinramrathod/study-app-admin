'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { EnglishLessonPayload, StandardNumber } from '../../../../../../shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function createEmptyEnglishLesson(): EnglishLessonPayload {
  return {
    slug: 'eng-std5-lesson-1',
    standard: 5,
    chapterNumber: 1,
    title: { en: '', hi: '' },
    summary: { en: '', hi: '' },
    theoryPoints: [
      {
        heading: { en: 'Core Grammar Rule', hi: 'मुख्य व्याकरण नियम' },
        explanation: { en: '', hi: '' },
        ruleHighlight: '',
      },
    ],
    examples: [{ en: '', hi: '', breakdown: '' }],
    basicQuestions: [
      {
        question: { en: '', hi: '' },
        options: ['', '', '', ''],
        correctIndex: 0,
        explanation: { en: '', hi: '' },
      },
    ],
    studyPointsReward: 15,
    youtubeUrl: '',
    isPublished: true,
    version: 1,
  };
}

function EnglishLessonEditorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editSlug = searchParams.get('slug');

  const [draft, setDraft] = useState<EnglishLessonPayload>(createEmptyEnglishLesson);
  const [loading, setLoading] = useState(Boolean(editSlug));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editSlug) return;
    setLoading(true);
    fetch('/api/admin/english/lessons?standard=all')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.lessons)) {
          const found = data.lessons.find((l: EnglishLessonPayload) => l.slug === editSlug);
          if (found) setDraft(found);
        }
      })
      .finally(() => setLoading(false));
  }, [editSlug]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/english/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/admin/english');
      } else {
        setErrorMsg(data.error || 'Failed to save lesson');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={editSlug ? 'Edit English Lesson' : 'Add New English Lesson'}
      subtitle="Spacious bilingual editor with rich text support for full multi-paragraph grammar explanations"
    >
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/admin/english"
          className="text-xs font-bold text-slate-300 hover:text-white bg-slate-900 border border-slate-700 px-3.5 py-2 rounded-xl"
        >
          ← Back to English Lessons List
        </Link>
      </div>

      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
          Loading lesson...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
          {/* 1. Basic Metadata */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <h3 className="text-base font-extrabold text-white">1. Lesson Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Unique Lesson Slug *
                </label>
                <input
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="e.g. std3-simple-present-tense"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Standard (1–10) *
                </label>
                <select
                  value={draft.standard}
                  onChange={(e) =>
                    setDraft({ ...draft, standard: Number(e.target.value) as StandardNumber })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                >
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>
                      Standard {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Chapter # &amp; Study Points
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    value={draft.chapterNumber}
                    onChange={(e) =>
                      setDraft({ ...draft, chapterNumber: Number(e.target.value) || 1 })
                    }
                    className="w-1/2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                  />
                  <input
                    type="number"
                    min={5}
                    value={draft.studyPointsReward}
                    onChange={(e) =>
                      setDraft({ ...draft, studyPointsReward: Number(e.target.value) || 10 })
                    }
                    className="w-1/2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Title (English) *
                </label>
                <input
                  required
                  value={draft.title.en}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, en: e.target.value } })
                  }
                  placeholder="e.g. Simple Present Tense"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Title (Hindi) *
                </label>
                <input
                  required
                  value={draft.title.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, hi: e.target.value } })
                  }
                  placeholder="उदा. सामान्य वर्तमान काल"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Summary (English)
                </label>
                <textarea
                  rows={3}
                  value={draft.summary.en}
                  onChange={(e) =>
                    setDraft({ ...draft, summary: { ...draft.summary, en: e.target.value } })
                  }
                  placeholder="Brief overview shown on the lesson card..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Summary (Hindi)
                </label>
                <textarea
                  rows={3}
                  value={draft.summary.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, summary: { ...draft.summary, hi: e.target.value } })
                  }
                  placeholder="पाठ कार्ड पर दिखने वाला संक्षिप्त विवरण..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-200 mb-1.5">
                YouTube Video Lesson URL (Optional)
              </label>
              <input
                value={draft.youtubeUrl || ''}
                onChange={(e) => setDraft({ ...draft, youtubeUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          {/* 2. Rich Text Theory Points */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">
                2. Theory Points &amp; Full Paragraph Explanations (Rich Text)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    theoryPoints: [
                      ...draft.theoryPoints,
                      { heading: { en: '', hi: '' }, explanation: { en: '', hi: '' }, ruleHighlight: '' },
                    ],
                  })
                }
                className="text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Theory Point
              </button>
            </div>

            {draft.theoryPoints.map((tp, idx) => (
              <div
                key={idx}
                className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-violet-300">
                    Theory Point #{idx + 1}
                  </span>
                  {draft.theoryPoints.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          theoryPoints: draft.theoryPoints.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-rose-400 font-bold"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    value={tp.heading.en}
                    onChange={(e) => {
                      const next = [...draft.theoryPoints];
                      next[idx] = { ...tp, heading: { ...tp.heading, en: e.target.value } };
                      setDraft({ ...draft, theoryPoints: next });
                    }}
                    placeholder="Heading (English)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    value={tp.heading.hi}
                    onChange={(e) => {
                      const next = [...draft.theoryPoints];
                      next[idx] = { ...tp, heading: { ...tp.heading, hi: e.target.value } };
                      setDraft({ ...draft, theoryPoints: next });
                    }}
                    placeholder="Heading (Hindi)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <RichTextEditor
                  label="Detailed Explanation (English)"
                  value={tp.explanation.en}
                  onChange={(html) => {
                    const next = [...draft.theoryPoints];
                    next[idx] = { ...tp, explanation: { ...tp.explanation, en: html } };
                    setDraft({ ...draft, theoryPoints: next });
                  }}
                />
                <RichTextEditor
                  label="Detailed Explanation (Hindi)"
                  value={tp.explanation.hi}
                  onChange={(html) => {
                    const next = [...draft.theoryPoints];
                    next[idx] = { ...tp, explanation: { ...tp.explanation, hi: html } };
                    setDraft({ ...draft, theoryPoints: next });
                  }}
                />

                <input
                  value={tp.ruleHighlight || ''}
                  onChange={(e) => {
                    const next = [...draft.theoryPoints];
                    next[idx] = { ...tp, ruleHighlight: e.target.value };
                    setDraft({ ...draft, theoryPoints: next });
                  }}
                  placeholder="Rule Highlight Box (e.g. Subject + V1 + s/es)"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-amber-300"
                />
              </div>
            ))}
          </div>

          {/* 3. Illustrated Examples */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">3. Illustrated Examples</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    examples: [...draft.examples, { en: '', hi: '', breakdown: '' }],
                  })
                }
                className="text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Example
              </button>
            </div>

            {draft.examples.map((ex, idx) => (
              <div
                key={idx}
                className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-300">Example #{idx + 1}</span>
                  {draft.examples.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          examples: draft.examples.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-rose-400 font-bold"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={ex.en}
                    onChange={(e) => {
                      const next = [...draft.examples];
                      next[idx] = { ...ex, en: e.target.value };
                      setDraft({ ...draft, examples: next });
                    }}
                    placeholder="Sentence (English)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    value={ex.hi}
                    onChange={(e) => {
                      const next = [...draft.examples];
                      next[idx] = { ...ex, hi: e.target.value };
                      setDraft({ ...draft, examples: next });
                    }}
                    placeholder="Sentence (Hindi)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <input
                  value={ex.breakdown || ''}
                  onChange={(e) => {
                    const next = [...draft.examples];
                    next[idx] = { ...ex, breakdown: e.target.value };
                    setDraft({ ...draft, examples: next });
                  }}
                  placeholder="Breakdown (e.g. She + drinks = Singular + V1+s)"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-300"
                />
              </div>
            ))}
          </div>

          {/* 4. Practice Quiz Questions */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">4. Practice Quiz Questions</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    basicQuestions: [
                      ...draft.basicQuestions,
                      {
                        question: { en: '', hi: '' },
                        options: ['', '', '', ''],
                        correctIndex: 0,
                        explanation: { en: '', hi: '' },
                      },
                    ],
                  })
                }
                className="text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Question
              </button>
            </div>

            {draft.basicQuestions.map((q, idx) => (
              <div
                key={idx}
                className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300">Question #{idx + 1}</span>
                  {draft.basicQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          basicQuestions: draft.basicQuestions.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-rose-400 font-bold"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    value={q.question.en}
                    onChange={(e) => {
                      const next = [...draft.basicQuestions];
                      next[idx] = { ...q, question: { ...q.question, en: e.target.value } };
                      setDraft({ ...draft, basicQuestions: next });
                    }}
                    placeholder="Question (English)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    value={q.question.hi}
                    onChange={(e) => {
                      const next = [...draft.basicQuestions];
                      next[idx] = { ...q, question: { ...q.question, hi: e.target.value } };
                      setDraft({ ...draft, basicQuestions: next });
                    }}
                    placeholder="Question (Hindi)"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {q.options.map((opt, optIdx) => (
                    <input
                      key={optIdx}
                      value={opt}
                      onChange={(e) => {
                        const next = [...draft.basicQuestions];
                        const opts = [...q.options];
                        opts[optIdx] = e.target.value;
                        next[idx] = { ...q, options: opts };
                        setDraft({ ...draft, basicQuestions: next });
                      }}
                      placeholder={`Option ${optIdx + 1}`}
                      className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  ))}
                </div>
                <select
                  value={q.correctIndex}
                  onChange={(e) => {
                    const next = [...draft.basicQuestions];
                    next[idx] = { ...q, correctIndex: Number(e.target.value) };
                    setDraft({ ...draft, basicQuestions: next });
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value={0}>Correct Answer: Option 1</option>
                  <option value={1}>Correct Answer: Option 2</option>
                  <option value={2}>Correct Answer: Option 3</option>
                  <option value={3}>Correct Answer: Option 4</option>
                </select>
              </div>
            ))}
          </div>

          {/* Save Footer */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
            <label className="flex items-center gap-2.5 text-sm text-slate-200 font-semibold">
              <input
                type="checkbox"
                checked={draft.isPublished ?? true}
                onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
              />
              Publish immediately to mobile apps
            </label>
            <div className="flex items-center gap-3">
              <Link
                href="/admin/english"
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-extrabold text-white"
              >
                {saving ? 'Saving...' : 'Save English Lesson'}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl p-3">
              {errorMsg}
            </div>
          )}
        </form>
      )}
    </AdminShell>
  );
}

export default function NewEnglishLessonPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Loading editor...</div>}>
      <EnglishLessonEditorInner />
    </Suspense>
  );
}
