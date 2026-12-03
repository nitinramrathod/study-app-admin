'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { RichTextEditor } from '@/components/RichTextEditor';
import type { StandardNumber, StudyLessonPayload } from '../../../../../../shared/contracts';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function createEmptyLesson(): StudyLessonPayload {
  return {
    slug: '',
    standard: 5,
    chapterNumber: 1,
    title: { en: '', hi: '' },
    summary: { en: '', hi: '' },
    sections: [
      {
        heading: { en: '', hi: '' },
        contentMarkdown: { en: '', hi: '' },
        formulaBox: '',
      },
    ],
    solvedExamples: [
      {
        question: { en: '', hi: '' },
        steps: { en: [''], hi: [''] },
        finalAnswer: '',
      },
    ],
    quickCheck: [
      {
        question: { en: '', hi: '' },
        options: ['', '', '', ''],
        correctIndex: 0,
      },
    ],
    studyPointsReward: 15,
    youtubeUrl: '',
    isPublished: true,
    version: 1,
  };
}

function normalizeLessonForEditor(lesson: StudyLessonPayload): StudyLessonPayload {
  const empty = createEmptyLesson();
  return {
    ...empty,
    ...lesson,
    slug: lesson.slug || '',
    title: {
      en: lesson.title?.en || '',
      hi: lesson.title?.hi || '',
    },
    summary: {
      en: lesson.summary?.en || '',
      hi: lesson.summary?.hi || '',
    },
    sections:
      Array.isArray(lesson.sections) && lesson.sections.length > 0
        ? lesson.sections.map((s) => ({
            heading: {
              en: s.heading?.en || '',
              hi: s.heading?.hi || '',
            },
            contentMarkdown: {
              en: s.contentMarkdown?.en || '',
              hi: s.contentMarkdown?.hi || '',
            },
            formulaBox: s.formulaBox || '',
          }))
        : empty.sections,
    solvedExamples:
      Array.isArray(lesson.solvedExamples) && lesson.solvedExamples.length > 0
        ? lesson.solvedExamples.map((ex) => ({
            question: {
              en: ex.question?.en || '',
              hi: ex.question?.hi || '',
            },
            steps: {
              en: Array.isArray(ex.steps?.en) && ex.steps.en.length > 0 ? ex.steps.en : [''],
              hi: Array.isArray(ex.steps?.hi) && ex.steps.hi.length > 0 ? ex.steps.hi : [''],
            },
            finalAnswer: ex.finalAnswer || '',
          }))
        : empty.solvedExamples,
    quickCheck:
      Array.isArray(lesson.quickCheck) && lesson.quickCheck.length > 0
        ? lesson.quickCheck.map((q) => {
            const opts = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
            while (opts.length < 4) opts.push('');
            return {
              question: {
                en: q.question?.en || '',
                hi: q.question?.hi || '',
              },
              options: opts,
              correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
            };
          })
        : empty.quickCheck,
    youtubeUrl: lesson.youtubeUrl || '',
    isPublished: lesson.isPublished ?? true,
    version: lesson.version || 1,
  };
}

