'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { EnglishLessonPayload, StandardNumber } from '@/shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function createEmptyEnglishLesson(): EnglishLessonPayload {
  return {
    slug: '',
    standard: 5,
    chapterNumber: 1,
    title: { en: '', hi: '' },
    summary: { en: '', hi: '' },
    theoryPoints: [
      {
        heading: { en: '', hi: '' },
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

function normalizeEnglishLessonForEditor(lesson: EnglishLessonPayload): EnglishLessonPayload {
  const empty = createEmptyEnglishLesson();
  return {
    ...empty,
    ...lesson,
    slug: lesson.slug || '',
    title: { en: lesson.title?.en || '', hi: lesson.title?.hi || '' },
    summary: { en: lesson.summary?.en || '', hi: lesson.summary?.hi || '' },
    theoryPoints:
      Array.isArray(lesson.theoryPoints) && lesson.theoryPoints.length > 0
        ? lesson.theoryPoints.map((tp) => ({
            heading: { en: tp.heading?.en || '', hi: tp.heading?.hi || '' },
            explanation: { en: tp.explanation?.en || '', hi: tp.explanation?.hi || '' },
            ruleHighlight: tp.ruleHighlight || '',
          }))
        : empty.theoryPoints,
    examples:
      Array.isArray(lesson.examples) && lesson.examples.length > 0
        ? lesson.examples.map((ex) => ({
            en: ex.en || '',
            hi: ex.hi || '',
            breakdown: ex.breakdown || '',
          }))
        : empty.examples,
    basicQuestions:
      Array.isArray(lesson.basicQuestions) && lesson.basicQuestions.length > 0
        ? lesson.basicQuestions.map((q) => {
            const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
            while (opts.length < 4) opts.push('');
            return {
              question: { en: q.question?.en || '', hi: q.question?.hi || '' },
              options: opts,
              correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
              explanation: { en: q.explanation?.en || '', hi: q.explanation?.hi || '' },
            };
          })
        : empty.basicQuestions,
    youtubeUrl: lesson.youtubeUrl || '',
    isPublished: lesson.isPublished ?? true,
    version: lesson.version || 1,
  };
}

function EnglishLessonEditorInner({ editSlug }: { editSlug: string | null }) {
  const router = useRouter();

  const [draft, setDraft] = useState<EnglishLessonPayload>(createEmptyEnglishLesson);
  const [loading, setLoading] = useState(Boolean(editSlug));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editSlug) return;
    let cancelled = false;
    fetch('/api/admin/english/lessons?standard=all', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.ok && Array.isArray(data.lessons)) {
          const found = data.lessons.find((l: EnglishLessonPayload) => l.slug === editSlug);
          if (found) {
            setDraft(normalizeEnglishLessonForEditor(found));
          } else {
            setDraft(createEmptyEnglishLesson());
            setErrorMsg(`Lesson "${editSlug}" not found.`);
          }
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
      const res = await fetch('/api/admin/english/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/admin/english/lessons');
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
          href="/admin/english/lessons"
          className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 dark:text-slate-300 dark:hover:text-white dark:bg-slate-900 dark:border-slate-700 px-3.5 py-2 rounded-xl"
        >
          ← Back to English Lessons List
        </Link>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading lesson...
        </div>
      ) : (
        <form
          key={editSlug ? `edit-${editSlug}` : 'new-english-lesson'}
          autoComplete="off"
          onSubmit={handleSave}
          className="space-y-6 w-full"
        >
          {/* 1. Basic Metadata */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">1. Lesson Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Unique Lesson Slug *
                </label>
                <input
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="e.g. std3-simple-present-tense"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Standard (1–10) *
                </label>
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
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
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
                    className="w-1/2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={5}
                    value={draft.studyPointsReward}
                    onChange={(e) =>
                      setDraft({ ...draft, studyPointsReward: Number(e.target.value) || 10 })
                    }
                    className="w-1/2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Title (English) *
                </label>
                <input
                  required
                  value={draft.title.en}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, en: e.target.value } })
                  }
                  placeholder="e.g. Simple Present Tense"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Title (Hindi) *
                </label>
                <input
                  required
                  value={draft.title.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, hi: e.target.value } })
                  }
                  placeholder="उदा. सामान्य वर्तमान काल"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Summary (English)
                </label>
                <textarea
                  rows={3}
                  value={draft.summary.en}
                  onChange={(e) =>
                    setDraft({ ...draft, summary: { ...draft.summary, en: e.target.value } })
                  }
                  placeholder="Brief overview shown on the lesson card..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Summary (Hindi)
                </label>
                <textarea
                  rows={3}
                  value={draft.summary.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, summary: { ...draft.summary, hi: e.target.value } })
                  }
                  placeholder="पाठ कार्ड पर दिखने वाला संक्षिप्त विवरण..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                YouTube Video Lesson URL (Optional)
              </label>
              <input
                value={draft.youtubeUrl || ''}
                onChange={(e) => setDraft({ ...draft, youtubeUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* 2. Rich Text Theory Points */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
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
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300">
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
                      className="text-xs text-rose-600 dark:text-rose-400 font-bold"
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
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={tp.heading.hi}
                    onChange={(e) => {
                      const next = [...draft.theoryPoints];
                      next[idx] = { ...tp, heading: { ...tp.heading, hi: e.target.value } };
                      setDraft({ ...draft, theoryPoints: next });
                    }}
                    placeholder="Heading (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <RichTextEditor
                  label="Detailed Explanation (English)"
                  value={tp.explanation.en}
                  onChange={(html) => {
                    setDraft((prev) => {
                      const next = [...prev.theoryPoints];
                      const current = next[idx];
                      if (!current) return prev;
                      next[idx] = { ...current, explanation: { ...current.explanation, en: html } };
                      return { ...prev, theoryPoints: next };
                    });
                  }}
                />
                <RichTextEditor
                  label="Detailed Explanation (Hindi)"
                  value={tp.explanation.hi}
                  onChange={(html) => {
                    setDraft((prev) => {
                      const next = [...prev.theoryPoints];
                      const current = next[idx];
                      if (!current) return prev;
                      next[idx] = { ...current, explanation: { ...current.explanation, hi: html } };
                      return { ...prev, theoryPoints: next };
                    });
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
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-amber-700 dark:text-amber-300"
                />
              </div>
            ))}
          </div>

          {/* 3. Illustrated Examples */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">3. Illustrated Examples</h3>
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
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-700 dark:text-sky-300">Example #{idx + 1}</span>
                  {draft.examples.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          examples: draft.examples.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-rose-600 dark:text-rose-400 font-bold"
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
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={ex.hi}
                    onChange={(e) => {
                      const next = [...draft.examples];
                      next[idx] = { ...ex, hi: e.target.value };
                      setDraft({ ...draft, examples: next });
                    }}
                    placeholder="Sentence (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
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
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-700 dark:text-slate-300"
                />
              </div>
            ))}
          </div>

          {/* 4. Practice Quiz Questions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">4. Practice Quiz Questions</h3>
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
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Question #{idx + 1}</span>
                  {draft.basicQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          basicQuestions: draft.basicQuestions.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-rose-600 dark:text-rose-400 font-bold"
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
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={q.question.hi}
                    onChange={(e) => {
                      const next = [...draft.basicQuestions];
                      next[idx] = { ...q, question: { ...q.question, hi: e.target.value } };
                      setDraft({ ...draft, basicQuestions: next });
                    }}
                    placeholder="Question (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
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
                      className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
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
                  className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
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
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-xs">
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
                href="/admin/english/lessons"
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300"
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
            <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-500/40 rounded-xl p-3">
              {errorMsg}
            </div>
          )}
        </form>
      )}
    </AdminShell>
  );
}

function EnglishLessonEditorKeyed() {
  const searchParams = useSearchParams();
  const editSlug = searchParams.get('slug');
  return (
    <EnglishLessonEditorInner
      key={editSlug ? `edit-${editSlug}` : 'new-english'}
      editSlug={editSlug}
    />
  );
}

export default function NewEnglishLessonPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Loading editor...</div>}>
      <EnglishLessonEditorKeyed />
    </Suspense>
  );
}
