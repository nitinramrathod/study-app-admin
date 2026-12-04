import {
  LEVEL_TIMER_SECONDS,
  type DifficultyLevel,
  type LocalizedText,
  type MathQuestion,
  type OperationType,
  type StandardNumber,
} from '../../shared/contracts';
import { generateSmartOptions, type DistractorContext } from './distractorGenerator';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let questionCounter = 0;
function nextId(): string {
  questionCounter += 1;
  return `q_${Date.now()}_${questionCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

interface RawQuestion {
  prompt: LocalizedText;
  expression: string;
  correctAnswer: number | string;
  explanation: LocalizedText;
  distractorCtx: Omit<DistractorContext, 'correctAnswer' | 'standard'>;
}

function buildQuestion(
  standard: StandardNumber,
  level: DifficultyLevel,
  operation: OperationType,
  raw: RawQuestion
): MathQuestion {
  const { options, correctIndex } = generateSmartOptions({
    correctAnswer: raw.correctAnswer,
    standard,
    ...raw.distractorCtx,
  });

  return {
    id: nextId(),
    standard,
    level,
    operation,
    prompt: raw.prompt,
    expression: raw.expression,
    correctAnswer: raw.correctAnswer,
    options,
    correctIndex,
    explanation: raw.explanation,
    timeLimitSeconds: LEVEL_TIMER_SECONDS[level],
  };
}

/** Generate a non-carry addition pair of n-digit numbers */
function nonCarryPair(maxVal: number): [number, number] {
  const a = randInt(1, Math.floor(maxVal / 2));
  const aOnes = a % 10;
  const maxBOnes = 9 - aOnes;
  const bTens = randInt(0, Math.floor((maxVal - a) / 10));
  const bOnes = randInt(0, maxBOnes);
  const b = Math.max(1, bTens * 10 + bOnes);
  return [a, b];
}

/** Generate a non-borrow subtraction pair where a >= b and each digit of a >= digit of b */
function nonBorrowPair(minA: number, maxA: number): [number, number] {
  const a = randInt(minA, maxA);
  const aTens = Math.floor(a / 10);
  const aOnes = a % 10;
  const bTens = randInt(0, aTens);
  const bOnes = randInt(0, aOnes);
  const b = Math.max(1, Math.min(a - 1, bTens * 10 + bOnes));
  return [a, b];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function levelMultiplier(level: DifficultyLevel): number {
  switch (level) {
    case 1:
      return 1;
    case 2:
      return 2;
    case 3:
      return 4;
  }
}

// ============================================================================
// CORE ARITHMETIC GENERATORS (ADD, SUB, MUL, DIV) SCALED BY STANDARD & LEVEL
// ============================================================================

function generateAddition(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  const scale = levelMultiplier(level);
  // Level 2 (50% missing operand)
  if (level === 2 && Math.random() < 0.5) {
    const maxMap: Record<StandardNumber, number> = {
      1: 18, 2: 80, 3: 500, 4: 2000, 5: 5000,
      6: 50, 7: 100, 8: 200, 9: 500, 10: 1000,
    };
    const a = std >= 6 ? randInt(-30, 30) : randInt(2, Math.floor(maxMap[std] / 2));
    const missing = std >= 6 ? randInt(-25, 35) : randInt(2, Math.floor(maxMap[std] / 2));
    const c = a + missing;
    return {
      prompt: {
        en: 'Find the missing number:',
        hi: 'लुप्त संख्या ज्ञात करें:',
      },
      expression: `${a} + ? = ${c}`,
      correctAnswer: missing,
      explanation: {
        en: `${c} - (${a}) = ${missing}`,
        hi: `${c} - (${a}) = ${missing}`,
      },
      distractorCtx: { operation: 'ADD', operands: [c, a], allowNegative: std >= 6 },
    };
  }

  // Level 3 (Hard): 50% 3-operand grouping, 50% big-number 2-operand
  if (level === 3 && Math.random() < 0.5) {
    const cap = std === 1 ? 8 : std === 2 ? 30 : std <= 4 ? 150 : 400;
    const a = std >= 6 ? randInt(-40, 40) : randInt(2, cap);
    const b = std >= 6 ? randInt(-40, 40) : randInt(2, cap);
    const c = std >= 6 ? randInt(-40, 40) : randInt(2, cap);
    const ans = a + b + c;
    return {
      prompt: { en: 'Calculate the sum:', hi: 'योग ज्ञात करें:' },
      expression: `${a} + ${b < 0 ? `(${b})` : b} + ${c < 0 ? `(${c})` : c}`,
      correctAnswer: ans,
      explanation: {
        en: `Group and add: ${a} + ${b} = ${a + b}, then + ${c} = ${ans}`,
        hi: `जोड़ें: ${a} + ${b} = ${a + b}, फिर + ${c} = ${ans}`,
      },
      distractorCtx: { operation: 'ADD', allowNegative: std >= 6 },
    };
  }

  // Std 1: Single-digit (L1) scaling up to bigger 2-digit sums at L3
  if (std === 1) {
    const [a, b] =
      level === 1
        ? nonCarryPair(15)
        : level === 3
        ? [randInt(18, 49), randInt(12, 45)]
        : [randInt(3, 12), randInt(2, 9)];
    return {
      prompt: { en: 'Add the numbers:', hi: 'संख्याओं को जोड़ें:' },
      expression: `${a} + ${b}`,
      correctAnswer: a + b,
      explanation: { en: `${a} + ${b} = ${a + b}`, hi: `${a} + ${b} = ${a + b}` },
      distractorCtx: { operation: 'ADD', operands: [a, b], allowNegative: false },
    };
  }

  // Std 2: 2-digit up to 100, scaling to 3-digit at L3
  if (std === 2) {
    const [a, b] =
      level === 1
        ? nonCarryPair(85)
        : level === 3
        ? [randInt(75, 240), randInt(45, 185)]
        : [randInt(15, 65), randInt(12, 34)];
    return {
      prompt: { en: 'Add the numbers:', hi: 'संख्याओं को जोड़ें:' },
      expression: `${a} + ${b}`,
      correctAnswer: a + b,
      explanation: { en: `${a} + ${b} = ${a + b}`, hi: `${a} + ${b} = ${a + b}` },
      distractorCtx: { operation: 'ADD', operands: [a, b], allowNegative: false },
    };
  }

  // Std 3: 3-digit with carry, scaling to 4-digit at L3
  if (std === 3) {
    const a = level === 1 ? randInt(100, 350) : Math.round(randInt(150, 750) * (level === 3 ? 3.5 : 1));
    const b = level === 1 ? randInt(100, 300) : Math.round(randInt(125, 450) * (level === 3 ? 3.5 : 1));
    return {
      prompt: { en: 'Find the sum:', hi: 'योग निकालें:' },
      expression: `${a} + ${b}`,
      correctAnswer: a + b,
      explanation: { en: `${a} + ${b} = ${a + b}`, hi: `${a} + ${b} = ${a + b}` },
      distractorCtx: { operation: 'ADD', operands: [a, b], allowNegative: false },
    };
  }

  // Std 4: 4-digit addition, scaling up to 5-digit at L3
  if (std === 4) {
    const a = level === 1 ? randInt(1000, 3500) : Math.round(randInt(2450, 7999) * (level === 3 ? 3 : 1));
    const b = level === 1 ? randInt(1000, 3000) : Math.round(randInt(1550, 4999) * (level === 3 ? 3 : 1));
    return {
      prompt: { en: 'Find the sum:', hi: 'योग निकालें:' },
      expression: `${a} + ${b}`,
      correctAnswer: a + b,
      explanation: { en: `${a} + ${b} = ${a + b}`, hi: `${a} + ${b} = ${a + b}` },
      distractorCtx: { operation: 'ADD', operands: [a, b], allowNegative: false },
    };
  }

  // Std 5: Decimals addition (larger decimals at L5)
  if (std === 5) {
    const cap = Math.round(95 * scale);
    const a = Number((randInt(12, cap) / 10).toFixed(1));
    const b = Number((randInt(11, cap) / 10).toFixed(1));
    const ans = Number((a + b).toFixed(1));
    return {
      prompt: { en: 'Add the decimals:', hi: 'दशमलव जोड़ें:' },
      expression: `${a} + ${b}`,
      correctAnswer: ans,
      explanation: {
        en: `Align decimal points: ${a} + ${b} = ${ans}`,
        hi: `दशमलव बिंदु मिलाएँ: ${a} + ${b} = ${ans}`,
      },
      distractorCtx: { operation: 'ADD', operands: [a, b], isDecimal: true, decimalPlaces: 1, allowNegative: false },
    };
  }

  // Std 6–10: Integer / negative addition (scales with level)
  const range = Math.round(std * 12 * scale);
  const a = randInt(-range, range);
  const b = randInt(-range, -1); // ensure at least one negative integer for practice
  const ans = a + b;
  return {
    prompt: { en: 'Add the integers:', hi: 'पूर्णांकों को जोड़ें:' },
    expression: `${a} + (${b})`,
    correctAnswer: ans,
    explanation: {
      en: `${a} + (${b}) = ${ans}`,
      hi: `${a} + (${b}) = ${ans}`,
    },
    distractorCtx: { operation: 'ADD', operands: [a, b], allowNegative: true },
  };
}

function generateSubtraction(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  // Level 2 (50% missing operand)
  if (level === 2 && Math.random() < 0.5) {
    const cap = std === 1 ? 15 : std === 2 ? 75 : std === 3 ? 400 : 1200;
    const b = std >= 6 ? randInt(-30, 30) : randInt(2, Math.floor(cap / 2));
    const c = std >= 6 ? randInt(-30, 30) : randInt(1, Math.floor(cap / 2));
    const a = b + c;
    return {
      prompt: { en: 'Find the missing number:', hi: 'लुप्त संख्या ज्ञात करें:' },
      expression: `? - ${b < 0 ? `(${b})` : b} = ${c}`,
      correctAnswer: a,
      explanation: {
        en: `? = ${c} + ${b} = ${a}`,
        hi: `? = ${c} + ${b} = ${a}`,
      },
      distractorCtx: { operation: 'SUB', operands: [c, b], allowNegative: std >= 6 },
    };
  }

  // Level 3: 50% 3-term subtraction, 50% big-number subtraction
  if (level === 3 && Math.random() < 0.5) {
    const a = std === 1 ? randInt(12, 19) : std === 2 ? randInt(50, 95) : randInt(200, 600);
    const b = std === 1 ? randInt(2, 5) : std === 2 ? randInt(10, 25) : randInt(30, 120);
    const c = std === 1 ? randInt(1, 5) : std === 2 ? randInt(5, 20) : randInt(20, 100);
    const ans = a - b - c;
    return {
      prompt: { en: 'Solve step by step:', hi: 'क्रम से हल करें:' },
      expression: `${a} - ${b} - ${c}`,
      correctAnswer: ans,
      explanation: {
        en: `${a} - ${b} = ${a - b}, then ${a - b} - ${c} = ${ans}`,
        hi: `${a} - ${b} = ${a - b}, फिर ${a - b} - ${c} = ${ans}`,
      },
      distractorCtx: { operation: 'SUB', allowNegative: std >= 6 },
    };
  }

  if (std === 1) {
    const [a, b] =
      level === 1
        ? nonBorrowPair(5, 15)
        : level === 3
        ? [randInt(30, 65), randInt(12, 29)]
        : nonBorrowPair(10, 20);
    return {
      prompt: { en: 'Subtract the numbers:', hi: 'संख्याएँ घटाएँ:' },
      expression: `${a} - ${b}`,
      correctAnswer: a - b,
      explanation: { en: `${a} - ${b} = ${a - b}`, hi: `${a} - ${b} = ${a - b}` },
      distractorCtx: { operation: 'SUB', operands: [a, b], allowNegative: false },
    };
  }

  if (std === 2) {
    const [a, b] =
      level === 1
        ? nonBorrowPair(25, 85)
        : level === 3
        ? [randInt(140, 320), randInt(45, 130)]
        : [randInt(40, 99), randInt(15, 39)];
    return {
      prompt: { en: 'Subtract the numbers:', hi: 'संख्याएँ घटाएँ:' },
      expression: `${a} - ${b}`,
      correctAnswer: a - b,
      explanation: { en: `${a} - ${b} = ${a - b}`, hi: `${a} - ${b} = ${a - b}` },
      distractorCtx: { operation: 'SUB', operands: [a, b], allowNegative: false },
    };
  }

  if (std === 3) {
    const a = level === 3 ? randInt(1500, 4500) : randInt(350, 950);
    const b = level === 3 ? randInt(450, a - 125) : randInt(125, a - 25);
    return {
      prompt: { en: 'Find the difference:', hi: 'अंतर ज्ञात करें:' },
      expression: `${a} - ${b}`,
      correctAnswer: a - b,
      explanation: { en: `${a} - ${b} = ${a - b}`, hi: `${a} - ${b} = ${a - b}` },
      distractorCtx: { operation: 'SUB', operands: [a, b], allowNegative: false },
    };
  }

  if (std === 4) {
    const a = level === 3 ? randInt(12000, 35000) : randInt(3000, 9500);
    const b = level === 3 ? randInt(3500, a - 500) : randInt(1200, a - 150);
    return {
      prompt: { en: 'Find the difference:', hi: 'अंतर ज्ञात करें:' },
      expression: `${a} - ${b}`,
      correctAnswer: a - b,
      explanation: { en: `${a} - ${b} = ${a - b}`, hi: `${a} - ${b} = ${a - b}` },
      distractorCtx: { operation: 'SUB', operands: [a, b], allowNegative: false },
    };
  }

  if (std === 5) {
    const a = Number((randInt(45, 140) / 10).toFixed(1));
    const b = Number((randInt(11, Math.floor(a * 10) - 5) / 10).toFixed(1));
    const ans = Number((a - b).toFixed(1));
    return {
      prompt: { en: 'Subtract the decimals:', hi: 'दशमलव घटाएँ:' },
      expression: `${a} - ${b}`,
      correctAnswer: ans,
      explanation: { en: `${a} - ${b} = ${ans}`, hi: `${a} - ${b} = ${ans}` },
      distractorCtx: { operation: 'SUB', operands: [a, b], isDecimal: true, decimalPlaces: 1, allowNegative: false },
    };
  }

  // Std 6–10: Integer subtraction (scales with level)
  const range = Math.round(std * 10 * levelMultiplier(level));
  const a = randInt(-range, range);
  const b = randInt(-range, range);
  const ans = a - b;
  return {
    prompt: { en: 'Subtract the integers:', hi: 'पूर्णांकों को घटाएँ:' },
    expression: `${a} - (${b})`,
    correctAnswer: ans,
    explanation: {
      en: `${a} - (${b}) = ${a} + (${-b}) = ${ans}`,
      hi: `${a} - (${b}) = ${a} + (${-b}) = ${ans}`,
    },
    distractorCtx: { operation: 'SUB', operands: [a, b], allowNegative: true },
  };
}

function generateMultiplication(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  // Level 2: 50% missing factor
  if (level === 2 && Math.random() < 0.5) {
    const maxFactor = std <= 2 ? 5 : std === 3 ? 10 : std === 4 ? 15 : 20;
    const missing = std >= 6 ? pick([-1, 1]) * randInt(3, 12) : randInt(2, maxFactor);
    const b = randInt(2, maxFactor);
    const c = missing * b;
    return {
      prompt: { en: 'Find the missing factor:', hi: 'लुप्त गुणनखंड ज्ञात करें:' },
      expression: `? × ${b} = ${c}`,
      correctAnswer: missing,
      explanation: {
        en: `${c} ÷ ${b} = ${missing}`,
        hi: `${c} ÷ ${b} = ${missing}`,
      },
      distractorCtx: { operation: 'MUL', operands: [c, b], allowNegative: std >= 6 },
    };
  }

  // Level 3: 50% 3-operand multiplication
  if (level === 3 && Math.random() < 0.5) {
    const a = randInt(2, std <= 3 ? 5 : 10);
    const b = randInt(2, std <= 3 ? 5 : 9);
    const c = randInt(2, std <= 3 ? 4 : 8);
    const ans = a * b * c;
    return {
      prompt: { en: 'Multiply all three:', hi: 'तीनों का गुणा करें:' },
      expression: `${a} × ${b} × ${c}`,
      correctAnswer: ans,
      explanation: {
        en: `${a} × ${b} = ${a * b}, then × ${c} = ${ans}`,
        hi: `${a} × ${b} = ${a * b}, फिर × ${c} = ${ans}`,
      },
      distractorCtx: { operation: 'MUL', allowNegative: false },
    };
  }

  // Std 1: Skip counting / repeated addition intro (2s and 5s)
  if (std === 1) {
    const a = pick([2, 5]);
    const b = randInt(1, 5);
    return {
      prompt: { en: 'Count in groups:', hi: 'समूहों में गिनें:' },
      expression: `${a} × ${b}`,
      correctAnswer: a * b,
      explanation: {
        en: `${b} groups of ${a} = ${a * b}`,
        hi: `${a} के ${b} समूह = ${a * b}`,
      },
      distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: false },
    };
  }

  // Std 2: Tables 2 to 5
  if (std === 2) {
    const a = randInt(2, 5);
    const b = randInt(2, 10);
    return {
      prompt: { en: 'Multiply:', hi: 'गुणा करें:' },
      expression: `${a} × ${b}`,
      correctAnswer: a * b,
      explanation: { en: `${a} × ${b} = ${a * b}`, hi: `${a} × ${b} = ${a * b}` },
      distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: false },
    };
  }

  // Std 3: Tables 2 to 10
  if (std === 3) {
    const a = randInt(2, 10);
    const b = randInt(3, 10);
    return {
      prompt: { en: 'Multiply:', hi: 'गुणा करें:' },
      expression: `${a} × ${b}`,
      correctAnswer: a * b,
      explanation: { en: `${a} × ${b} = ${a * b}`, hi: `${a} × ${b} = ${a * b}` },
      distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: false },
    };
  }

  // Std 4-5: 2-digit × 1-digit or 2-digit × 2-digit (bigger numbers at L3)
  if (std <= 5) {
    const a = level === 3 ? randInt(45, 195) : randInt(12, std === 4 ? 49 : 95);
    const b = level === 3 ? randInt(11, 29) : randInt(3, 9);
    return {
      prompt: { en: 'Find the product:', hi: 'गुणनफल ज्ञात करें:' },
      expression: `${a} × ${b}`,
      correctAnswer: a * b,
      explanation: { en: `${a} × ${b} = ${a * b}`, hi: `${a} × ${b} = ${a * b}` },
      distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: false },
    };
  }

  // Std 6–7: Signed multiplication
  if (std <= 7) {
    const a = pick([-1, 1]) * randInt(4, 18);
    const b = -randInt(3, 12);
    return {
      prompt: { en: 'Multiply the integers:', hi: 'पूर्णांकों का गुणा करें:' },
      expression: `(${a}) × (${b})`,
      correctAnswer: a * b,
      explanation: {
        en: `Remember sign rules: (${a}) × (${b}) = ${a * b}`,
        hi: `चिह्न नियम याद रखें: (${a}) × (${b}) = ${a * b}`,
      },
      distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: true },
    };
  }

  // Std 8–10: Squares / Cubes / Larger products
  if (level === 3 || std === 8) {
    const base = randInt(11, 29);
    return {
      prompt: { en: 'Calculate the square:', hi: 'वर्ग ज्ञात करें:' },
      expression: `${base}²`,
      correctAnswer: base * base,
      explanation: {
        en: `${base} × ${base} = ${base * base}`,
        hi: `${base} × ${base} = ${base * base}`,
      },
      distractorCtx: { operation: 'MUL', operands: [base, base], customCandidates: [base * 2], allowNegative: false },
    };
  }

  const a = randInt(12, 35);
  const b = randInt(12, 25);
  return {
    prompt: { en: 'Find the product:', hi: 'गुणनफल ज्ञात करें:' },
    expression: `${a} × ${b}`,
    correctAnswer: a * b,
    explanation: { en: `${a} × ${b} = ${a * b}`, hi: `${a} × ${b} = ${a * b}` },
    distractorCtx: { operation: 'MUL', operands: [a, b], allowNegative: false },
  };
}

function generateDivision(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  // Level 2: 50% missing dividend
  if (level === 2 && Math.random() < 0.5) {
    const b = randInt(2, std <= 2 ? 5 : 12);
    const c = randInt(2, std <= 2 ? 8 : 15);
    const a = b * c;
    return {
      prompt: { en: 'Find the missing number:', hi: 'लुप्त संख्या ज्ञात करें:' },
      expression: `? ÷ ${b} = ${c}`,
      correctAnswer: a,
      explanation: {
        en: `? = ${c} × ${b} = ${a}`,
        hi: `? = ${c} × ${b} = ${a}`,
      },
      distractorCtx: { operation: 'DIV', operands: [c, b], allowNegative: false },
    };
  }

  // Level 3: 50% two-step division & addition
  if (level === 3 && Math.random() < 0.5) {
    const b = randInt(2, std <= 3 ? 6 : 12);
    const q = randInt(2, 12);
    const a = b * q;
    const extra = randInt(2, 15);
    const ans = q + extra;
    return {
      prompt: { en: 'Solve using BODMAS:', hi: 'BODMAS से हल करें:' },
      expression: `${a} ÷ ${b} + ${extra}`,
      correctAnswer: ans,
      explanation: {
        en: `Divide first: ${a} ÷ ${b} = ${q}, then ${q} + ${extra} = ${ans}`,
        hi: `पहले भाग दें: ${a} ÷ ${b} = ${q}, फिर ${q} + ${extra} = ${ans}`,
      },
      distractorCtx: { operation: 'DIV', allowNegative: false },
    };
  }

  const maxDivisor = std === 1 ? 5 : std === 2 ? 6 : std === 3 ? 10 : std <= 5 ? 15 : 18;
  const maxQuotient = std === 1 ? 6 : std === 2 ? 10 : std === 3 ? 12 : std <= 5 ? 25 : 20;
  const b = std >= 6 && level === 3 ? -randInt(3, 12) : randInt(2, maxDivisor);
  const q = std >= 6 ? pick([-1, 1]) * randInt(2, maxQuotient) : randInt(2, maxQuotient);
  const a = b * q;

  return {
    prompt: {
      en: std <= 2 ? 'Share equally (divide):' : 'Find the quotient:',
      hi: std <= 2 ? 'बराबर बाँटें (भाग दें):' : 'भागफल ज्ञात करें:',
    },
    expression: `${a} ÷ ${b < 0 ? `(${b})` : b}`,
    correctAnswer: q,
    explanation: {
      en: `${a} ÷ ${b} = ${q} (because ${b} × ${q} = ${a})`,
      hi: `${a} ÷ ${b} = ${q} (क्योंकि ${b} × ${q} = ${a})`,
    },
    distractorCtx: { operation: 'DIV', operands: [a, b], allowNegative: std >= 6 },
  };
}

// ============================================================================
// PEDAGOGICAL "ALL-TOGETHER" (MIXED) SPECIAL RULES BY STANDARD (1–10)
// ============================================================================

function generateMixedForStandard(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  switch (std) {
    case 1: {
      // Std 1: Simple + and - (no borrow/carry, no negative), skip counting by 2s & 5s
      if (level === 3 || Math.random() < 0.35) {
        const step = pick([2, 5]);
        const start = step * randInt(1, 5);
        const ans = start + step * 3;
        return {
          prompt: { en: `Skip count by ${step}s:`, hi: `${step} के अंतर से गिनें:` },
          expression: `${start}, ${start + step}, ${start + step * 2}, ?`,
          correctAnswer: ans,
          explanation: {
            en: `Add ${step} each time: ${start + step * 2} + ${step} = ${ans}`,
            hi: `हर बार ${step} जोड़ें: ${start + step * 2} + ${step} = ${ans}`,
          },
          distractorCtx: { customCandidates: [ans + 1, ans - 1, ans + step], allowNegative: false },
        };
      }
      return Math.random() < 0.5 ? generateAddition(1, level) : generateSubtraction(1, level);
    }

    case 2: {
      // Std 2: 2-digit +, -, and basic tables (2–5)
      const r = Math.random();
      if (r < 0.35) return generateAddition(2, level);
      if (r < 0.7) return generateSubtraction(2, level);
      return generateMultiplication(2, level);
    }

    case 3: {
      // Std 3: Missing operand problems (e.g., 15 + ? = 40) + 3-digit ops & tables 2-10
      if (level >= 3 || Math.random() < 0.5) {
        return generateAddition(3, 3);
      }
      return pick([generateAddition, generateSubtraction, generateMultiplication, generateDivision])(3, level);
    }

    case 4: {
      // Std 4: Order of operations intro (two-step + and ×)
      const a = randInt(3, 18);
      const b = randInt(2, 9);
      const c = randInt(2, 8);
      const ans = a + b * c;
      const wrongOrder = (a + b) * c;
      return {
        prompt: { en: 'Solve (multiply before adding):', hi: 'हल करें (जोड़ने से पहले गुणा करें):' },
        expression: `${a} + ${b} × ${c}`,
        correctAnswer: ans,
        explanation: {
          en: `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}`,
          hi: `पहले गुणा करें: ${b} × ${c} = ${b * c}, फिर ${a} + ${b * c} = ${ans}`,
        },
        distractorCtx: { customCandidates: [wrongOrder, ans + 1, ans - 1], allowNegative: false },
      };
    }

    case 5: {
      // Std 5: 3-term expressions, missing factors (? × 8 = 96), or LCM/HCF
      const variant = randInt(1, 3);
      if (variant === 1) {
        return generateMultiplication(5, 3); // ? * 8 = 96
      }
      if (variant === 2) {
        const x = randInt(4, 15);
        const y = randInt(4, 15);
        const isLcm = Math.random() < 0.5;
        const ans = isLcm ? lcm(x, y) : gcd(x, y);
        return {
          prompt: {
            en: isLcm ? 'Find the LCM:' : 'Find the HCF (GCD):',
            hi: isLcm ? 'ल.स. (LCM) ज्ञात करें:' : 'म.स. (HCF) ज्ञात करें:',
          },
          expression: `${isLcm ? 'LCM' : 'HCF'}(${x}, ${y})`,
          correctAnswer: ans,
          explanation: {
            en: `${isLcm ? 'LCM' : 'HCF'} of ${x} and ${y} is ${ans}`,
            hi: `${x} और ${y} का ${isLcm ? 'LCM' : 'HCF'} = ${ans}`,
          },
          distractorCtx: { customCandidates: [x * y, gcd(x, y), lcm(x, y)], allowNegative: false },
        };
      }
      const a = randInt(10, 40);
      const b = randInt(3, 9);
      const c = randInt(2, 8);
      const ans = a + b * c;
      return {
        prompt: { en: 'Evaluate the expression:', hi: 'व्यंजक का मान निकालें:' },
        expression: `${a} + ${b} × ${c}`,
        correctAnswer: ans,
        explanation: {
          en: `${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}`,
          hi: `${b} × ${c} = ${b * c}, फिर ${a} + ${b * c} = ${ans}`,
        },
        distractorCtx: { customCandidates: [(a + b) * c], allowNegative: false },
      };
    }

    case 6: {
      // Std 6: Negative integer + and -, simple 1-step algebra (x + 7 = 15)
      if (Math.random() < 0.5) {
        const x = randInt(-12, 20);
        const k = randInt(3, 18);
        const rhs = x + k;
        return {
          prompt: { en: 'Solve for x:', hi: 'x का मान ज्ञात करें:' },
          expression: `x + ${k} = ${rhs}`,
          correctAnswer: x,
          explanation: {
            en: `x = ${rhs} - ${k} = ${x}`,
            hi: `x = ${rhs} - ${k} = ${x}`,
          },
          distractorCtx: { customCandidates: [rhs + k, -x], allowNegative: true },
        };
      }
      return Math.random() < 0.5 ? generateAddition(6, level) : generateSubtraction(6, level);
    }

    case 7: {
      // Std 7: 2-step linear equations (2x - 3 = 11) & BODMAS
      if (Math.random() < 0.6) {
        const a = randInt(2, 7);
        const x = randInt(2, 12);
        const b = randInt(1, 15);
        const addSign = Math.random() < 0.5;
        const rhs = addSign ? a * x + b : a * x - b;
        return {
          prompt: { en: 'Solve the linear equation for x:', hi: 'रैखिक समीकरण से x ज्ञात करें:' },
          expression: `${a}x ${addSign ? '+' : '-'} ${b} = ${rhs}`,
          correctAnswer: x,
          explanation: {
            en: `${a}x = ${rhs} ${addSign ? '-' : '+'} ${b} = ${a * x} ⇒ x = ${x}`,
            hi: `${a}x = ${rhs} ${addSign ? '-' : '+'} ${b} = ${a * x} ⇒ x = ${x}`,
          },
          distractorCtx: { customCandidates: [x + 1, x - 1, -x, a * x], allowNegative: true },
        };
      }
      // Percentage / BODMAS
      const pct = pick([10, 20, 25, 50]);
      const base = randInt(2, 20) * 10;
      const ans = (pct * base) / 100;
      return {
        prompt: { en: 'Calculate the percentage:', hi: 'प्रतिशत ज्ञात करें:' },
        expression: `${pct}% of ${base}`,
        correctAnswer: ans,
        explanation: {
          en: `(${pct} / 100) × ${base} = ${ans}`,
          hi: `(${pct} / 100) × ${base} = ${ans}`,
        },
        distractorCtx: { customCandidates: [ans * 10, base - ans], allowNegative: false },
      };
    }

    case 8: {
      // Std 8: Squares/roots + linear equations (3x + 5 = 2x + 12)
      if (Math.random() < 0.5) {
        const a = randInt(3, 8);
        const c = randInt(1, a - 1);
        const x = randInt(2, 15);
        const b = randInt(1, 12);
        const d = (a - c) * x + b;
        return {
          prompt: { en: 'Solve for x:', hi: 'x का मान निकालें:' },
          expression: `${a}x + ${b} = ${c}x + ${d}`,
          correctAnswer: x,
          explanation: {
            en: `(${a} - ${c})x = ${d} - ${b} ⇒ ${a - c}x = ${d - b} ⇒ x = ${x}`,
            hi: `(${a} - ${c})x = ${d} - ${b} ⇒ ${a - c}x = ${d - b} ⇒ x = ${x}`,
          },
          distractorCtx: { customCandidates: [x + 1, x - 1, -x], allowNegative: true },
        };
      }
      const root = randInt(4, 25);
      const sq = root * root;
      return {
        prompt: { en: 'Find the square root:', hi: 'वर्गमूल ज्ञात करें:' },
        expression: `√${sq}`,
        correctAnswer: root,
        explanation: {
          en: `Since ${root}² = ${sq}, √${sq} = ${root}`,
          hi: `चूँकि ${root}² = ${sq}, इसलिए √${sq} = ${root}`,
        },
        distractorCtx: { customCandidates: [root + 2, root - 2, Math.round(sq / 2)], allowNegative: false },
      };
    }

    case 9: {
      // Std 9: Polynomial evaluation, roots, & multi-bracket BODMAS
      if (Math.random() < 0.55) {
        const a = randInt(1, 4);
        const b = randInt(-5, 6);
        const c = randInt(-8, 10);
        const x = randInt(-3, 4);
        const ans = a * x * x + b * x + c;
        const bStr = b >= 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`;
        const cStr = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
        return {
          prompt: { en: `Evaluate P(${x}):`, hi: `P(${x}) का मान ज्ञात करें:` },
          expression: `P(x) = ${a === 1 ? '' : a}x² ${bStr} ${cStr}`,
          correctAnswer: ans,
          explanation: {
            en: `Substitute x = ${x}: ${a}(${x * x}) + ${b}(${x}) + ${c} = ${ans}`,
            hi: `x = ${x} रखने पर: ${a}(${x * x}) + ${b}(${x}) + ${c} = ${ans}`,
          },
          distractorCtx: { customCandidates: [ans + 2, ans - 2, -ans], allowNegative: true },
        };
      }
      const p = randInt(2, 8);
      const q = randInt(1, 6);
      const r = randInt(2, 5);
      const ans = (p + q) * r - q;
      return {
        prompt: { en: 'Simplify using BODMAS:', hi: 'BODMAS से सरल करें:' },
        expression: `(${p} + ${q}) × ${r} - ${q}`,
        correctAnswer: ans,
        explanation: {
          en: `Bracket first: ${p + q} × ${r} - ${q} = ${(p + q) * r} - ${q} = ${ans}`,
          hi: `पहले कोष्ठक: ${p + q} × ${r} - ${q} = ${(p + q) * r} - ${q} = ${ans}`,
        },
        distractorCtx: { customCandidates: [p + q * r - q, (p + q) * (r - q)], allowNegative: true },
      };
    }

    case 10: {
      // Std 10: Quadratic roots (x² - 5x + 6 = 0), AP nth term, trig values
      const mode = randInt(1, 3);
      if (mode === 1) {
        // Quadratic roots
        const r1 = randInt(1, 6);
        const r2 = randInt(r1 + 1, 9);
        const sum = r1 + r2;
        const prod = r1 * r2;
        const ansStr = `${r1}, ${r2}`;
        return {
          prompt: { en: 'Find the roots of the quadratic:', hi: 'द्विघात समीकरण के मूल ज्ञात करें:' },
          expression: `x² - ${sum}x + ${prod} = 0`,
          correctAnswer: ansStr,
          explanation: {
            en: `(x - ${r1})(x - ${r2}) = 0 ⇒ x = ${r1}, ${r2}`,
            hi: `(x - ${r1})(x - ${r2}) = 0 ⇒ x = ${r1}, ${r2}`,
          },
          distractorCtx: {
            customCandidates: [`-${r1}, -${r2}`, `${r1}, -${r2}`, `${r1 + 1}, ${r2 - 1}`],
          },
        };
      }
      if (mode === 2) {
        // AP nth term: a_n = a + (n - 1)d
        const a = randInt(2, 12);
        const d = randInt(2, 7);
        const n = randInt(5, 12);
        const ans = a + (n - 1) * d;
        return {
          prompt: { en: `Find the ${n}th term of the AP:`, hi: `समान्तर श्रेणी (AP) का ${n}वाँ पद ज्ञात करें:` },
          expression: `a = ${a}, d = ${d}, n = ${n}`,
          correctAnswer: ans,
          explanation: {
            en: `aₙ = a + (n-1)d = ${a} + (${n - 1})(${d}) = ${ans}`,
            hi: `aₙ = a + (n-1)d = ${a} + (${n - 1})(${d}) = ${ans}`,
          },
          distractorCtx: { customCandidates: [a + n * d, a + (n - 1) + d], allowNegative: false },
        };
      }
      // Standard Trigonometry values
      const trigTable: Array<{ expr: string; ans: string; alts: string[] }> = [
        { expr: 'sin 30°', ans: '1/2', alts: ['√3/2', '1', '0'] },
        { expr: 'cos 60°', ans: '1/2', alts: ['√3/2', '0', '1'] },
        { expr: 'tan 45°', ans: '1', alts: ['0', '√3', '1/2'] },
        { expr: 'sin 60°', ans: '√3/2', alts: ['1/2', '1/√2', '√3'] },
        { expr: 'cos 30°', ans: '√3/2', alts: ['1/2', '1', '1/√3'] },
        { expr: 'sin 90°', ans: '1', alts: ['0', '1/2', '√3/2'] },
      ];
      const item = pick(trigTable);
      return {
        prompt: { en: 'Evaluate trigonometric value:', hi: 'त्रिकोणमितीय मान ज्ञात करें:' },
        expression: item.expr,
        correctAnswer: item.ans,
        explanation: {
          en: `Standard trig table value: ${item.expr} = ${item.ans}`,
          hi: `मानक त्रिकोणमिति सारणी: ${item.expr} = ${item.ans}`,
        },
        distractorCtx: { customCandidates: item.alts },
      };
    }
  }
}

