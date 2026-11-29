import mongoose, { Schema, type Model } from 'mongoose';
import type { StudyLessonPayload } from '../../../shared/contracts';

export interface ExtraStudyLessonDoc extends Omit<StudyLessonPayload, 'source'> {
  createdAt: Date;
  updatedAt: Date;
}

const ExtraStudyLessonSchema = new Schema<ExtraStudyLessonDoc>(
  {
    slug: { type: String, required: true, unique: true },
    standard: { type: Number, required: true, min: 1, max: 10, index: true },
    chapterNumber: { type: Number, required: true },
    title: { en: { type: String, required: true }, hi: { type: String, required: true } },
    summary: { en: { type: String, required: true }, hi: { type: String, required: true } },
    sections: [
      {
        heading: { en: String, hi: String },
        contentMarkdown: { en: String, hi: String },
        formulaBox: String,
      },
    ],
    solvedExamples: [
      {
        question: { en: String, hi: String },
        steps: { en: [String], hi: [String] },
        finalAnswer: String,
      },
    ],
    quickCheck: [
      {
        question: { en: String, hi: String },
        options: [String],
        correctIndex: Number,
      },
    ],
    studyPointsReward: { type: Number, default: 10 },
    youtubeUrl: { type: String, default: '' },
    isPublished: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'math_lessons' }
);

export const ExtraStudyLesson: Model<ExtraStudyLessonDoc> =
  mongoose.models.ExtraStudyLesson ||
  mongoose.model<ExtraStudyLessonDoc>('ExtraStudyLesson', ExtraStudyLessonSchema, 'math_lessons');
