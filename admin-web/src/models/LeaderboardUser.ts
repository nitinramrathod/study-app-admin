import mongoose, { Schema, type Model } from 'mongoose';
import type { ScoreSyncPayload } from '../../../shared/contracts';

export interface LeaderboardUserDoc extends ScoreSyncPayload {
  createdAt: Date;
  updatedAt: Date;
}

const LeaderboardUserSchema = new Schema<LeaderboardUserDoc>(
  {
    deviceUserId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    avatar: { type: String, default: 'owl' },
    standard: { type: Number, required: true, min: 1, max: 10, index: true },
    totalMarks: { type: Number, default: 0 },
    studyPoints: { type: Number, default: 0 },
    gamesPlayed: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'student_profiles' }
);

export const LeaderboardUser: Model<LeaderboardUserDoc> =
  mongoose.models.LeaderboardUser ||
  mongoose.model<LeaderboardUserDoc>('LeaderboardUser', LeaderboardUserSchema, 'student_profiles');
