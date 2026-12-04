import type { VocabularyWordPayload } from '../../shared/contracts';
import type { LearnedVocabEntry } from '../db/database';

export interface RevisionRecapBuckets {
  todayWords: VocabularyWordPayload[];
  yesterdayWords: VocabularyWordPayload[];
  allLearnedWords: VocabularyWordPayload[];
}

export interface RevisionCheckResult {
  isCorrect: boolean;
  spellingMatched: boolean;
  meaningMatched: boolean;
  feedback: string;
}

const LETTER_WORD_MAP: Record<string, string> = {
  a: 'a',
  ay: 'a',
  eh: 'a',
  b: 'b',
  be: 'b',
  bee: 'b',
  c: 'c',
  see: 'c',
  sea: 'c',
  d: 'd',
  dee: 'd',
  e: 'e',
  ee: 'e',
  f: 'f',
  ef: 'f',
  g: 'g',
  gee: 'g',
  ji: 'g',
  h: 'h',
  aitch: 'h',
  i: 'i',
  eye: 'i',
  j: 'j',
  jay: 'j',
  k: 'k',
  kay: 'k',
  l: 'l',
  el: 'l',
  m: 'm',
  em: 'm',
  n: 'n',
  en: 'n',
  o: 'o',
  oh: 'o',
  p: 'p',
  pee: 'p',
  pea: 'p',
  q: 'q',
  cue: 'q',
  queue: 'q',
  r: 'r',
  are: 'r',
  s: 's',
  es: 's',
  t: 't',
  tee: 't',
  tea: 't',
  u: 'u',
  you: 'u',
  v: 'v',
  vee: 'v',
  w: 'w',
  doubleu: 'w',
  x: 'x',
  ex: 'x',
  y: 'y',
  why: 'y',
  z: 'z',
  zee: 'z',
  zed: 'z',
};

const MEANING_STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'or',
  'and',
  'is',
  'are',
  'be',
  'meaning',
  'means',
  'spelling',
  'word',
  'है',
  'का',
  'की',
  'के',
  'करना',
  'होना',
  'वाला',
]);

export function getRecapWordsByMode(
  entries: LearnedVocabEntry[],
  allWords: VocabularyWordPayload[],
  todayKey: string,
  yesterdayKey: string
): RevisionRecapBuckets {
  const wordBySlug = new Map<string, VocabularyWordPayload>();
  for (const w of allWords) {
    wordBySlug.set(w.slug, w);
  }

  const todayWords: VocabularyWordPayload[] = [];
  const yesterdayWords: VocabularyWordPayload[] = [];
  const allLearnedWords: VocabularyWordPayload[] = [];

  for (const entry of entries) {
    const wordObj = wordBySlug.get(entry.word_slug);
    if (!wordObj) continue;
    allLearnedWords.push(wordObj);
    if (entry.learned_date === todayKey) {
      todayWords.push(wordObj);
    } else if (entry.learned_date === yesterdayKey) {
      yesterdayWords.push(wordObj);
    }
  }

  return { todayWords, yesterdayWords, allLearnedWords };
}

function normalizeSpelledLetters(spoken: string): string {
  const tokens = spoken
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let mappedLetters = '';
  for (const tok of tokens) {
    if (tok.length === 1) {
      mappedLetters += tok;
    } else if (LETTER_WORD_MAP[tok]) {
      mappedLetters += LETTER_WORD_MAP[tok];
    }
  }
  return mappedLetters;
}

export function evaluateSpokenRevisionAnswer(
  spokenInput: string,
  target: VocabularyWordPayload
): RevisionCheckResult {
  const rawLower = spokenInput.trim().toLowerCase();
  if (!rawLower) {
    return {
      isCorrect: false,
      spellingMatched: false,
      meaningMatched: false,
      feedback: 'No answer heard. Say or enter both spelling and meaning.',
    };
  }

  const targetWordLower = target.word.toLowerCase().replace(/[^a-z]/g, '');
  const asciiCollapsed = rawLower.replace(/[^a-z]/g, '');
  const spelledFromLetters = normalizeSpelledLetters(rawLower);

  const spellingMatched =
    targetWordLower.length > 0 &&
    (asciiCollapsed.includes(targetWordLower) ||
      spelledFromLetters.includes(targetWordLower));

  // Extract meaning tokens from hindiMeaning (may contain Devanagari and English glosses)
  const cleanedMeaning = target.hindiMeaning
    .toLowerCase()
    .replace(/[()[\]{},.;:/\\|!?'"-]/g, ' ');
  const meaningTokens = cleanedMeaning
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !MEANING_STOP_WORDS.has(t) && t !== targetWordLower);

  // Also allow matching individual meaning keywords outside the word itself
  const meaningMatched =
    meaningTokens.length === 0
      ? rawLower.length > targetWordLower.length
      : meaningTokens.some((token) => rawLower.includes(token));

  const isCorrect = spellingMatched && meaningMatched;
  let feedback = '';
  if (isCorrect) {
    feedback = 'Awesome! Spelling and meaning both matched.';
  } else if (spellingMatched && !meaningMatched) {
    feedback = 'Spelling matched, but the meaning was missing or did not match.';
  } else if (!spellingMatched && meaningMatched) {
    feedback = 'Meaning matched, but the spelling was incorrect or incomplete.';
  } else {
    feedback = 'Neither spelling nor meaning matched.';
  }

  return {
    isCorrect,
    spellingMatched,
    meaningMatched,
    feedback,
  };
}
