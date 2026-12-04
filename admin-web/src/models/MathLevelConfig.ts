import mongoose, { Schema, type Model } from 'mongoose';
import type { MathLevelConfigPayload } from '@/shared/contracts';

export interface MathLevelConfigDoc extends Omit<MathLevelConfigPayload, 'updatedAt'> {
  createdAt: Date;
  updatedAt: Date;
}

const MathLevelConfigSchema = new Schema<MathLevelConfigDoc>(
  {
    id: { type: String, required: true, unique: true, index: true },
    gameType: {
      type: String,
      required: true,
      enum: ['ADD', 'SUB', 'MUL', 'DIV', 'SQUARE', 'SQRT', 'BODMAS', 'MIXED'],
      index: true,
    },
    startLevel: { type: Number, required: true, min: 1, max: 100 },
    endLevel: { type: Number, required: true, min: 1, max: 100 },
    label: { type: String, required: true },
    description: { type: String, default: '' },
    operand1Digits: { type: Number, required: true, min: 1, max: 5, default: 1 },
    operand2Digits: { type: Number, required: true, min: 1, max: 5, default: 1 },
    operand1Min: { type: Number },
    operand1Max: { type: Number },
    operand2Min: { type: Number },
    operand2Max: { type: Number },
    allowDecimals: { type: Boolean, default: false },
    decimalPlaces: { type: Number, enum: [0, 1, 2], default: 0 },
    pattern: {
      type: String,
      enum: [
        'STANDARD',
        'NO_CARRY',
        'WITH_CARRY',
        'NO_BORROW',
        'WITH_BORROW',
        'MISSING_OPERAND',
        'EXACT_DIVISION',
        'DECIMAL_EXACT',
        'PERFECT_SQUARE',
        'COMPOUND_ROOT',
        'ORDER_BRACKETS',
        'MIXED_OPS',
      ],
      default: 'STANDARD',
    },
    allowCarry: { type: Boolean, default: true },
    requireCarry: { type: Boolean, default: false },
    allowBorrow: { type: Boolean, default: true },
    requireBorrow: { type: Boolean, default: false },
    allowNegative: { type: Boolean, default: false },
    allowMissingOperand: { type: Boolean, default: false },
    exactDivisionOnly: { type: Boolean, default: true },
    perfectSquareOnly: { type: Boolean, default: true },
    includeBrackets: { type: Boolean, default: false },
    termCount: { type: Number, default: 2, min: 1, max: 5 },
    questionsPerLevel: { type: Number, required: true, min: 1, max: 50, default: 10 },
    timeLimitSeconds: { type: Number, required: true, min: 5, max: 120, default: 20 },
    passAccuracyPct: { type: Number, required: true, min: 10, max: 100, default: 40 },
    isPublished: { type: Boolean, default: true, index: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'math_level_configs' }
);

MathLevelConfigSchema.index({ gameType: 1, startLevel: 1, endLevel: 1 });

export const MathLevelConfig: Model<MathLevelConfigDoc> =
  mongoose.models.MathLevelConfig ||
  mongoose.model<MathLevelConfigDoc>(
    'MathLevelConfig',
    MathLevelConfigSchema,
    'math_level_configs'
  );