function generateSquareRoot(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  const minRoot = std <= 3 ? 2 : std <= 6 ? 4 : 6;
  const maxRoot =
    std <= 3
      ? level === 1
        ? 8
        : level === 2
        ? 12
        : 15
      : std <= 6
      ? level === 1
        ? 14
        : level === 2
        ? 18
        : 25
      : level === 1
      ? 20
      : level === 2
      ? 26
      : 35;

  // Level 2: 50% missing number under root (√? = r)
  if (level === 2 && Math.random() < 0.5) {
    const r = randInt(minRoot, maxRoot);
    const sq = r * r;
    return {
      prompt: { en: 'Find the number inside √:', hi: '√ के अंदर की संख्या ज्ञात करें:' },
      expression: `√? = ${r}`,
      correctAnswer: sq,
      explanation: {
        en: `${r}² = ${r} × ${r} = ${sq}`,
        hi: `${r}² = ${r} × ${r} = ${sq}`,
      },
      distractorCtx: {
        customCandidates: [r * 2, sq + r, sq - 1],
        allowNegative: false,
      },
    };
  }

  // Level 3: 50% Sum of two square roots (√a + √b)
  if (level === 3 && Math.random() < 0.5) {
    const r1 = randInt(minRoot, Math.min(15, maxRoot));
    const r2 = randInt(minRoot, Math.min(15, maxRoot));
    const ans = r1 + r2;
    return {
      prompt: { en: 'Add the square roots:', hi: 'वर्गमूल जोड़ें:' },
      expression: `√${r1 * r1} + √${r2 * r2}`,
      correctAnswer: ans,
      explanation: {
        en: `√${r1 * r1} = ${r1}, √${r2 * r2} = ${r2} ⇒ ${r1} + ${r2} = ${ans}`,
        hi: `√${r1 * r1} = ${r1}, √${r2 * r2} = ${r2} ⇒ ${r1} + ${r2} = ${ans}`,
      },
      distractorCtx: {
        customCandidates: [r1 * r2, ans + 1, ans - 1],
        allowNegative: false,
      },
    };
  }

  const root = randInt(minRoot, maxRoot);
  const sq = root * root;
  return {
    prompt: { en: 'Find the square root:', hi: 'वर्गमूल ज्ञात करें:' },
    expression: `√${sq}`,
    correctAnswer: root,
    explanation: {
      en: `Since ${root} × ${root} = ${sq}, √${sq} = ${root}`,
      hi: `चूँकि ${root} × ${root} = ${sq}, इसलिए √${sq} = ${root}`,
    },
    distractorCtx: {
      customCandidates: [root + 1, root - 1, Math.max(2, Math.round(sq / 2))],
      allowNegative: false,
    },
  };
}

