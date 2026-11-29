import type { OperationType, StandardNumber } from '../../shared/contracts';

export interface DistractorContext {
  correctAnswer: number | string;
  standard: StandardNumber;
  operation?: OperationType;
  operands?: number[];
  allowNegative?: boolean;
  isDecimal?: boolean;
  decimalPlaces?: number;
  customCandidates?: (number | string)[];
}

export interface GeneratedOptions {
  options: (number | string)[];
  correctIndex: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Smart Distractor Engine (Teacher-Designed Wrong Options)
 * Generates 3 plausible mistakes students actually make:
 * 1. Off-by-one / Carry error: answer +/- 1, answer +/- 10
 * 2. Operation confusion: e.g. 6 * 4 = 24 -> 6 + 4 = 10
 * 3. Sign flip (Std 6-10): -5 -> +5
 */
export function generateSmartOptions(ctx: DistractorContext): GeneratedOptions {
  const {
    correctAnswer,
    standard,
    operation,
    operands = [],
    allowNegative = standard >= 6,
    isDecimal = false,
    decimalPlaces = 1,
    customCandidates = [],
  } = ctx;

  // Handle string answers (e.g. fractions "3/4", trig values "√3/2", quadratic roots "2, 3")
  if (typeof correctAnswer === 'string') {
    const pool = Array.from(
      new Set(
        customCandidates
          .map((c) => String(c))
          .filter((c) => c !== correctAnswer)
      )
    );
    const chosen = pool.slice(0, 3);
    const fallbacks = ['0', '1', '2', '-1', '1/2', '3/2'];
    for (const fb of fallbacks) {
      if (chosen.length >= 3) break;
      if (fb !== correctAnswer && !chosen.includes(fb)) {
        chosen.push(fb);
      }
    }
    const options = shuffle([correctAnswer, ...chosen.slice(0, 3)]);
    return {
      options,
      correctIndex: options.indexOf(correctAnswer),
    };
  }

  const ans = correctAnswer;
  const candidates: number[] = [];

  const pushCandidate = (val: number) => {
    const rounded = isDecimal ? Number(val.toFixed(decimalPlaces)) : Math.round(val);
    if (rounded === ans) return;
    if (!allowNegative && rounded < 0) return;
    if (!candidates.includes(rounded)) {
      candidates.push(rounded);
    }
  };

  // 1. Custom pedagogical candidates first (e.g., formula mistakes, operation confusion)
  for (const c of customCandidates) {
    if (typeof c === 'number' && Number.isFinite(c)) {
      pushCandidate(c);
    }
  }

  // 2. Sign flip (Std 6-10)
  if (standard >= 6 && ans !== 0) {
    pushCandidate(-ans);
  }

  // 3. Operation confusion when 2 operands are provided
  if (operands.length >= 2) {
    const [a, b] = operands;
    if (operation === 'MUL') {
      pushCandidate(a + b);
      pushCandidate(Math.abs(a - b));
    } else if (operation === 'ADD') {
      pushCandidate(Math.abs(a - b));
      if (a <= 12 && b <= 12) pushCandidate(a * b);
    } else if (operation === 'SUB') {
      pushCandidate(a + b);
    } else if (operation === 'DIV' && b !== 0) {
      pushCandidate(a - b);
      pushCandidate(a + b);
    }
  }

  // 4. Off-by-one / Carry errors
  if (isDecimal) {
    const step = Number((1 / Math.pow(10, decimalPlaces)).toFixed(decimalPlaces));
    pushCandidate(ans + step);
    pushCandidate(ans - step);
    pushCandidate(ans + 1);
    pushCandidate(ans - 1);
    pushCandidate(ans + 10 * step);
  } else {
    const offsets = [1, -1, 10, -10, 2, -2, 100, -100];
    for (const off of offsets) {
      if (Math.abs(off) >= 100 && Math.abs(ans) < 50) continue;
      pushCandidate(ans + off);
    }
  }

  // Ensure at least 3 distractors
  let delta = 1;
  while (candidates.length < 3) {
    pushCandidate(ans + delta);
    if (candidates.length < 3) pushCandidate(ans - delta);
    delta++;
  }

  const selected = candidates.slice(0, 3);
  const options = shuffle([ans, ...selected]);
  return {
    options,
    correctIndex: options.indexOf(ans),
  };
}
