import type { MathGameType, MathLevelConfigPayload } from '@/shared/contracts';
import { DEFAULT_MATH_LEVEL_CONFIGS } from '@/shared/mathLevelPresets';
import { MathLevelConfig } from '@/models/MathLevelConfig';

export async function ensureMathLevelConfigsSeeded(): Promise<void> {
  const existingCount = await MathLevelConfig.countDocuments();
  if (existingCount > 0) return;

  await MathLevelConfig.insertMany(DEFAULT_MATH_LEVEL_CONFIGS, { ordered: false }).catch(
    () => {}
  );
}

export async function resetMathLevelConfigsToDefaults(
  gameType?: MathGameType
): Promise<number> {
  const presets = gameType
    ? DEFAULT_MATH_LEVEL_CONFIGS.filter((c) => c.gameType === gameType)
    : DEFAULT_MATH_LEVEL_CONFIGS;

  if (gameType) {
    await MathLevelConfig.deleteMany({ gameType });
  } else {
    await MathLevelConfig.deleteMany({});
  }

  await MathLevelConfig.insertMany(presets);
  return presets.length;
}

export function serializeMathLevelConfig(
  doc: Omit<Partial<MathLevelConfigPayload>, 'updatedAt'> & { updatedAt?: Date | string }
): MathLevelConfigPayload {
  return {
    id: String(doc.id ?? ''),
    gameType: doc.gameType as MathGameType,
    startLevel: Number(doc.startLevel ?? 1),
    endLevel: Number(doc.endLevel ?? 100),
    label: String(doc.label ?? ''),
    description: doc.description || '',
    operand1Digits: Number(doc.operand1Digits ?? 1),
    operand2Digits: Number(doc.operand2Digits ?? 1),
    operand1Min: typeof doc.operand1Min === 'number' ? doc.operand1Min : undefined,
    operand1Max: typeof doc.operand1Max === 'number' ? doc.operand1Max : undefined,
    operand2Min: typeof doc.operand2Min === 'number' ? doc.operand2Min : undefined,
    operand2Max: typeof doc.operand2Max === 'number' ? doc.operand2Max : undefined,
    allowDecimals: Boolean(doc.allowDecimals),
    decimalPlaces: (doc.decimalPlaces ?? 0) as 0 | 1 | 2,
    pattern: doc.pattern ?? 'STANDARD',
    allowCarry: doc.allowCarry ?? true,
    requireCarry: doc.requireCarry ?? false,
    allowBorrow: doc.allowBorrow ?? true,
    requireBorrow: doc.requireBorrow ?? false,
    allowNegative: doc.allowNegative ?? false,
    allowMissingOperand: doc.allowMissingOperand ?? false,
    exactDivisionOnly: doc.exactDivisionOnly ?? true,
    perfectSquareOnly: doc.perfectSquareOnly ?? true,
    includeBrackets: doc.includeBrackets ?? false,
    termCount: typeof doc.termCount === 'number' ? doc.termCount : 2,
    questionsPerLevel: Number(doc.questionsPerLevel ?? 10),
    timeLimitSeconds: Number(doc.timeLimitSeconds ?? 20),
    passAccuracyPct: Number(doc.passAccuracyPct ?? 40),
    isPublished: doc.isPublished !== false,
    version: Number(doc.version ?? 1),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}
