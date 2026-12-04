import { describe, expect, it } from 'vitest';
import type { EnglishGameQuestionPayload } from '../../../shared/contracts';
import { distributeEnglishQuestionOptions } from '../optionShuffle';

function makeDummyQuestion(i: number): EnglishGameQuestionPayload {
  return {
    id: `q_${i}`,
    standard: 5,
    level: 2,
    gameType: 'MISSING_WORD',
    prompt: { en: 'Pick:', hi: 'चुनें:' },
    questionText: `Sentence ${i} ___`,
    hint: { en: 'h', hi: 'h' },
    options: ['RightAns', 'Wrong1', 'Wrong2', 'Wrong3'],
    correctAnswer: 'RightAns',
    explanation: { en: 'e', hi: 'e' },
  };
}

describe('distributeEnglishQuestionOptions', () => {
  it('distributes correct answers across A/B/C/D without repeating the same slot consecutively', () => {
    const batch = Array.from({ length: 12 }, (_, i) => makeDummyQuestion(i));
    const shuffled = distributeEnglishQuestionOptions(batch);

    const indices = shuffled.map((q) => (q.options ?? []).indexOf(q.correctAnswer));
    expect(indices.every((idx) => idx >= 0 && idx < 4)).toBe(true);

    // Never consecutive same slot
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]).not.toBe(indices[i - 1]);
    }

    // Covers all 4 slots A/B/C/D
    expect(new Set(indices).size).toBe(4);
  });
});
