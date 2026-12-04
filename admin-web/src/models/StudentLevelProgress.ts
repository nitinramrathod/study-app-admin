import mongoose, { Schema, type Model } from 'mongoose';
import type { StudentLevelProgressPayload } from '@/shared/contracts';

export interface StudentLevelProgressDoc
  extends Omit<StudentLevelProgressPayload, 'lastPlayedAt'> {
  lastPlayedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StudentLevelProgressSchema = new Schema<StudentLevelProgressDoc>(
  {
    deviceUserId: { type: String, required: true, index: true },
    studentName: { type: String, default: '' },
    standard: { type: Number, min: 1, max: 10 },
    gameType: {
      type: String,
      required: true,
      enum: ['ADD', 'SUB', 'MUL', 'DIV', 'SQUARE', 'SQRT', 'BODMAS', 'MIXED'],
      index: true,
    },
    level: { type: Number, required: true, min: 1, max: 100 },
    completed: { type: Boolean, default: false },
    attemptsCount: { type: Number, default: 1, min: 1 },
    questionsAttempted: { type: Number, default: 0, min: 0 },
    correctCount: { type: Number, default: 0, min: 0 },
    wrongCount: { type: Number, default: 0, min: 0 },
    notGivenCount: { type: Number, default: 0, min: 0 },
    accuracyPct: { type: Number, default: 0, min: 0, max: 100 },
    bestAccuracyPct: { type: Number, default: 0, min: 0, max: 100 },
    starsEarned: { type: Number, enum: [0, 1, 1.5, 2, 2.5, 3], default: 0 },
    bestStars: { type: Number, enum: [0, 1, 1.5, 2, 2.5, 3], default: 0 },
    marksEarned: { type: Number, default: 0, min: 0 },
    lastPlayedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'student_level_progress' }
);

StudentLevelProgressSchema.index({ deviceUserId: 1, gameType: 1, level: 1 }, { unique: true });

export const StudentLevelProgress: Model<StudentLevelProgressDoc> =
  mongoose.models.StudentLevelProgress ||
  mongoose.model<StudentLevelProgressDoc>(
    'StudentLevelProgress',
    StudentLevelProgressSchema,
    'student_level_progress'
  );
