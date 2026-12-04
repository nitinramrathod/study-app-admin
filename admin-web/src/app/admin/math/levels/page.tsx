'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type MathLevelConfigPayload,
  type MathQuestion,
  type MathQuestionPattern,
  type StudentLevelProgressPayload,
} from '@/shared/contracts';
import { generateDynamicLevelQuestionBatch } from '@/shared/mathLevelGenerator';
import {
  MATH_GAME_METADATA,
  resolveMathLevelConfig,
} from '@/shared/mathLevelPresets';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DataTable } from '@/components/DataTable';

interface GameStatsRow {
  gameType: MathGameType;
  completions: number;
  totalStars: number;
  avgAccuracy: number;
  uniqueStudents: number;
}

const PATTERNS: { value: MathQuestionPattern; label: string }[] = [
  { value: 'STANDARD', label: 'Standard' },
  { value: 'NO_CARRY', label: 'No Carry (Addition)' },
  { value: 'WITH_CARRY', label: 'With Carry (Addition)' },
  { value: 'NO_BORROW', label: 'No Borrow (Subtraction)' },
  { value: 'WITH_BORROW', label: 'With Borrow (Subtraction)' },
  { value: 'EXACT_DIVISION', label: 'Exact Integer Division' },
  { value: 'DECIMAL_EXACT', label: 'Decimal Precision' },
  { value: 'PERFECT_SQUARE', label: 'Perfect Squares / Roots' },
  { value: 'COMPOUND_ROOT', label: 'Compound Roots (√a + √b)' },
  { value: 'ORDER_BRACKETS', label: 'BODMAS Brackets & Order' },
  { value: 'MIXED_OPS', label: 'Mixed All Operations' },
];

function createEmptyDraft(gameType: MathGameType): MathLevelConfigPayload {
  return {
    id: '',
    gameType,
    startLevel: 1,
    endLevel: 10,
    label: '',
    description: '',
    operand1Digits: 1,
    operand2Digits: 1,
    operand1Min: undefined,
    operand1Max: undefined,
    operand2Min: undefined,
    operand2Max: undefined,
    allowDecimals: false,
    decimalPlaces: 0,
    pattern: 'STANDARD',
    allowCarry: true,
    requireCarry: false,
    allowBorrow: true,
    requireBorrow: false,
    allowNegative: false,
    allowMissingOperand: false,
    exactDivisionOnly: true,
    perfectSquareOnly: true,
    includeBrackets: false,
    termCount: 2,
    questionsPerLevel: 10,
    timeLimitSeconds: 20,
    passAccuracyPct: 40,
    isPublished: true,
    version: 1,
  };
}

function AdminMathLevelsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameTypeParam = searchParams.get('gameType');
  const urlGame: MathGameType =
    gameTypeParam && MATH_GAME_TYPES.includes(gameTypeParam as MathGameType)
      ? (gameTypeParam as MathGameType)
      : 'ADD';
  const [manualOverride, setManualOverride] = useState<{
    forParam: string | null;
    game: MathGameType;
  } | null>(null);
  const selectedGame =
    manualOverride && manualOverride.forParam === gameTypeParam ? manualOverride.game : urlGame;
  const [configs, setConfigs] = useState<MathLevelConfigPayload[]>([]);
  const [statsByGame, setStatsByGame] = useState<GameStatsRow[]>([]);
  const [recentProgress, setRecentProgress] = useState<StudentLevelProgressPayload[]>([]);
  const [loading, setLoading] = useState(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<MathLevelConfigPayload>(() => createEmptyDraft(urlGame));
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [previewLevel, setPreviewLevel] = useState(1);
  const [previewQuestions, setPreviewQuestions] = useState<MathQuestion[]>([]);

  const [confirmAction, setConfirmAction] = useState<
    | { type: 'PUBLISH'; item: MathLevelConfigPayload }
    | { type: 'DELETE'; item: MathLevelConfigPayload }
    | { type: 'RESET_GAME'; gameType: MathGameType }
    | null
  >(null);
  const [busyConfirm, setBusyConfirm] = useState(false);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/math-levels?gameType=ALL', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setConfigs(data.configs || []);
        setStatsByGame(data.statsByGame || []);
        setRecentProgress(data.recentProgress || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/math-levels?gameType=ALL', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) {
          setConfigs(data.configs || []);
          setStatsByGame(data.statsByGame || []);
          setRecentProgress(data.recentProgress || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const gameConfigs = useMemo(
    () =>
      configs
        .filter((c) => c.gameType === selectedGame)
        .sort((a, b) => a.startLevel - b.startLevel || a.endLevel - b.endLevel),
    [configs, selectedGame]
  );

  const activeGameStats = useMemo(
    () => statsByGame.find((s) => s.gameType === selectedGame),
    [statsByGame, selectedGame]
  );

  // Coverage map across levels 1..100 for the selected game
  const coverageGrid = useMemo(() => {
    return Array.from({ length: 100 }, (_, i) => {
      const lvl = i + 1;
      const matchingPub = gameConfigs.filter(
        (c) => c.isPublished !== false && lvl >= c.startLevel && lvl <= c.endLevel
      );
      const matchingDraft = gameConfigs.filter(
        (c) => c.isPublished === false && lvl >= c.startLevel && lvl <= c.endLevel
      );
      const status: 'LIVE' | 'DRAFT' | 'GAP' =
        matchingPub.length > 0 ? 'LIVE' : matchingDraft.length > 0 ? 'DRAFT' : 'GAP';
      const resolved = resolveMathLevelConfig(configs, selectedGame, lvl);
      return { level: lvl, status, ruleLabel: resolved.label };
    });
  }, [configs, gameConfigs, selectedGame]);

  const liveLevelsCount = coverageGrid.filter((g) => g.status === 'LIVE').length;
  const numLevelsInDraft = Math.max(
    1,
    (Number(draft.endLevel) || 1) - (Number(draft.startLevel) || 1) + 1
  );

  const runPreviewForLevel = useCallback(
    (lvl: number, sourceConfigs: MathLevelConfigPayload[] = configs) => {
      const clamped = Math.max(1, Math.min(100, Math.round(lvl || 1)));
      setPreviewLevel(clamped);
      const generated = generateDynamicLevelQuestionBatch(
        selectedGame,
        clamped,
        sourceConfigs.length > 0 ? sourceConfigs : undefined,
        5
      );
      setPreviewQuestions(generated);
    },
    [configs, selectedGame]
  );

  const openNewEditor = () => {
    setDraft(createEmptyDraft(selectedGame));
    setEditorOpen(true);
    setStatusMessage(null);
  };

  const openEditEditor = (item: MathLevelConfigPayload) => {
    setDraft({ ...item });
    setEditorOpen(true);
    setStatusMessage(null);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/admin/math-levels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMessage({ tone: 'err', text: json.error || 'Failed to save rule' });
        return;
      }
      setStatusMessage({
        tone: 'ok',
        text: `Saved "${json.config.label}" (Levels ${json.config.startLevel}–${json.config.endLevel}, v${json.config.version}). Mobile devices will pick this up on next sync.`,
      });
      setEditorOpen(false);
      await fetchConfigs();
      runPreviewForLevel(json.config.startLevel);
    } catch {
      setStatusMessage({ tone: 'err', text: 'Network error while saving' });
    } finally {
      setSaving(false);
    }
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    setBusyConfirm(true);
    try {
      if (confirmAction.type === 'PUBLISH') {
        await fetch('/api/admin/math-levels', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: confirmAction.item.id,
            isPublished: !(confirmAction.item.isPublished ?? true),
          }),
        });
      } else if (confirmAction.type === 'DELETE') {
        await fetch(`/api/admin/math-levels?id=${encodeURIComponent(confirmAction.item.id)}`, {
          method: 'DELETE',
        });
      } else if (confirmAction.type === 'RESET_GAME') {
        await fetch('/api/admin/math-levels', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'RESET_DEFAULTS',
            gameType: confirmAction.gameType,
          }),
        });
      }
      await fetchConfigs();
      setConfirmAction(null);
    } finally {
      setBusyConfirm(false);
    }
  };

  return (
    <AdminShell
      title="Math 100-Level Configurator"
      subtitle="Control digits, decimals, borrowing/carrying, timers, and dynamic Q&A generation rules for every game from Level 1 to Level 100."
    >
      <div className="w-full space-y-6">
        {/* Game Type Tabs Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {MATH_GAME_TYPES.map((gt) => {
            const meta = MATH_GAME_METADATA[gt];
            const active = selectedGame === gt;
            const gtRules = configs.filter((c) => c.gameType === gt && c.isPublished !== false);
            const gtStats = statsByGame.find((s) => s.gameType === gt);
            return (
              <button
                key={gt}
                type="button"
                onClick={() => {
                  setManualOverride({ forParam: gameTypeParam, game: gt });
                  setPreviewQuestions([]);
                  setEditorOpen(false);
                  router.replace(`/admin/math/levels?gameType=${gt}`, { scroll: false });
                }}
                className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-indigo-300 dark:hover:border-indigo-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`w-8 h-8 rounded-xl text-sm font-black flex items-center justify-center ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    }`}
                  >
                    {meta.symbol}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {gtRules.length} rules
                  </span>
                </div>
                <div className="text-xs font-extrabold truncate">{meta.nameEn}</div>
                <div
                  className={`text-[10px] mt-0.5 truncate ${
                    active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {gtStats?.completions ? `${gtStats.completions} clears · ★${gtStats.totalStars}` : meta.shortTag}
                </div>
              </button>
            );
          })}
        </section>

        {/* Action & Coverage Header */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {MATH_GAME_METADATA[selectedGame].nameEn} ({MATH_GAME_METADATA[selectedGame].symbol}) — 100-Level Progression
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {liveLevelsCount}/100 levels configured live · {activeGameStats?.uniqueStudents ?? 0} students active · Average accuracy {activeGameStats?.avgAccuracy ?? 0}%
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={fetchConfigs}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'RESET_GAME', gameType: selectedGame })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Default Presets</span>
              </button>
              <button
                type="button"
                onClick={openNewEditor}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-extrabold text-white shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Level Range Rule</span>
              </button>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 ${
                statusMessage.tone === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-500/30 dark:text-emerald-200'
                  : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-500/30 dark:text-rose-200'
              }`}
            >
              <span>{statusMessage.text}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 1-100 Interactive Coverage Strip */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              <span>Levels 1–100 Coverage Map (click any level cell to preview generated Q&amp;As):</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Live Rule
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Draft Only
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-400" /> Uncovered (Fallback)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-10 sm:grid-cols-20 lg:grid-cols-25 gap-1">
              {coverageGrid.map((cell) => (
                <button
                  key={cell.level}
                  type="button"
                  onClick={() => runPreviewForLevel(cell.level)}
                  title={`Level ${cell.level}: ${cell.ruleLabel} (${cell.status})`}
                  className={`h-7 rounded-md text-[10px] font-bold transition-transform hover:scale-105 cursor-pointer border ${
                    previewLevel === cell.level && previewQuestions.length > 0
                      ? 'ring-2 ring-indigo-600 dark:ring-white'
                      : ''
                  } ${
                    cell.status === 'LIVE'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                      : cell.status === 'DRAFT'
                      ? 'bg-amber-400/20 border-amber-400/50 text-amber-800 dark:text-amber-300'
                      : 'bg-rose-500/15 border-rose-400/50 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {cell.level}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Rule Editor Form */}
        {editorOpen && (
          <form
            onSubmit={handleSaveRule}
            className="bg-white dark:bg-slate-900 border-2 border-indigo-300 dark:border-indigo-500/50 rounded-2xl p-5 sm:p-6 shadow-md space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {draft.id ? `Edit Rule: ${draft.label}` : `New ${MATH_GAME_METADATA[draft.gameType].nameEn} Level Rule`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Covers {numLevelsInDraft} level{numLevelsInDraft > 1 ? 's' : ''} (Level {draft.startLevel} to Level {draft.endLevel})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Game Type
                </label>
                <select
                  value={draft.gameType}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, gameType: e.target.value as MathGameType }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {MATH_GAME_TYPES.map((gt) => (
                    <option key={gt} value={gt}>
                      {MATH_GAME_METADATA[gt].nameEn} ({MATH_GAME_METADATA[gt].symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Starting Level (1–100)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={draft.startLevel}
                  onChange={(e) => {
                    const start = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                    setDraft((prev) => ({
                      ...prev,
                      startLevel: start,
                      endLevel: Math.max(start, prev.endLevel),
                    }));
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Ending Level ({draft.startLevel}–100)
                </label>
                <input
                  type="number"
                  min={draft.startLevel}
                  max={100}
                  required
                  value={draft.endLevel}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      endLevel: Math.max(prev.startLevel, Math.min(100, Number(e.target.value) || prev.startLevel)),
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Number of Levels Covered
                </label>
                <div className="w-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-500/30 rounded-xl px-3 py-2 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                  {numLevelsInDraft} Levels (L{draft.startLevel}–L{draft.endLevel})
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rule Label *
                </label>
                <input
                  type="text"
                  required
                  value={draft.label}
                  onChange={(e) => setDraft((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="e.g. Two-digit Addition with Decimals"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rule Description
                </label>
                <input
                  type="text"
                  value={draft.description || ''}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Short description displayed in level chapter header"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Operand 1 Digits
                </label>
                <select
                  value={draft.operand1Digits}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, operand1Digits: Number(e.target.value) }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} Digit{d > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Operand 2 Digits
                </label>
                <select
                  value={draft.operand2Digits}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, operand2Digits: Number(e.target.value) }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} Digit{d > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Op 1 Min (Optional)
                </label>
                <input
                  type="number"
                  value={draft.operand1Min ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      operand1Min: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Auto"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Op 1 Max (Optional)
                </label>
                <input
                  type="number"
                  value={draft.operand1Max ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      operand1Max: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Auto"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Op 2 Min (Optional)
                </label>
                <input
                  type="number"
                  value={draft.operand2Min ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      operand2Min: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Auto"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Op 2 Max (Optional)
                </label>
                <input
                  type="number"
                  value={draft.operand2Max ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      operand2Max: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Auto"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Generation Pattern
                </label>
                <select
                  value={draft.pattern}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      pattern: e.target.value as MathQuestionPattern,
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {PATTERNS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Decimal Precision
                </label>
                <select
                  value={draft.allowDecimals ? String(draft.decimalPlaces || 1) : '0'}
                  onChange={(e) => {
                    const dp = Number(e.target.value) as 0 | 1 | 2;
                    setDraft((prev) => ({
                      ...prev,
                      allowDecimals: dp > 0,
                      decimalPlaces: dp,
                    }));
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="0">Whole Numbers Only</option>
                  <option value="1">1 Decimal Place (0.1)</option>
                  <option value="2">2 Decimal Places (0.01)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Questions / Level
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={draft.questionsPerLevel}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      questionsPerLevel: Math.max(1, Math.min(50, Number(e.target.value) || 10)),
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Timer Seconds / Q
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={draft.timeLimitSeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      timeLimitSeconds: Math.max(5, Math.min(120, Number(e.target.value) || 20)),
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Pass Accuracy (%)
                </label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={draft.passAccuracyPct}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      passAccuracyPct: Math.max(10, Math.min(100, Number(e.target.value) || 40)),
                    }))
                  }
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Game-specific Rule Flags */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                Game-Specific Generation Rules
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.allowCarry)}
                    onChange={(e) => setDraft((p) => ({ ...p, allowCarry: e.target.checked }))}
                  />
                  <span>Allow Carry</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.requireCarry)}
                    onChange={(e) => setDraft((p) => ({ ...p, requireCarry: e.target.checked }))}
                  />
                  <span>Require Carry</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.allowBorrow)}
                    onChange={(e) => setDraft((p) => ({ ...p, allowBorrow: e.target.checked }))}
                  />
                  <span>Allow Borrow</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.requireBorrow)}
                    onChange={(e) => setDraft((p) => ({ ...p, requireBorrow: e.target.checked }))}
                  />
                  <span>Require Borrow</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.exactDivisionOnly)}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, exactDivisionOnly: e.target.checked }))
                    }
                  />
                  <span>Exact Division Only</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.includeBrackets)}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, includeBrackets: e.target.checked }))
                    }
                  />
                  <span>Include Brackets (BODMAS)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isPublished !== false}
                    onChange={(e) => setDraft((p) => ({ ...p, isPublished: e.target.checked }))}
                  />
                  <span>Published Live</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-xs font-extrabold text-white cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Level Configuration'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Rule Bands Table */}
        <DataTable
          rows={gameConfigs}
          loading={loading}
          getRowKey={(c) => c.id}
          getSearchText={(c) => `${c.label} ${c.description || ''} ${c.pattern} ${c.startLevel}-${c.endLevel}`}
          getIsPublished={(c) => c.isPublished !== false}
          searchPlaceholder={`Search ${MATH_GAME_METADATA[selectedGame].nameEn} level bands...`}
          defaultSortKey="startLevel"
          defaultLimit={25}
          columns={[
            {
              key: 'startLevel',
              label: 'Level Range',
              sortValue: (c) => c.startLevel * 1000 + c.endLevel,
              render: (c) => (
                <div className="space-y-0.5">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 text-xs font-extrabold whitespace-nowrap">
                    L{c.startLevel}–L{c.endLevel} ({c.endLevel - c.startLevel + 1} lvls)
                  </span>
                </div>
              ),
            },
            {
              key: 'label',
              label: 'Rule & Description',
              sortValue: (c) => c.label,
              render: (c) => (
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">{c.label}</div>
                  {c.description ? (
                    <div className="text-xs text-slate-500 dark:text-slate-400">{c.description}</div>
                  ) : null}
                </div>
              ),
            },
            {
              key: 'digits',
              label: 'Digits & Decimals',
              render: (c) => (
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    Op1: {c.operand1Digits}d · Op2: {c.operand2Digits}d
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {c.allowDecimals ? `${c.decimalPlaces} decimal places` : 'Whole numbers'}
                    {c.operand1Min !== undefined && c.operand1Max !== undefined
                      ? ` · [${c.operand1Min}..${c.operand1Max}]`
                      : ''}
                  </div>
                </div>
              ),
            },
            {
              key: 'pattern',
              label: 'Pattern & Rules',
              render: (c) => (
                <div className="text-xs space-y-0.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold">
                    {c.pattern}
                  </span>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {c.questionsPerLevel} Qs · {c.timeLimitSeconds}s · Pass {c.passAccuracyPct}%
                  </div>
                </div>
              ),
            },
            {
              key: 'isPublished',
              label: 'Status',
              sortValue: (c) => (c.isPublished !== false ? 1 : 0),
              render: (c) => {
                const pub = c.isPublished !== false;
                return (
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      pub
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-500/30'
                        : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-500/30'
                    }`}
                  >
                    {pub ? `Live (v${c.version})` : 'Draft'}
                  </span>
                );
              },
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (c) => {
                const pub = c.isPublished !== false;
                return (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => runPreviewForLevel(c.startLevel)}
                      className="inline-flex items-center gap-1 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 dark:bg-indigo-900/60 dark:hover:bg-indigo-800 dark:text-indigo-200 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'PUBLISH', item: c })}
                      className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                        pub
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/70 dark:hover:bg-amber-900 dark:text-amber-300'
                          : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300'
                      }`}
                    >
                      {pub ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{pub ? 'Unpublish' : 'Publish'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditEditor(c)}
                      className="inline-flex items-center gap-1 text-xs bg-sky-100 hover:bg-sky-200 text-sky-800 dark:bg-sky-900/60 dark:hover:bg-sky-800 dark:text-sky-300 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'DELETE', item: c })}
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

        {/* Live Dynamic Question Generator Preview */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Live Dynamic Generator Simulator ({MATH_GAME_METADATA[selectedGame].nameEn} · Level {previewLevel})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Preview exact auto-generated questions &amp; 4 options produced on the fly for mobile learners.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Level:</label>
              <input
                type="number"
                min={1}
                max={100}
                value={previewLevel}
                onChange={(e) => setPreviewLevel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                className="w-20 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => runPreviewForLevel(previewLevel)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Generate 5 Questions</span>
              </button>
            </div>
          </div>

          {previewQuestions.length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Click any level cell in the 1–100 grid above or click &quot;Generate 5 Questions&quot; to test live dynamic Q&amp;As.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
              {previewQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>Q#{idx + 1} · {q.configLabel}</span>
                    <span>{q.timeLimitSeconds}s</span>
                  </div>
                  <div className="text-lg font-black text-slate-900 dark:text-white">
                    {q.expression}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className={`px-2 py-1 rounded-lg text-xs font-bold text-center border ${
                          optIdx === q.correctIndex
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-500/20 dark:border-emerald-500/40 dark:text-emerald-300'
                            : 'bg-white border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {String(opt)}
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {q.explanation.en}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Synced Student Level Achievements */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Recent Student Level Achievements
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Synced per-game, per-level completion records and star ratings (1 to 3 ★)
              </p>
            </div>
          </div>

          {recentProgress.filter((r) => r.gameType === selectedGame).length === 0 ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No level completions synced yet for {MATH_GAME_METADATA[selectedGame].nameEn}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {recentProgress
                .filter((r) => r.gameType === selectedGame)
                .map((row) => (
                  <div
                    key={`${row.deviceUserId}-${row.gameType}-${row.level}`}
                    className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {row.studentName || row.deviceUserId}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 text-[11px] font-black">
                        <Star className="w-3 h-3 fill-current" />
                        {row.bestStars}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1">
                      {row.completed && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                      Level {row.level} · Best {row.bestAccuracyPct}%
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Correct {row.correctCount}/{row.questionsAttempted} · Attempts {row.attemptsCount}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(confirmAction)}
        busy={busyConfirm}
        tone={confirmAction?.type === 'DELETE' ? 'danger' : 'warning'}
        title={
          confirmAction?.type === 'DELETE'
            ? 'Delete Level Config?'
            : confirmAction?.type === 'RESET_GAME'
            ? `Restore Default Presets for ${MATH_GAME_METADATA[confirmAction.gameType].nameEn}?`
            : confirmAction?.item.isPublished !== false
            ? 'Unpublish Level Rule?'
            : 'Publish Level Rule?'
        }
        message={
          confirmAction?.type === 'DELETE'
            ? `Delete "${confirmAction.item.label}" (L${confirmAction.item.startLevel}–L${confirmAction.item.endLevel})?`
            : confirmAction?.type === 'RESET_GAME'
            ? `This replaces all custom level rules for ${MATH_GAME_METADATA[confirmAction.gameType].nameEn} with the default 100-level progression presets.`
            : confirmAction?.item.isPublished !== false
            ? 'Unpublished rules stop syncing to student devices.'
            : 'Publishing makes this rule immediately live on next mobile app sync.'
        }
        confirmLabel={
          confirmAction?.type === 'DELETE'
            ? 'Yes, Delete'
            : confirmAction?.type === 'RESET_GAME'
            ? 'Restore Defaults'
            : 'Confirm'
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirm}
      />
    </AdminShell>
  );
}

export default function AdminMathLevelsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-400">Loading math levels...</div>}>
      <AdminMathLevelsInner />
    </Suspense>
  );
}