function generateBodmas(std: StandardNumber, level: DifficultyLevel): RawQuestion {
  const scale = levelMultiplier(level);
  const cap = Math.round((std <= 3 ? 8 : std <= 6 ? 14 : 22) * (level === 3 ? 1.8 : 1));

  // Level 1: a + b × c (multiplication before addition)
  if (level === 1) {
    const a = randInt(2, cap);
    const b = randInt(2, Math.min(12, cap));
    const c = randInt(2, Math.min(10, cap));
    const ans = a + b * c;
    return {
      prompt: { en: 'Solve using BODMAS:', hi: 'BODMAS नियम से हल करें:' },
      expression: `${a} + ${b} × ${c}`,
      correctAnswer: ans,
      explanation: {
        en: `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${ans}`,
        hi: `पहले गुणा: ${b} × ${c} = ${b * c}, फिर ${a} + ${b * c} = ${ans}`,
      },
      distractorCtx: {
        customCandidates: [(a + b) * c, ans + 1, ans - 1],
        allowNegative: false,
      },
    };
  }

  // Level 2: Brackets first: (a + b) × c - d
  if (level === 2) {
    const a = randInt(2, Math.round(6 * scale));
    const b = randInt(2, Math.round(5 * scale));
    const c = randInt(2, 7);
    const d = randInt(1, 10);
    const ans = (a + b) * c - d;
    return {
      prompt: { en: 'Solve Brackets first (BODMAS):', hi: 'पहले कोष्ठक हल करें (BODMAS):' },
      expression: `(${a} + ${b}) × ${c} - ${d}`,
      correctAnswer: ans,
      explanation: {
        en: `(${a + b}) × ${c} - ${d} = ${(a + b) * c} - ${d} = ${ans}`,
        hi: `(${a + b}) × ${c} - ${d} = ${(a + b) * c} - ${d} = ${ans}`,
      },
      distractorCtx: {
        customCandidates: [a + b * c - d, (a + b) * (c - d), ans + 2],
        allowNegative: std >= 6,
      },
    };
  }

  // Level 3: Division + Brackets + Multiplication
  const divB = randInt(2, std <= 3 ? 6 : 12);
  const quot = randInt(2, std <= 3 ? 8 : 14);
  const divA = divB * quot;
  const mulX = randInt(2, 12);
  const addK = randInt(2, 25);
  const ans = addK + quot * mulX;
  return {
    prompt: { en: 'Evaluate with BODMAS:', hi: 'BODMAS से मान निकालें:' },
    expression: `${addK} + (${divA} ÷ ${divB}) × ${mulX}`,
    correctAnswer: ans,
    explanation: {
      en: `Bracket: ${divA} ÷ ${divB} = ${quot}; Multiply: ${quot} × ${mulX} = ${quot * mulX}; Add ${addK} = ${ans}`,
      hi: `कोष्ठक: ${divA} ÷ ${divB} = ${quot}; गुणा: ${quot} × ${mulX} = ${quot * mulX}; जोड़ ${addK} = ${ans}`,
    },
    distractorCtx: {
      customCandidates: [(addK + quot) * mulX, ans + 2, ans - 2],
      allowNegative: false,
    },
  };
}

