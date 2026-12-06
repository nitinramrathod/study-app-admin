import { describe, expect, it } from 'vitest';
import type { VocabularyWordPayload } from '../../../shared/contracts';
import { evaluateSpokenRevisionAnswer, getRecapWordsByMode } from '../revisionEngine';

const SAMPLE_WORD: VocabularyWordPayload = {
  slug: 'vocab-curious',
  standard: 5,
  word: 'Curious',
  partOfSpeech: 'Adjective',
  pronunciation: 'kyoor-ee-uhs',
  hindiMeaning: 'जिज्ञासु (Eager to know)',
  examples: [{ en: 'She is curious.', hi: 'वह जिज्ञासु है।' }],
  version: 1,
};

describe('revisionEngine', () => {
  it('groups learned words into today, yesterday, and allLearnedWords preserving latest order', () => {
    const entries = [
      { word_slug: 'vocab-curious', learned_date: '2026-12-04', learned_at: '2026-12-04T10:00:00Z' },
      { word_slug: 'vocab-brave', learned_date: '2026-12-03', learned_at: '2026-12-03T10:00:00Z' },
    ];
    const braveWord: VocabularyWordPayload = {
      ...SAMPLE_WORD,
      slug: 'vocab-brave',
      word: 'Brave',
      hindiMeaning: 'बहादुर (Courageous)',
    };

    const res = getRecapWordsByMode(
      entries,
      [braveWord, SAMPLE_WORD],
      '2026-12-04',
      '2026-12-03'
    );

    expect(res.todayWords.map((w) => w.slug)).toEqual(['vocab-curious']);
    expect(res.yesterdayWords.map((w) => w.slug)).toEqual(['vocab-brave']);
    expect(res.allLearnedWords.map((w) => w.slug)).toEqual(['vocab-curious', 'vocab-brave']);
  });

  it('marks answer right when spelling matches even without Hindi meaning', () => {
    const res = evaluateSpokenRevisionAnswer('c u r i o u s', SAMPLE_WORD);
    expect(res.spellingMatched).toBe(true);
    expect(res.isCorrect).toBe(true);
  });

  it('marks answer wrong when spelling does not match even if meaning is spoken', () => {
    const onlyMeaning = evaluateSpokenRevisionAnswer('eager to know', SAMPLE_WORD);
    expect(onlyMeaning.spellingMatched).toBe(false);
    expect(onlyMeaning.isCorrect).toBe(false);
  });
});