function MathLessonEditorInner({ editSlug }: { editSlug: string | null }) {
  const router = useRouter();

  const [draft, setDraft] = useState<StudyLessonPayload>(createEmptyLesson);
  const [loading, setLoading] = useState(Boolean(editSlug));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editSlug) return;
    let cancelled = false;
    fetch('/api/admin/lessons?standard=all', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.ok && Array.isArray(data.lessons)) {
          const found = data.lessons.find((l: StudyLessonPayload) => l.slug === editSlug);
          if (found) {
            setDraft(normalizeLessonForEditor(found));
          } else {
            setDraft(createEmptyLesson());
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
      const res = await fetch('/api/admin/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/admin/lessons');
      } else {
        setErrorMsg(data.error || 'Failed to save lesson');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={editSlug ? 'Edit Math Lesson' : 'Add New Math Lesson'}
      subtitle="Spacious bilingual lesson editor with rich text formatting, formulas, examples, and quiz"
    >
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/admin/lessons"
          className="text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 dark:text-slate-300 dark:hover:text-white dark:bg-slate-900 dark:border-slate-700 px-3.5 py-2 rounded-xl"
        >
          ← Back to Math Lessons List
        </Link>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading lesson...
        </div>
      ) : (
        <form
          key={editSlug ? `edit-${editSlug}` : 'new-math-lesson'}
          autoComplete="off"
          onSubmit={handleSave}
          className="space-y-6 w-full"
        >
          {/* Basic Info Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">1. Lesson Metadata</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Unique Lesson Slug *
                </label>
                <input
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="e.g. std5-fractions-intro"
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
                  Lesson Title (English) *
                </label>
                <input
                  required
                  value={draft.title.en}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, en: e.target.value } })
                  }
                  placeholder="e.g. Understanding Fractions"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Lesson Title (Hindi) *
                </label>
                <input
                  required
                  value={draft.title.hi}
                  onChange={(e) =>
                    setDraft({ ...draft, title: { ...draft.title, hi: e.target.value } })
                  }
                  placeholder="उदा. भिन्न (Fractions) को समझें"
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

          {/* Rich Text Sections */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                2. Detailed Theory Sections (Rich Text)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sections: [
                      ...draft.sections,
                      {
                        heading: { en: '', hi: '' },
                        contentMarkdown: { en: '', hi: '' },
                        formulaBox: '',
                      },
                    ],
                  })
                }
                className="text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Section
              </button>
            </div>

            {draft.sections.map((sec, idx) => (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">Section #{idx + 1}</span>
                  {draft.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sections: draft.sections.filter((_, i) => i !== idx),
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
                    value={sec.heading.en}
                    onChange={(e) => {
                      const next = [...draft.sections];
                      next[idx] = { ...sec, heading: { ...sec.heading, en: e.target.value } };
                      setDraft({ ...draft, sections: next });
                    }}
                    placeholder="Section Heading (English)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={sec.heading.hi}
                    onChange={(e) => {
                      const next = [...draft.sections];
                      next[idx] = { ...sec, heading: { ...sec.heading, hi: e.target.value } };
                      setDraft({ ...draft, sections: next });
                    }}
                    placeholder="Section Heading (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <RichTextEditor
                  label="Detailed Explanation (English)"
                  value={sec.contentMarkdown.en}
                  onChange={(html) => {
                    setDraft((prev) => {
                      const next = [...prev.sections];
                      const current = next[idx];
                      if (!current) return prev;
                      next[idx] = {
                        ...current,
                        contentMarkdown: { ...current.contentMarkdown, en: html },
                      };
                      return { ...prev, sections: next };
                    });
                  }}
                />
                <RichTextEditor
                  label="Detailed Explanation (Hindi)"
                  value={sec.contentMarkdown.hi}
                  onChange={(html) => {
                    setDraft((prev) => {
                      const next = [...prev.sections];
                      const current = next[idx];
                      if (!current) return prev;
                      next[idx] = {
                        ...current,
                        contentMarkdown: { ...current.contentMarkdown, hi: html },
                      };
                      return { ...prev, sections: next };
                    });
                  }}
                />

                <input
                  value={sec.formulaBox || ''}
                  onChange={(e) => {
                    const next = [...draft.sections];
                    next[idx] = { ...sec, formulaBox: e.target.value };
                    setDraft({ ...draft, sections: next });
                  }}
                  placeholder="Formula Highlight Box (Optional, e.g. Area = Length × Width)"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-amber-700 dark:text-amber-300"
                />
              </div>
            ))}
          </div>

          {/* 3. Solved Examples */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">3. Solved Examples</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    solvedExamples: [
                      ...draft.solvedExamples,
                      { question: { en: '', hi: '' }, steps: { en: [''], hi: [''] }, finalAnswer: '' },
                    ],
                  })
                }
                className="text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Example
              </button>
            </div>

            {draft.solvedExamples.map((ex, idx) => (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300">Example #{idx + 1}</span>
                  {draft.solvedExamples.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          solvedExamples: draft.solvedExamples.filter((_, i) => i !== idx),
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
                    value={ex.question.en}
                    onChange={(e) => {
                      const next = [...draft.solvedExamples];
                      next[idx] = { ...ex, question: { ...ex.question, en: e.target.value } };
                      setDraft({ ...draft, solvedExamples: next });
                    }}
                    placeholder="Question (English)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={ex.question.hi}
                    onChange={(e) => {
                      const next = [...draft.solvedExamples];
                      next[idx] = { ...ex, question: { ...ex.question, hi: e.target.value } };
                      setDraft({ ...draft, solvedExamples: next });
                    }}
                    placeholder="Question (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <textarea
                    rows={2}
                    value={ex.steps.en.join('\n')}
                    onChange={(e) => {
                      const next = [...draft.solvedExamples];
                      next[idx] = {
                        ...ex,
                        steps: { ...ex.steps, en: e.target.value.split('\n') },
                      };
                      setDraft({ ...draft, solvedExamples: next });
                    }}
                    placeholder="Solution steps in English (one step per line)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={ex.steps.hi.join('\n')}
                    onChange={(e) => {
                      const next = [...draft.solvedExamples];
                      next[idx] = {
                        ...ex,
                        steps: { ...ex.steps, hi: e.target.value.split('\n') },
                      };
                      setDraft({ ...draft, solvedExamples: next });
                    }}
                    placeholder="Solution steps in Hindi (one step per line)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <input
                  value={ex.finalAnswer}
                  onChange={(e) => {
                    const next = [...draft.solvedExamples];
                    next[idx] = { ...ex, finalAnswer: e.target.value };
                    setDraft({ ...draft, solvedExamples: next });
                  }}
                  placeholder="Final Answer (e.g. 24)"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-emerald-700 dark:text-emerald-300 font-bold"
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
                    quickCheck: [
                      ...draft.quickCheck,
                      { question: { en: '', hi: '' }, options: ['', '', '', ''], correctIndex: 0 },
                    ],
                  })
                }
                className="text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl"
              >
                + Add Quiz Question
              </button>
            </div>

            {draft.quickCheck.map((q, idx) => (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Question #{idx + 1}</span>
                  {draft.quickCheck.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          quickCheck: draft.quickCheck.filter((_, i) => i !== idx),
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
                      const next = [...draft.quickCheck];
                      next[idx] = { ...q, question: { ...q.question, en: e.target.value } };
                      setDraft({ ...draft, quickCheck: next });
                    }}
                    placeholder="Quiz Question (English)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <input
                    value={q.question.hi}
                    onChange={(e) => {
                      const next = [...draft.quickCheck];
                      next[idx] = { ...q, question: { ...q.question, hi: e.target.value } };
                      setDraft({ ...draft, quickCheck: next });
                    }}
                    placeholder="Quiz Question (Hindi)"
                    className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {q.options.map((opt, optIdx) => (
                    <input
                      key={optIdx}
                      value={opt}
                      onChange={(e) => {
                        const next = [...draft.quickCheck];
                        const opts = [...q.options];
                        opts[optIdx] = e.target.value;
                        next[idx] = { ...q, options: opts };
                        setDraft({ ...draft, quickCheck: next });
                      }}
                      placeholder={`Option ${optIdx + 1}`}
                      className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                  ))}
                </div>
                <select
                  value={q.correctIndex}
                  onChange={(e) => {
                    const next = [...draft.quickCheck];
                    next[idx] = { ...q, correctIndex: Number(e.target.value) };
                    setDraft({ ...draft, quickCheck: next });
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

          {/* Submit Bar */}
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
                href="/admin/lessons"
                className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white"
              >
                {saving ? 'Saving...' : 'Save Math Lesson'}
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

function MathLessonEditorKeyed() {
  const searchParams = useSearchParams();
  const editSlug = searchParams.get('slug');
  return <MathLessonEditorInner key={editSlug ? `edit-${editSlug}` : 'new-math'} editSlug={editSlug} />;
}

export default function NewMathLessonPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-sm">Loading editor...</div>}>
      <MathLessonEditorKeyed />
    </Suspense>
  );
}
