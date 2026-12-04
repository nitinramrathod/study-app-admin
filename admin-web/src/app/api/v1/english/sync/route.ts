import { NextResponse, type NextRequest } from 'next/server';
import type { EnglishSyncResponse, StandardNumber } from '../../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { EnglishGameItem } from '@/models/EnglishGameItem';
import { EnglishLesson } from '@/models/EnglishLesson';
import { VocabularyWord } from '@/models/VocabularyWord';

export async function GET(request: NextRequest) {
  try {
    const stdParam = Number(request.nextUrl.searchParams.get('standard') || '5');
    if (!Number.isInteger(stdParam) || stdParam < 1 || stdParam > 10) {
      return NextResponse.json({ ok: false, error: 'Invalid standard (1-10)' }, { status: 400 });
    }
    const standard = stdParam as StandardNumber;

    await connectToDatabase();
    const [lessons, vocabulary, gameQuestions] = await Promise.all([
      EnglishLesson.find({ standard, isPublished: { $ne: false } }).sort({ chapterNumber: 1 }).lean(),
      VocabularyWord.find({ isPublished: { $ne: false } }).sort({ standard: 1, word: 1 }).lean(),
      EnglishGameItem.find({ isPublished: { $ne: false } }).sort({ standard: 1, level: 1, id: 1 }).lean(),
    ]);

    const response: EnglishSyncResponse = {
      ok: true,
      standard,
      lessons: lessons.map((l) => ({
        slug: l.slug,
        standard: l.standard,
        chapterNumber: l.chapterNumber,
        title: l.title,
        summary: l.summary,
        theoryPoints: l.theoryPoints,
        examples: l.examples,
        basicQuestions: l.basicQuestions,
        studyPointsReward: l.studyPointsReward,
        youtubeUrl: l.youtubeUrl || '',
        source: 'CLOUD_OTA',
        isPublished: l.isPublished,
        version: l.version,
      })),
      vocabulary: vocabulary.map((v) => ({
        slug: v.slug,
        standard: v.standard,
        word: v.word,
        partOfSpeech: v.partOfSpeech,
        pronunciation: v.pronunciation,
        hindiMeaning: v.hindiMeaning,
        examples: v.examples,
        source: 'CLOUD_OTA',
        isPublished: v.isPublished,
        version: v.version,
      })),
      gameQuestions: gameQuestions.map((g) => ({
        id: g.id,
        standard: g.standard,
        level: g.level,
        gameType: g.gameType,
        prompt: g.prompt,
        questionText: g.questionText,
        imageEmoji: g.imageEmoji || undefined,
        description: g.description?.en ? g.description : undefined,
        hint: g.hint,
        options: g.options,
        correctAnswer: g.correctAnswer,
        explanation: g.explanation,
        source: 'CLOUD_OTA',
        version: g.version,
      })),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('GET /api/v1/english/sync error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