export function isValidVisibleMathQuestion(q: MathQuestion): boolean {
  const expr = q.expression?.trim() ?? '';
  if (!expr || expr.length > 28) return false;

  const badTokens = /\b(NaN|undefined|null|Infinity)\b/i;
  if (
    badTokens.test(expr) ||
    badTokens.test(q.prompt.en) ||
    badTokens.test(q.prompt.hi) ||
    badTokens.test(String(q.correctAnswer))
  ) {
    return false;
  }

  // Ensure no binary operator starts/ends the expression without a visible operand
  if (/^[+×÷]|(\s[+\-−×÷=]\s*)$/.test(expr)) {
    return false;
  }

  // Ensure every `+`, `×`, `÷` binary operator has visible text on both sides
  const opParts = expr.split(/\s[+×÷]\s/);
  if (opParts.some((part) => part.trim().length === 0)) {
    return false;
  }

  if (!Array.isArray(q.options) || q.options.length !== 4) return false;
  if (q.options.some((opt) => String(opt).trim().length === 0 || badTokens.test(String(opt)))) {
    return false;
  }
  if (q.options[q.correctIndex] !== q.correctAnswer) return false;

  return true;
}

export function generateQuestion(
  standard: StandardNumber,
  level: DifficultyLevel,
  operation: OperationType
): MathQuestion {
  for (let attempt = 0; attempt < 15; attempt++) {
    let raw: RawQuestion;
    switch (operation) {
      case 'ADD':
        raw = generateAddition(standard, level);
        break;
      case 'SUB':
        raw = generateSubtraction(standard, level);
        break;
      case 'MUL':
        raw = generateMultiplication(standard, level);
        break;
      case 'DIV':
        raw = generateDivision(standard, level);
        break;
      case 'SQUARE': {
        const base = randInt(2, 12 + level * 6);
        raw = {
          prompt: { en: 'Calculate the square:', hi: 'वर्ग ज्ञात करें:' },
          expression: `${base}²`,
          correctAnswer: base * base,
          explanation: { en: `${base} × ${base} = ${base * base}`, hi: `${base} × ${base} = ${base * base}` },
          distractorCtx: { operation: 'MUL', operands: [base, base], customCandidates: [base * 2], allowNegative: false },
        };
        break;
      }
      case 'SQRT':
        raw = generateSquareRoot(standard, level);
        break;
      case 'BODMAS':
        raw = generateBodmas(standard, level);
        break;
      case 'MIXED':
        raw = generateMixedForStandard(standard, level);
        break;
    }

    const q = buildQuestion(standard, level, operation, raw);
    if (isValidVisibleMathQuestion(q)) {
      return q;
    }
  }

  return buildQuestion(standard, level, operation, generateAddition(1, 1));
}

function questionSignature(q: MathQuestion): string {
  return `${q.prompt.en}::${q.expression.replace(/\s+/g, '')}`;
}

export function generateQuestionBatch(
  standard: StandardNumber,
  level: DifficultyLevel,
  operation: OperationType,
  count = 10
): MathQuestion[] {
  const questions: MathQuestion[] = [];
  const seen = new Set<string>();
  const maxAttempts = count * 30;
  let attempts = 0;

  while (questions.length < count && attempts < maxAttempts) {
    attempts += 1;
    const q = generateQuestion(standard, level, operation);
    if (!isValidVisibleMathQuestion(q)) continue;
    const sig = questionSignature(q);
    if (!seen.has(sig)) {
      seen.add(sig);
      questions.push(q);
    }
  }

  // Fallback only if the parameter space has fewer than `count` distinct questions
  while (questions.length < count) {
    const q = generateQuestion(standard, level, operation);
    if (isValidVisibleMathQuestion(q)) {
      questions.push(q);
    }
  }

  return questions;
}
