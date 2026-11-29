import mongoose, { Schema, type Model } from 'mongoose';
import type { VocabularyWordPayload } from '../../../shared/contracts';

export interface VocabularyWordDoc extends Omit<VocabularyWordPayload, 'source'> {
  createdAt: Date;
  updatedAt: Date;
}

const VocabularyWordSchema = new Schema<VocabularyWordDoc>(
  {
    slug: { type: String, required: true, unique: true },
    standard: { type: Number, required: true, min: 1, max: 10, index: true },
    word: { type: String, required: true },
    partOfSpeech: { type: String, required: true },
    pronunciation: { type: String, default: '' },
    hindiMeaning: { type: String, required: true },
    examples: [
      {
        en: { type: String, required: true },
        hi: { type: String, required: true },
      },
    ],
    isPublished: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true, collection: 'english_vocabulary' }
);

export const VocabularyWord: Model<VocabularyWordDoc> =
  mongoose.models.VocabularyWord ||
  mongoose.model<VocabularyWordDoc>('VocabularyWord', VocabularyWordSchema, 'english_vocabulary');
