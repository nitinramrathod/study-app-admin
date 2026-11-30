import mongoose, { Schema, type Model } from 'mongoose';
import type { EnglishGameQuestionPayload } from '../../../shared/contracts';

export interface EnglishGameItemDoc extends Omit<EnglishGameQuestionPayload, 'source'> {
  createdAt: Date;
  updatedAt: Date;
}

const EnglishGameItemSchema = new Schema<EnglishGameItemDoc>(
  {
    id: { type: String, required: true, unique: true },
    standard: { type: Number, required: true, min: 1, max: 10, index: true },
    level: { type: Number, required: true, min: 1, max: 5 },
    gameType: {
      type: String,
      required: true,
      enum: ['MISSING_WORD', 'SPELLING_MASTER', 'MEANING_MATCH', 'IMAGE_GUESS'],
    },
    prompt: { en: String, hi: String },
    questionText: { type: String, required: true },
    imageEmoji: String,
    description: { en: String, hi: String },
    hint: { en: String, hi: String },
    options: [String],
    correctAnswer: { type: String, required: true },
    explanation: { en: String, hi: String },
    isPublished: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'english_games' }
);

export const EnglishGameItem: Model<EnglishGameItemDoc> =
  mongoose.models.EnglishGameItem ||
  mongoose.model<EnglishGameItemDoc>('EnglishGameItem', EnglishGameItemSchema, 'english_games');
