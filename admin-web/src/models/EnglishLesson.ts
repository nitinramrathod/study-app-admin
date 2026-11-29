import mongoose, { Schema, type Model } from 'mongoose';
import type { EnglishLessonPayload } from '../../../shared/contracts';

export interface EnglishLessonDoc extends Omit<EnglishLessonPayload, 'source'> {
  createdAt: Date;
  updatedAt: Date;
}

const EnglishLessonSchema = new Schema<EnglishLessonDoc>(
  {
    slug: { type: String, required: true, unique: true },
    standard: { type: Number, required: true, min: 1, max: 10, index: true },
    chapterNumber: { type: Number, required: true },
    title: { en: { type: String, required: true }, hi: { type: String, required: true } },
    summary: { en: { type: String, required: true }, hi: { type: String, required: true } },
    theoryPoints: [
      {
        heading: { en: String, hi: String },
        explanation: { en: String, hi: String },
        ruleHighlight: String,
      },
    ],
    examples: [
      {
        en: String,
        hi: String,
        breakdown: String,
      },
    ],
    basicQuestions: [
      {
        question: { en: String, hi: String },
        options: [String],
        correctIndex: Number,
        explanation: { en: String, hi: String },
      },
    ],
    studyPointsReward: { type: Number, default: 10 },
    youtubeUrl: { type: String, default: '' },
    isPublished: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'english_lessons' }
);

export const EnglishLesson: Model<EnglishLessonDoc> =
  mongoose.models.EnglishLesson ||
  mongoose.model<EnglishLessonDoc>('EnglishLesson', EnglishLessonSchema, 'english_lessons');
