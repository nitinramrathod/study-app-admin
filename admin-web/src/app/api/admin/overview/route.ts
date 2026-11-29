import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { EnglishGameItem } from '@/models/EnglishGameItem';
import { EnglishLesson } from '@/models/EnglishLesson';
import { ExtraStudyLesson } from '@/models/ExtraStudyLesson';
import { LeaderboardUser } from '@/models/LeaderboardUser';
import { VocabularyWord } from '@/models/VocabularyWord';

export async function GET() {
  try {
    await connectToDatabase();
    const [
      mathLessonsCount,
      englishLessonsCount,
      vocabularyCount,
      englishGamesCount,
      studentsCount,
      recentStudents,
    ] = await Promise.all([
      ExtraStudyLesson.countDocuments(),
      EnglishLesson.countDocuments(),
      VocabularyWord.countDocuments(),
      EnglishGameItem.countDocuments(),
      LeaderboardUser.countDocuments(),
      LeaderboardUser.find().sort({ updatedAt: -1 }).limit(6).lean(),
    ]);

    return NextResponse.json({
      ok: true,
      counts: {
        mathLessons: mathLessonsCount,
        englishLessons: englishLessonsCount,
        vocabulary: vocabularyCount,
        englishGames: englishGamesCount,
        students: studentsCount,
      },
      recentStudents,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
