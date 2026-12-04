import { describe, expect, it } from 'vitest';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type MathLevelConfigPayload,
} from '../../../shared/contracts';
import {
  generateDynamicLevelQuestion,
  generateDynamicLevelQuestionBatch,
} from '../../../shared/mathLevelGenerator';
import {
  calculateLevelStars,
  DEFAULT_MATH_LEVEL_CONFIGS,
  resolveMathLevelConfig,
} from '../../../shared/mathLevelPresets';
import { isValidVisibleMathQuestion } from '../questionGenerator';

describe('100-Level Dynamic Math Config & Star System', () => {
  it('resolves valid configurations for every level 1-100 across all math games', () => {
    for (const gameType of MATH_GAME_TYPES) {
      for (let level = 1; level <= 100; level++) {
        const cfg = resolveMathLevelConfig(DEFAULT_MATH_LEVEL_CONFIGS, gameType, level);
        expect(cfg.gameType).toBe(gameType);
        expect(level).toBeGreaterThanOrEqual(cfg.startLevel);
        expect(level).toBeLessThanOrEqual(cfg.endLevel);
      }
    }
  });

  it('follows the exact 100-level Addition digit & decimal progression', () => {
    const parseAddOperands = (expr: string): [number, number] => {
      const [lhs, rhs] = expr.split('+').map((s) => Number(s.trim()));
      return [lhs, rhs];
    };

    // 1-10: Single-digit addition
    for (let i = 0; i < 15; i++) {
      const q = generateDynamicLevelQuestion('ADD', (i % 10) + 1);
      const [a, b] = parseAddOperands(q.expression);
      expect(Number.isInteger(a)).toBe(true);
      expect(Number.isInteger(b)).toBe(true);
      expect(a).toBeGreaterThanOrEqual(1);
      expect(a).toBeLessThanOrEqual(9);
      expect(b).toBeGreaterThanOrEqual(1);
      expect(b).toBeLessThanOrEqual(9);
    }

    // 11-20: Single-digit + Two-digit addition
    for (let i = 0; i < 15; i++) {
      const q = generateDynamicLevelQuestion('ADD', 11 + (i % 10));
      const [a, b] = parseAddOperands(q.expression);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      expect(lo).toBeGreaterThanOrEqual(1);
      expect(lo).toBeLessThanOrEqual(9);
      expect(hi).toBeGreaterThanOrEqual(10);
      expect(hi).toBeLessThanOrEqual(99);
    }

    // 21-30: Two-digit addition
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 21 + i);
      const [a, b] = parseAddOperands(q.expression);
      expect(a).toBeGreaterThanOrEqual(10);
      expect(a).toBeLessThanOrEqual(99);
      expect(b).toBeGreaterThanOrEqual(10);
      expect(b).toBeLessThanOrEqual(99);
      expect(Number.isInteger(Number(q.correctAnswer))).toBe(true);
    }

    // 31-50: Two-digit addition with decimals
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 31 + i * 2);
      expect(q.expression).toContain('.');
    }

    // 51-70: Three-digit addition
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 51 + i * 2);
      const [a, b] = parseAddOperands(q.expression);
      expect(a).toBeGreaterThanOrEqual(100);
      expect(a).toBeLessThanOrEqual(999);
      expect(b).toBeGreaterThanOrEqual(100);
      expect(b).toBeLessThanOrEqual(999);
    }

    // 71-80: Three-digit addition with decimals
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 71 + i);
      const [a, b] = parseAddOperands(q.expression);
      expect(a).toBeGreaterThanOrEqual(100);
      expect(b).toBeGreaterThanOrEqual(100);
      expect(q.expression).toContain('.');
    }

    // 81-90: Four-digit addition
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 81 + i);
      const [a, b] = parseAddOperands(q.expression);
      expect(a).toBeGreaterThanOrEqual(1000);
      expect(a).toBeLessThanOrEqual(9999);
      expect(b).toBeGreaterThanOrEqual(1000);
      expect(b).toBeLessThanOrEqual(9999);
    }

    // 91-100: Four-digit addition with decimals
    for (let i = 0; i < 10; i++) {
      const q = generateDynamicLevelQuestion('ADD', 91 + i);
      const [a, b] = parseAddOperands(q.expression);
      expect(a).toBeGreaterThanOrEqual(1000);
      expect(b).toBeGreaterThanOrEqual(1000);
      expect(q.expression).toContain('.');
    }
  });

  it('generates valid 10-question batches with 4 unique options across sample levels of all 8 games', () => {
    const sampleLevels = [1, 15, 35, 65, 85, 100];
    for (const gameType of MATH_GAME_TYPES as MathGameType[]) {
      for (const lvl of sampleLevels) {
        const batch = generateDynamicLevelQuestionBatch(
          gameType,
          lvl,
          DEFAULT_MATH_LEVEL_CONFIGS,
          10
        );
        expect(batch).toHaveLength(10);
        for (const q of batch) {
          expect(q.level).toBe(lvl);
          expect(q.operation).toBe(gameType);
          expect(q.options).toHaveLength(4);
          expect(new Set(q.options).size).toBe(4);
          expect(q.options[q.correctIndex]).toBe(q.correctAnswer);
          expect(isValidVisibleMathQuestion(q)).toBe(true);
        }
      }
    }
  });

  it('respects dynamic Admin-configured level overrides on the fly', () => {
    const adminOverride: MathLevelConfigPayload[] = [
      {
        id: 'custom_add_5',
        gameType: 'ADD',
        startLevel: 5,
        endLevel: 5,
        label: 'Custom Admin Override Level 5',
        operand1Digits: 3,
        operand2Digits: 3,
        operand1Min: 500,
        operand1Max: 520,
        operand2Min: 300,
        operand2Max: 320,
        allowDecimals: false,
        decimalPlaces: 0,
        pattern: 'STANDARD',
        questionsPerLevel: 6,
        timeLimitSeconds: 18,
        passAccuracyPct: 50,
        isPublished: true,
        version: 9,
      },
    ];

    const batch = generateDynamicLevelQuestionBatch('ADD', 5, adminOverride);
    expect(batch).toHaveLength(6);
    for (const q of batch) {
      expect(q.timeLimitSeconds).toBe(18);
      const [a, b] = q.expression.split('+').map((s) => Number(s.trim()));
      expect(a).toBeGreaterThanOrEqual(500);
      expect(a).toBeLessThanOrEqual(520);
      expect(b).toBeGreaterThanOrEqual(300);
      expect(b).toBeLessThanOrEqual(320);
    }
  });

  it('awards 1, 1.5, 2, 2.5, or 3 stars based on performance accuracy', () => {
    expect(calculateLevelStars(30)).toEqual({ completed: false, starsEarned: 0 });
    expect(calculateLevelStars(40)).toEqual({ completed: true, starsEarned: 1 });
    expect(calculateLevelStars(60)).toEqual({ completed: true, starsEarned: 1.5 });
    expect(calculateLevelStars(75)).toEqual({ completed: true, starsEarned: 2 });
    expect(calculateLevelStars(90)).toEqual({ completed: true, starsEarned: 2.5 });
    expect(calculateLevelStars(100)).toEqual({ completed: true, starsEarned: 3 });
  });
});
