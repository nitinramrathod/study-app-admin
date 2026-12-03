import { describe, expect, it } from 'vitest';
import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type OperationType,
  type StandardNumber,
} from '../../../shared/contracts';
import { generateSmartOptions } from '../distractorGenerator';
import {
  generateQuestion,
  generateQuestionBatch,
  isValidVisibleMathQuestion,
} from '../questionGenerator';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LEVELS: DifficultyLevel[] = [1, 2, 3];
const OPERATIONS: OperationType[] = ['ADD', 'SUB', 'MUL', 'DIV', 'SQRT', 'BODMAS', 'MIXED'];

describe('Smart Distractor Engine', () => {
  it('always returns 4 unique options containing the correct answer', () => {
    for (let i = 0; i < 50; i++) {
      const res = generateSmartOptions({
        correctAnswer: 24,
        standard: 3,
        operation: 'MUL',
        operands: [6, 4],
      });
      expect(res.options).toHaveLength(4);
      expect(new Set(res.options).size).toBe(4);
      expect(res.options[res.correctIndex]).toBe(24);
    }
  });

  it('includes operation confusion distractor when applicable (6 * 4 -> 10)', () => {
    const res = generateSmartOptions({
      correctAnswer: 24,
      standard: 3,
      operation: 'MUL',
      operands: [6, 4],
    });
    expect(res.options).toContain(10);
  });

  it('includes sign-flip distractor for Std 6+ negative answers', () => {
    const res = generateSmartOptions({
      correctAnswer: -5,
      standard: 6,
      operation: 'SUB',
    });
    expect(res.options).toContain(5);
    expect(res.options).toHaveLength(4);
    expect(res.options[res.correctIndex]).toBe(-5);
  });

  it('does not generate negative distractors for Std 1-5 non-negative answers', () => {
    for (let i = 0; i < 30; i++) {
      const res = generateSmartOptions({
        correctAnswer: 2,
        standard: 1,
        operation: 'SUB',
        operands: [5, 3],
        allowNegative: false,
      });
      for (const opt of res.options) {
        expect(Number(opt)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('Procedural Question Engine (Standards 1-10, Levels 1-5, All Operations)', () => {
  it('generates valid bilingual questions across the entire 10x5x5 matrix', () => {
    for (const std of STANDARDS) {
      for (const level of LEVELS) {
        for (const op of OPERATIONS) {
          const q = generateQuestion(std, level, op);
          expect(q.standard).toBe(std);
          expect(q.level).toBe(level);
          expect(q.operation).toBe(op);
          expect(q.timeLimitSeconds).toBe(LEVEL_TIMER_SECONDS[level]);
          expect(q.prompt.en.length).toBeGreaterThan(0);
          expect(q.prompt.hi.length).toBeGreaterThan(0);
          expect(q.explanation.en.length).toBeGreaterThan(0);
          expect(q.explanation.hi.length).toBeGreaterThan(0);
          expect(q.expression.length).toBeGreaterThan(0);
          expect(q.options).toHaveLength(4);
          expect(new Set(q.options).size).toBe(4);
          expect(q.options[q.correctIndex]).toBe(q.correctAnswer);
        }
      }
    }
  });

  it('generates a batch of 10 unique-ID questions without duplicate expressions', () => {
    for (const op of ['ADD', 'SUB', 'MUL', 'DIV', 'BODMAS', 'MIXED'] as OperationType[]) {
      for (const std of [1, 3, 7] as StandardNumber[]) {
        const batch = generateQuestionBatch(std, 1, op, 10);
        expect(batch).toHaveLength(10);
        const ids = new Set(batch.map((q) => q.id));
        expect(ids.size).toBe(10);
        const signatures = new Set(batch.map((q) => `${q.prompt.en}::${q.expression.replace(/\s+/g, '')}`));
        expect(signatures.size).toBe(10);
      }
    }
  });

  it('ensures every generated question across all standards, levels, and operations has visible operands', () => {
    for (const std of STANDARDS) {
      for (const level of LEVELS) {
        for (const op of OPERATIONS) {
          const batch = generateQuestionBatch(std, level, op, 10);
          for (const q of batch) {
            expect(isValidVisibleMathQuestion(q)).toBe(true);
            expect(q.expression).not.toMatch(/\b(NaN|undefined|null|Infinity)\b/i);
          }
        }
      }
    }
  });

  it('rejects expressions with missing operands or NaN via isValidVisibleMathQuestion', () => {
    const sample = generateQuestion(5, 1, 'ADD');
    expect(isValidVisibleMathQuestion(sample)).toBe(true);
    expect(isValidVisibleMathQuestion({ ...sample, expression: '4.3 + ' })).toBe(false);
    expect(isValidVisibleMathQuestion({ ...sample, expression: '4.3 + NaN' })).toBe(false);
    expect(isValidVisibleMathQuestion({ ...sample, expression: '' })).toBe(false);
  });
});
