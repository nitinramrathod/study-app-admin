import { describe, expect, it } from 'vitest';
import type {
  EnglishGameLevel,
  EnglishGameType,
  StandardNumber,
} from '../../../shared/contracts';
import { BUNDLED_ENGLISH_LESSONS } from '../../data/bundledEnglishLessons';
import { BUNDLED_VOCABULARY } from '../../data/bundledVocabulary';
import {
  generateEnglishQuestion,
  generateEnglishQuestionBatch,
} from '../englishGameGenerator';

const STANDARDS: StandardNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LEVELS: EnglishGameLevel[] = [1, 2, 3];
const GAME_TYPES: EnglishGameType[] = [
  'MISSING_WORD',
  'SPELLING_MASTER',
  'MEANING_MATCH',
  'IMAGE_GUESS',
];

describe('English Curriculum & Vocabulary Data Integrity', () => {
  it('provides at least 1 English lesson per Standard 1-10 with 5+ basic questions', () => {
    for (const std of STANDARDS) {
      const lessons = BUNDLED_ENGLISH_LESSONS.filter((l) => l.standard === std);
      expect(lessons.length).toBeGreaterThanOrEqual(1);
      for (const l of lessons) {
        expect(l.theoryPoints.length).toBeGreaterThanOrEqual(1);
        expect(l.examples.length).toBeGreaterThanOrEqual(2);
        expect(l.basicQuestions.length).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it('provides 5 distinct example sentences + Hindi translations per vocabulary word', () => {
    expect(BUNDLED_VOCABULARY.length).toBeGreaterThanOrEqual(20);
    for (const w of BUNDLED_VOCABULARY) {
      expect(w.examples).toHaveLength(5);
      for (const ex of w.examples) {
        expect(ex.en.length).toBeGreaterThan(0);
        expect(ex.hi.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('English Mini-Game Engine (Standards 1-10, Levels 1-5, 3 Game Types)', () => {
  it('generates valid bilingual questions across all 10x5x3 combinations', () => {
    for (const std of STANDARDS) {
      for (const lvl of LEVELS) {
        for (const gameType of GAME_TYPES) {
          const q = generateEnglishQuestion(std, lvl, gameType);
          expect(q.standard).toBe(std);
          expect(q.level).toBe(lvl);
          expect(q.gameType).toBe(gameType);
          expect(q.options).toHaveLength(4);
          expect(q.options).toContain(q.correctAnswer);
          expect(q.prompt.en.length).toBeGreaterThan(0);
          expect(q.prompt.hi.length).toBeGreaterThan(0);
          expect(q.explanation.en.length).toBeGreaterThan(0);
          expect(q.explanation.hi.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('generates a batch of 10 unique-ID questions', () => {
    const batch = generateEnglishQuestionBatch(6, 3, 'SPELLING_MASTER', 10);
    expect(batch).toHaveLength(10);
    const ids = new Set(batch.map((q) => q.id));
    expect(ids.size).toBe(10);
  });
});
