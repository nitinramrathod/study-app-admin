import type {
  LocalizedText,
  MathGameType,
  MathLevelConfigPayload,
  MathQuestion,
} from './contracts';
import {
  DEFAULT_MATH_LEVEL_CONFIGS,
  resolveMathLevelConfig,
} from './mathLevelPresets';

function randInt(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let dynamicCounter = 0;
function nextQuestionId(): string {
  dynamicCounter += 1;
  return `lvl_q_${Date.now()}_${dynamicCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

function roundTo(val: number, decimals: number): number {
  if (decimals <= 0) return Math.round(val);
  return Number(val.toFixed(decimals));
}

function digitBounds(digits: number): [number, number] {
  const safeDigits = Math.max(1, Math.min(5, Math.round(digits || 1)));
  if (safeDigits === 1) return [1, 9];
  const min = Math.pow(10, safeDigits - 1);
  const max = Math.pow(10, safeDigits) - 1;
  return [min, max];
}

function resolveBounds(
  digits: number,
  customMin?: number,
  customMax?: number
): [number, number] {
  const [dMin, dMax] = digitBounds(digits);
  const min = typeof customMin === 'number' && Number.isFinite(customMin) ? customMin : dMin;
  const max = typeof customMax === 'number' && Number.isFinite(customMax) ? customMax : dMax;
  return [Math.min(min, max), Math.max(min, max)];
}

/** Smoothly narrows the [min, max] range within a multi-level band as level rises. */
function scaleWithinBand(
  min: number,
  max: number,
  config: MathLevelConfigPayload,
  level: number
): [number, number] {
  const span = Math.max(1, config.endLevel - config.startLevel + 1);
  if (span <= 2 || max - min <= 6) return [min, max];
  const progress = Math.max(0, Math.min(1, (level - config.startLevel) / Math.max(1, span - 1)));
  const rangeSpan = max - min;
  const subHi = Math.round(min + rangeSpan * (0.45 + 0.55 * progress));
  const subLo = Math.round(min + rangeSpan * Math.max(0, progress - 0.55) * 0.45);
  return [Math.max(min, Math.min(subLo, max - 2)), Math.min(max, Math.max(subHi, min + 2))];
}

function formatNumber(n: number, decimals: number): string {
  if (decimals <= 0 || Number.isInteger(n)) return String(Math.round(n));
  return Number(n.toFixed(decimals)).toString();
}

function buildDecimalOperand(
  digits: number,
  customMin: number | undefined,
  customMax: number | undefined,
  decimalPlaces: 0 | 1 | 2,
  config: MathLevelConfigPayload,
  level: number
): number {
  const [rawMin, rawMax] = resolveBounds(digits, customMin, customMax);
  const [lo, hi] = scaleWithinBand(rawMin, rawMax, config, level);
  const intPart = randInt(lo, hi);
  if (decimalPlaces <= 0) return intPart;
  const scale = Math.pow(10, decimalPlaces);
  const fracPart = randInt(1, scale - 1);
  return roundTo(intPart + fracPart / scale, decimalPlaces);
}

function hasDecimalBorrow(a: number, b: number, dp: number): boolean {
  const scale = Math.pow(10, dp);
  return hasIntegerBorrow(Math.round(a * scale), Math.round(b * scale));
}

function hasIntegerBorrow(a: number, b: number): boolean {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y > 0) {
    if (x % 10 < y % 10) return true;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

function hasIntegerCarry(a: number, b: number): boolean {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (x > 0 || y > 0) {
    if ((x % 10) + (y % 10) >= 10) return true;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return false;
}

function makeNonBorrowIntPair(minA: number, maxA: number, minB: number, maxB: number): [number, number] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const a = randInt(Math.max(2, minA), maxA);
    const aDigits = String(a).split('').map(Number);
    const bDigits: number[] = [];
    for (let i = 0; i < aDigits.length; i++) {
      bDigits.push(randInt(0, aDigits[i]));
    }
    const b = Math.max(minB, Math.min(maxB, Number(bDigits.join(''))));
    if (a > b && b >= minB && !hasIntegerBorrow(a, b)) {
      return [a, b];
    }
  }
  const a = randInt(Math.max(2, minA), maxA);
  const b = randInt(1, Math.max(1, a - 1));
  return [a, b];
}

function makeNonCarryIntPair(minA: number, maxA: number, minB: number, maxB: number): [number, number] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const a = randInt(minA, maxA);
    const b = randInt(minB, maxB);
    if (!hasIntegerCarry(a, b)) return [a, b];
  }
  return [randInt(1, 4), randInt(1, 4)];
}

interface RawGeneratedQuestion {
  prompt: LocalizedText;
  expression: string;
  correctAnswer: number;
  explanation: LocalizedText;
  decimalPlaces: number;
  allowNegative: boolean;
  operands?: number[];
  customDistractors?: number[];
}

function generateAddRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;

  if (dp > 0) {
    const a = buildDecimalOperand(
      config.operand1Digits,
      config.operand1Min,
      config.operand1Max,
      dp,
      config,
      level
    );
    const b = buildDecimalOperand(
      config.operand2Digits,
      config.operand2Min,
      config.operand2Max,
      dp,
      config,
      level
    );
    const ans = roundTo(a + b, dp);
    return {
      prompt: { en: 'Add the decimals:', hi: 'दशमलव जोड़ें:' },
      expression: `${formatNumber(a, dp)} + ${formatNumber(b, dp)}`,
      correctAnswer: ans,
      explanation: {
        en: `Align decimal places: ${formatNumber(a, dp)} + ${formatNumber(b, dp)} = ${formatNumber(ans, dp)}`,
        hi: `दशमलव मिलाकर जोड़ें: ${formatNumber(a, dp)} + ${formatNumber(b, dp)} = ${formatNumber(ans, dp)}`,
      },
      decimalPlaces: dp,
      allowNegative: Boolean(config.allowNegative),
      operands: [a, b],
    };
  }

  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [rawMin2, rawMax2] = resolveBounds(config.operand2Digits, config.operand2Min, config.operand2Max);
  const [lo1, hi1] = scaleWithinBand(rawMin1, rawMax1, config, level);
  const [lo2, hi2] = scaleWithinBand(rawMin2, rawMax2, config, level);

  let a = randInt(lo1, hi1);
  let b = randInt(lo2, hi2);

  if (config.pattern === 'NO_CARRY' || config.allowCarry === false) {
    [a, b] = makeNonCarryIntPair(lo1, hi1, lo2, hi2);
  } else if (config.requireCarry) {
    for (let i = 0; i < 20 && !hasIntegerCarry(a, b); i++) {
      a = randInt(lo1, hi1);
      b = randInt(lo2, hi2);
    }
  }

  // Randomly swap order on single + two-digit levels so children practice both ways
  if (config.operand1Digits !== config.operand2Digits && Math.random() < 0.5) {
    [a, b] = [b, a];
  }

  const ans = a + b;
  return {
    prompt: { en: 'Add the numbers:', hi: 'संख्याओं को जोड़ें:' },
    expression: `${a} + ${b}`,
    correctAnswer: ans,
    explanation: {
      en: `${a} + ${b} = ${ans}`,
      hi: `${a} + ${b} = ${ans}`,
    },
    decimalPlaces: 0,
    allowNegative: Boolean(config.allowNegative),
    operands: [a, b],
  };
}

function generateSubRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;

  if (dp > 0) {
    let a = buildDecimalOperand(
      config.operand1Digits,
      config.operand1Min,
      config.operand1Max,
      dp,
      config,
      level
    );
    let b = buildDecimalOperand(
      config.operand2Digits,
      config.operand2Min,
      config.operand2Max,
      dp,
      config,
      level
    );
    if (!config.allowNegative && b >= a) {
      if (a > b) {
        // ok
      } else {
        const swap = a;
        a = Math.max(b, swap);
        b = Math.min(b, swap);
        if (a === b) {
          const step = 1 / Math.pow(10, dp);
          a = roundTo(a + step * randInt(2, 15), dp);
        }
      }
    }
    if (config.requireBorrow && !hasDecimalBorrow(a, b, dp)) {
      const step = 1 / Math.pow(10, dp);
      b = roundTo(Math.max(step, a - step * randInt(2, 9)), dp);
    }
    const ans = roundTo(a - b, dp);
    return {
      prompt: { en: 'Subtract the decimals:', hi: 'दशमलव घटाएँ:' },
      expression: `${formatNumber(a, dp)} − ${formatNumber(b, dp)}`,
      correctAnswer: ans,
      explanation: {
        en: `${formatNumber(a, dp)} − ${formatNumber(b, dp)} = ${formatNumber(ans, dp)}`,
        hi: `${formatNumber(a, dp)} − ${formatNumber(b, dp)} = ${formatNumber(ans, dp)}`,
      },
      decimalPlaces: dp,
      allowNegative: Boolean(config.allowNegative),
      operands: [a, b],
    };
  }

  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [rawMin2, rawMax2] = resolveBounds(config.operand2Digits, config.operand2Min, config.operand2Max);
  const [lo1, hi1] = scaleWithinBand(rawMin1, rawMax1, config, level);
  const [lo2, hi2] = scaleWithinBand(rawMin2, rawMax2, config, level);

  let a = randInt(lo1, hi1);
  let b = randInt(lo2, Math.min(hi2, a - 1));

  if (config.pattern === 'NO_BORROW' || config.allowBorrow === false) {
    [a, b] = makeNonBorrowIntPair(lo1, hi1, lo2, hi2);
  } else {
    if (!config.allowNegative && a <= b) {
      a = randInt(Math.max(lo1, lo2 + 2), hi1);
      b = randInt(lo2, Math.min(hi2, a - 1));
    }
    if (config.requireBorrow) {
      for (let attempt = 0; attempt < 30; attempt++) {
        const tryA = randInt(Math.max(lo1, lo2 + 2), hi1);
        const tryB = randInt(lo2, Math.min(hi2, tryA - 1));
        if (hasIntegerBorrow(tryA, tryB)) {
          a = tryA;
          b = tryB;
          break;
        }
      }
    }
  }

  const ans = a - b;
  return {
    prompt: { en: 'Subtract the numbers:', hi: 'संख्याएँ घटाएँ:' },
    expression: `${a} − ${b}`,
    correctAnswer: ans,
    explanation: {
      en: `${a} − ${b} = ${ans}`,
      hi: `${a} − ${b} = ${ans}`,
    },
    decimalPlaces: 0,
    allowNegative: Boolean(config.allowNegative),
    operands: [a, b],
  };
}

function generateMulRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;
  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [rawMin2, rawMax2] = resolveBounds(config.operand2Digits, config.operand2Min, config.operand2Max);
  const [lo1, hi1] = scaleWithinBand(rawMin1, rawMax1, config, level);
  const [lo2, hi2] = scaleWithinBand(rawMin2, rawMax2, config, level);

  if (dp > 0) {
    const a = buildDecimalOperand(
      config.operand1Digits,
      config.operand1Min,
      config.operand1Max,
      1,
      config,
      level
    );
    const decimalSecond = config.startLevel >= 95;
    const b = decimalSecond
      ? roundTo(randInt(lo2, hi2) + randInt(1, 9) / 10, 1)
      : randInt(lo2, hi2);
    const outDp = decimalSecond ? 2 : 1;
    const ans = roundTo(a * b, outDp);
    return {
      prompt: { en: 'Multiply the decimals:', hi: 'दशमलव गुणा करें:' },
      expression: `${formatNumber(a, 1)} × ${formatNumber(b, decimalSecond ? 1 : 0)}`,
      correctAnswer: ans,
      explanation: {
        en: `${formatNumber(a, 1)} × ${formatNumber(b, decimalSecond ? 1 : 0)} = ${formatNumber(ans, outDp)}`,
        hi: `${formatNumber(a, 1)} × ${formatNumber(b, decimalSecond ? 1 : 0)} = ${formatNumber(ans, outDp)}`,
      },
      decimalPlaces: outDp,
      allowNegative: Boolean(config.allowNegative),
      operands: [a, b],
    };
  }

  const a = randInt(lo1, hi1);
  const b = randInt(lo2, hi2);
  const ans = a * b;
  return {
    prompt: { en: 'Find the product:', hi: 'गुणनफल ज्ञात करें:' },
    expression: `${a} × ${b}`,
    correctAnswer: ans,
    explanation: {
      en: `${a} × ${b} = ${ans}`,
      hi: `${a} × ${b} = ${ans}`,
    },
    decimalPlaces: 0,
    allowNegative: Boolean(config.allowNegative),
    operands: [a, b],
  };
}

function generateDivRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;
  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [rawMin2, rawMax2] = resolveBounds(config.operand2Digits, config.operand2Min, config.operand2Max);
  const [lo1, hi1] = scaleWithinBand(rawMin1, rawMax1, config, level);
  const [lo2, hi2] = scaleWithinBand(rawMin2, rawMax2, config, level);

  if (dp > 0) {
    // Pick clean terminating divisors (2, 4, 5, 8, 10, 20, 25) so division never repeats infinitely
    const cleanDivisors =
      dp === 1
        ? [2, 4, 5, 10].filter((d) => d >= Math.max(2, rawMin2) && d <= Math.max(10, rawMax2))
        : [4, 5, 8, 20, 25].filter((d) => d >= Math.max(2, rawMin2) && d <= Math.max(25, rawMax2));
    const divisor = cleanDivisors.length > 0 ? pick(cleanDivisors) : pick([2, 4, 5]);
    const scale = Math.pow(10, dp);
    const minQInt = Math.max(11, Math.floor((lo1 * scale) / Math.max(1, divisor * scale)));
    const maxQInt = Math.max(minQInt + 5, Math.min(999, Math.floor((hi1 * scale) / Math.max(1, divisor))));
    let qScaled = randInt(minQInt, Math.max(minQInt + 5, Math.min(maxQInt, 250)));
    if (qScaled % scale === 0) qScaled += 5; // ensure quotient genuinely has a decimal
    const quotient = roundTo(qScaled / scale, dp);
    const dividend = roundTo(quotient * divisor, dp);
    const outDp = dp;
    return {
      prompt: { en: 'Divide (decimal answer):', hi: 'भाग दें (दशमलव उत्तर):' },
      expression: `${formatNumber(dividend, dp)} ÷ ${divisor}`,
      correctAnswer: quotient,
      explanation: {
        en: `${formatNumber(dividend, dp)} ÷ ${divisor} = ${formatNumber(quotient, outDp)}`,
        hi: `${formatNumber(dividend, dp)} ÷ ${divisor} = ${formatNumber(quotient, outDp)}`,
      },
      decimalPlaces: outDp,
      allowNegative: false,
      operands: [dividend, divisor],
    };
  }

  let divisor = randInt(Math.max(2, lo2), Math.max(2, hi2));
  let minQ = Math.max(2, Math.ceil(lo1 / divisor));
  let maxQ = Math.max(minQ, Math.floor(hi1 / divisor));
  if (minQ > maxQ || maxQ < 2) {
    divisor = randInt(2, 9);
    minQ = 2;
    maxQ = 12;
  }
  const quotient = randInt(minQ, Math.min(maxQ, 250));
  const dividend = divisor * quotient;

  return {
    prompt: { en: 'Find the quotient:', hi: 'भागफल ज्ञात करें:' },
    expression: `${dividend} ÷ ${divisor}`,
    correctAnswer: quotient,
    explanation: {
      en: `${dividend} ÷ ${divisor} = ${quotient} (because ${divisor} × ${quotient} = ${dividend})`,
      hi: `${dividend} ÷ ${divisor} = ${quotient} (क्योंकि ${divisor} × ${quotient} = ${dividend})`,
    },
    decimalPlaces: 0,
    allowNegative: Boolean(config.allowNegative),
    operands: [dividend, divisor],
  };
}

function generateSquareRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;
  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [lo, hi] = scaleWithinBand(rawMin1, rawMax1, config, level);

  if (dp > 0) {
    const intPart = randInt(Math.max(1, lo), Math.max(2, hi));
    const frac = pick([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const base = roundTo(intPart + frac / 10, 1);
    const outDp = 2;
    const ans = roundTo(base * base, outDp);
    return {
      prompt: { en: 'Find the decimal square:', hi: 'दशमलव संख्या का वर्ग निकालें:' },
      expression: `(${formatNumber(base, 1)})²`,
      correctAnswer: ans,
      explanation: {
        en: `${formatNumber(base, 1)} × ${formatNumber(base, 1)} = ${formatNumber(ans, outDp)}`,
        hi: `${formatNumber(base, 1)} × ${formatNumber(base, 1)} = ${formatNumber(ans, outDp)}`,
      },
      decimalPlaces: outDp,
      allowNegative: false,
      customDistractors: [roundTo(base * 2, outDp), roundTo(ans + 1, outDp), roundTo(ans - 0.5, outDp)],
    };
  }

  const base = randInt(Math.max(1, lo), Math.max(2, hi));
  const ans = base * base;
  return {
    prompt: { en: 'Calculate the square:', hi: 'वर्ग ज्ञात करें:' },
    expression: `${base}²`,
    correctAnswer: ans,
    explanation: {
      en: `${base} × ${base} = ${ans}`,
      hi: `${base} × ${base} = ${ans}`,
    },
    decimalPlaces: 0,
    allowNegative: false,
    customDistractors: [base * 2, ans + base, Math.max(1, ans - base)],
  };
}

function generateSqrtRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const dp = config.allowDecimals ? config.decimalPlaces || 1 : 0;
  const [rawMin, rawMax] = resolveBounds(
    config.operand2Digits,
    config.operand1Min,
    config.operand1Max
  );
  const [lo, hi] = scaleWithinBand(rawMin, rawMax, config, level);

  if (dp > 0) {
    const rootTenths = randInt(Math.max(11, lo * 10), Math.min(199, hi * 10));
    const safeTenths = rootTenths % 10 === 0 ? rootTenths + 5 : rootTenths;
    const root = roundTo(safeTenths / 10, 1);
    const sq = roundTo(root * root, 2);
    return {
      prompt: { en: 'Find the decimal square root:', hi: 'दशमलव वर्गमूल ज्ञात करें:' },
      expression: `√${formatNumber(sq, 2)}`,
      correctAnswer: root,
      explanation: {
        en: `Since ${formatNumber(root, 1)}² = ${formatNumber(sq, 2)}, √${formatNumber(sq, 2)} = ${formatNumber(root, 1)}`,
        hi: `चूँकि ${formatNumber(root, 1)}² = ${formatNumber(sq, 2)}, इसलिए √${formatNumber(sq, 2)} = ${formatNumber(root, 1)}`,
      },
      decimalPlaces: 1,
      allowNegative: false,
      customDistractors: [roundTo(root + 0.1, 1), roundTo(Math.max(0.2, root - 0.1), 1), roundTo(root + 1, 1)],
    };
  }

  if (config.pattern === 'COMPOUND_ROOT' || (config.termCount ?? 1) >= 2) {
    const r1 = randInt(Math.max(2, lo), Math.max(3, hi));
    const r2 = randInt(Math.max(2, lo), Math.max(3, hi));
    const ans = r1 + r2;
    return {
      prompt: { en: 'Add the square roots:', hi: 'वर्गमूल जोड़ें:' },
      expression: `√${r1 * r1} + √${r2 * r2}`,
      correctAnswer: ans,
      explanation: {
        en: `√${r1 * r1} = ${r1} and √${r2 * r2} = ${r2}, so ${r1} + ${r2} = ${ans}`,
        hi: `√${r1 * r1} = ${r1} और √${r2 * r2} = ${r2}, इसलिए ${r1} + ${r2} = ${ans}`,
      },
      decimalPlaces: 0,
      allowNegative: false,
      customDistractors: [r1 * r2, ans + 1, Math.max(2, ans - 1)],
    };
  }

  const root = randInt(Math.max(2, lo), Math.max(3, hi));
  const sq = root * root;
  return {
    prompt: { en: 'Find the square root:', hi: 'वर्गमूल ज्ञात करें:' },
    expression: `√${sq}`,
    correctAnswer: root,
    explanation: {
      en: `Since ${root} × ${root} = ${sq}, √${sq} = ${root}`,
      hi: `चूँकि ${root} × ${root} = ${sq}, इसलिए √${sq} = ${root}`,
    },
    decimalPlaces: 0,
    allowNegative: false,
    customDistractors: [root + 1, Math.max(1, root - 1), root + 2],
  };
}

function generateBodmasRaw(config: MathLevelConfigPayload, level: number): RawGeneratedQuestion {
  const [rawMin1, rawMax1] = resolveBounds(config.operand1Digits, config.operand1Min, config.operand1Max);
  const [rawMin2, rawMax2] = resolveBounds(config.operand2Digits, config.operand2Min, config.operand2Max);
  const [lo1, hi1] = scaleWithinBand(rawMin1, rawMax1, config, level);
  const [lo2, hi2] = scaleWithinBand(rawMin2, rawMax2, config, level);

  if (!config.includeBrackets) {
    const a = randInt(Math.max(2, lo1), Math.max(5, hi1));
    const b = randInt(Math.max(2, lo2), Math.max(4, hi2));
    const c = randInt(2, Math.max(4, hi2));
    const ans = a + b * c;
    return {
      prompt: { en: 'Solve using BODMAS:', hi: 'BODMAS नियम से हल करें:' },
      expression: `${a} + ${b} × ${c}`,
      correctAnswer: ans,
      explanation: {
        en: `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}`,
        hi: `पहले गुणा: ${b} × ${c} = ${b * c}, फिर ${a} + ${b * c} = ${ans}`,
      },
      decimalPlaces: 0,
      allowNegative: false,
      customDistractors: [(a + b) * c, ans + 1, Math.max(1, ans - 1)],
    };
  }

  if (level >= 66 || (config.termCount ?? 3) >= 4) {
    const divB = randInt(2, Math.min(12, Math.max(3, hi2)));
    const quot = randInt(2, Math.min(14, Math.max(4, hi2)));
    const divA = divB * quot;
    const mulX = randInt(2, 9);
    const addK = randInt(Math.max(2, lo1), Math.max(10, hi1));
    const ans = addK + quot * mulX;
    return {
      prompt: { en: 'Evaluate with BODMAS:', hi: 'BODMAS से मान निकालें:' },
      expression: `${addK} + (${divA} ÷ ${divB}) × ${mulX}`,
      correctAnswer: ans,
      explanation: {
        en: `Bracket: ${divA} ÷ ${divB} = ${quot}; Multiply: ${quot} × ${mulX} = ${quot * mulX}; Add ${addK} = ${ans}`,
        hi: `कोष्ठक: ${divA} ÷ ${divB} = ${quot}; गुणा: ${quot} × ${mulX} = ${quot * mulX}; जोड़ ${addK} = ${ans}`,
      },
      decimalPlaces: 0,
      allowNegative: false,
      customDistractors: [(addK + quot) * mulX, ans + 2, Math.max(1, ans - 2)],
    };
  }

  const a = randInt(2, Math.max(5, hi1));
  const b = randInt(2, Math.max(4, hi2));
  const c = randInt(2, Math.max(4, hi2));
  const d = randInt(1, Math.max(2, Math.min(10, (a + b) * c - 1)));
  const ans = (a + b) * c - d;
  return {
    prompt: { en: 'Solve brackets first (BODMAS):', hi: 'पहले कोष्ठक हल करें (BODMAS):' },
    expression: `(${a} + ${b}) × ${c} − ${d}`,
    correctAnswer: ans,
    explanation: {
      en: `(${a + b}) × ${c} − ${d} = ${(a + b) * c} − ${d} = ${ans}`,
      hi: `(${a + b}) × ${c} − ${d} = ${(a + b) * c} − ${d} = ${ans}`,
    },
    decimalPlaces: 0,
    allowNegative: false,
    customDistractors: [a + b * c - d, (a + b) * (c - d), ans + 2],
  };
}

function generateMixedRaw(
  configs: MathLevelConfigPayload[],
  level: number
): { op: MathGameType; raw: RawGeneratedQuestion } {
  const opsPool: MathGameType[] =
    level <= 30
      ? ['ADD', 'SUB', 'MUL', 'DIV']
      : level <= 70
      ? ['ADD', 'SUB', 'MUL', 'DIV', 'SQUARE', 'SQRT']
      : ['ADD', 'SUB', 'MUL', 'DIV', 'SQUARE', 'SQRT', 'BODMAS'];
  const chosenOp = pick(opsPool);
  const subCfg = resolveMathLevelConfig(configs, chosenOp, level);
  return {
    op: chosenOp,
    raw: generateRawForConfig(configs, chosenOp, subCfg, level),
  };
}

function generateRawForConfig(
  configs: MathLevelConfigPayload[],
  op: MathGameType,
  config: MathLevelConfigPayload,
  level: number
): RawGeneratedQuestion {
  switch (op) {
    case 'ADD':
      return generateAddRaw(config, level);
    case 'SUB':
      return generateSubRaw(config, level);
    case 'MUL':
      return generateMulRaw(config, level);
    case 'DIV':
      return generateDivRaw(config, level);
    case 'SQUARE':
      return generateSquareRaw(config, level);
    case 'SQRT':
      return generateSqrtRaw(config, level);
    case 'BODMAS':
      return generateBodmasRaw(config, level);
    case 'MIXED':
      return generateMixedRaw(configs, level).raw;
  }
}

function buildOptionsForRaw(raw: RawGeneratedQuestion): {
  options: number[];
  correctIndex: number;
} {
  const ans = roundTo(raw.correctAnswer, raw.decimalPlaces);
  const dp = raw.decimalPlaces;
  const candidates: number[] = [];

  const push = (val: number) => {
    if (!Number.isFinite(val)) return;
    const rounded = roundTo(val, dp);
    if (rounded === ans) return;
    if (!raw.allowNegative && rounded < 0) return;
    if (!candidates.includes(rounded)) {
      candidates.push(rounded);
    }
  };

  for (const c of raw.customDistractors ?? []) {
    push(c);
  }

  if (raw.allowNegative && ans !== 0) {
    push(-ans);
  }

  if (dp > 0) {
    const step = roundTo(1 / Math.pow(10, dp), dp);
    push(ans + step);
    push(ans - step);
    push(ans + step * 2);
    push(ans - step * 2);
    push(ans + 1);
    push(ans - 1);
    push(ans + 10);
    push(ans - 10);
  } else {
    const magnitude = Math.abs(ans);
    const smallOffsets = [1, -1, 2, -2, 10, -10];
    for (const d of smallOffsets) {
      push(ans + d);
    }
    if (magnitude >= 100) {
      push(ans + 100);
      push(ans - 100);
      push(ans + 20);
      push(ans - 20);
    }
    if (magnitude >= 1000) {
      push(ans + 1000);
      push(ans - 1000);
    }
  }

  let pad = 1;
  while (candidates.length < 3 && pad < 100) {
    const step = dp > 0 ? pad / Math.pow(10, dp) : pad;
    push(ans + step);
    if (raw.allowNegative || ans - step >= 0) {
      push(ans - step);
    }
    pad += 1;
  }

  const chosen = candidates.slice(0, 3);
  const options = shuffle([ans, ...chosen]);
  return {
    options,
    correctIndex: options.indexOf(ans),
  };
}

export function generateDynamicLevelQuestion(
  gameType: MathGameType,
  level: number,
  configs: MathLevelConfigPayload[] = DEFAULT_MATH_LEVEL_CONFIGS
): MathQuestion {
  const safeLevel = Math.max(1, Math.min(100, Math.round(level)));
  const activeConfigs = configs.length > 0 ? configs : DEFAULT_MATH_LEVEL_CONFIGS;
  const config = resolveMathLevelConfig(activeConfigs, gameType, safeLevel);

  for (let attempt = 0; attempt < 20; attempt++) {
    const raw = generateRawForConfig(activeConfigs, gameType, config, safeLevel);
    const { options, correctIndex } = buildOptionsForRaw(raw);
    if (
      raw.expression &&
      Number.isFinite(raw.correctAnswer) &&
      options.length === 4 &&
      new Set(options).size === 4 &&
      correctIndex >= 0
    ) {
      return {
        id: nextQuestionId(),
        level: safeLevel,
        operation: gameType,
        configId: config.id,
        configLabel: config.label,
        prompt: raw.prompt,
        expression: raw.expression,
        correctAnswer: roundTo(raw.correctAnswer, raw.decimalPlaces),
        options,
        correctIndex,
        explanation: raw.explanation,
        timeLimitSeconds: config.timeLimitSeconds || 20,
      };
    }
  }

  // Deterministic safe fallback
  const fallback = generateAddRaw(
    resolveMathLevelConfig(DEFAULT_MATH_LEVEL_CONFIGS, 'ADD', 1),
    1
  );
  const { options, correctIndex } = buildOptionsForRaw(fallback);
  return {
    id: nextQuestionId(),
    level: safeLevel,
    operation: gameType,
    configId: config.id,
    configLabel: config.label,
    prompt: fallback.prompt,
    expression: fallback.expression,
    correctAnswer: fallback.correctAnswer,
    options,
    correctIndex,
    explanation: fallback.explanation,
    timeLimitSeconds: config.timeLimitSeconds || 20,
  };
}

export function generateDynamicLevelQuestionBatch(
  gameType: MathGameType,
  level: number,
  configs: MathLevelConfigPayload[] = DEFAULT_MATH_LEVEL_CONFIGS,
  countOverride?: number
): MathQuestion[] {
  const safeLevel = Math.max(1, Math.min(100, Math.round(level)));
  const activeConfigs = configs.length > 0 ? configs : DEFAULT_MATH_LEVEL_CONFIGS;
  const config = resolveMathLevelConfig(activeConfigs, gameType, safeLevel);
  const targetCount = Math.max(1, countOverride ?? config.questionsPerLevel ?? 10);

  const questions: MathQuestion[] = [];
  const seen = new Set<string>();
  const maxAttempts = targetCount * 25;
  let attempts = 0;

  while (questions.length < targetCount && attempts < maxAttempts) {
    attempts += 1;
    const q = generateDynamicLevelQuestion(gameType, safeLevel, activeConfigs);
    const sig = `${q.expression}::${q.correctAnswer}`;
    if (!seen.has(sig)) {
      seen.add(sig);
      questions.push(q);
    }
  }

  while (questions.length < targetCount) {
    questions.push(generateDynamicLevelQuestion(gameType, safeLevel, activeConfigs));
  }

  // Distribute correctIndex evenly across A/B/C/D without repeating the same slot consecutively
  let slotBag: number[] = [];
  let prevSlot = -1;

  return questions.map((q) => {
    if (q.options.length !== 4 || q.correctIndex < 0) return q;
    if (slotBag.length === 0) {
      slotBag = shuffle([0, 1, 2, 3]);
    }
    let pickIdx = slotBag.findIndex((s) => s !== prevSlot);
    if (pickIdx === -1) {
      slotBag = shuffle([0, 1, 2, 3]);
      pickIdx = slotBag.findIndex((s) => s !== prevSlot);
      if (pickIdx === -1) pickIdx = 0;
    }
    const [targetSlot] = slotBag.splice(pickIdx, 1);
    prevSlot = targetSlot;

    const distractors = shuffle(q.options.filter((opt) => opt !== q.correctAnswer));
    if (distractors.length !== 3) return q;
    const arranged = [...distractors];
    arranged.splice(targetSlot, 0, q.correctAnswer);

    return {
      ...q,
      options: arranged,
      correctIndex: targetSlot,
    };
  });
}
