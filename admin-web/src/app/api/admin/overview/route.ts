import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AdminUser } from '@/models/AdminUser';
import { EnglishGameItem } from '@/models/EnglishGameItem';
import { EnglishLesson } from '@/models/EnglishLesson';
import { ExtraStudyLesson } from '@/models/ExtraStudyLesson';
import { LeaderboardUser } from '@/models/LeaderboardUser';
import { VocabularyWord } from '@/models/VocabularyWord';

export async function GET() {
  try {
    await connectToDatabase();

    const [
      mathLessonsTotal,
      mathLessonsPublished,
      englishLessonsTotal,
      englishLessonsPublished,
      vocabularyTotal,
      vocabularyPublished,
      englishGamesTotal,
      englishGamesPublished,
      studentsCount,
      adminUsersCount,
      gameBreakdownAgg,
      studentStatsAgg,
      mathStdAgg,
      englishStdAgg,
      recentStudents,
      topStudents,
      recentMathLessons,
      recentEnglishLessons,
      recentVocabulary,
    ] = await Promise.all([
      ExtraStudyLesson.countDocuments(),
      ExtraStudyLesson.countDocuments({ isPublished: true }),
      EnglishLesson.countDocuments(),
      EnglishLesson.countDocuments({ isPublished: true }),
      VocabularyWord.countDocuments(),
      VocabularyWord.countDocuments({ isPublished: true }),
      EnglishGameItem.countDocuments(),
      EnglishGameItem.countDocuments({ isPublished: true }),
      LeaderboardUser.countDocuments(),
      AdminUser.countDocuments(),
      EnglishGameItem.aggregate<{ _id: string; total: number; published: number }>([
        {
          $group: {
            _id: '$gameType',
            total: { $sum: 1 },
            published: { $sum: { $cond: [{ $eq: ['$isPublished', true] }, 1, 0] } },
          },
        },
      ]),
      LeaderboardUser.aggregate<{
        _id: null;
        totalMarks: number;
        totalStudyPoints: number;
        totalGamesPlayed: number;
      }>([
        {
          $group: {
            _id: null,
            totalMarks: { $sum: '$totalMarks' },
            totalStudyPoints: { $sum: '$studyPoints' },
            totalGamesPlayed: { $sum: '$gamesPlayed' },
          },
        },
      ]),
      ExtraStudyLesson.aggregate<{ _id: number; count: number }>([
        { $group: { _id: '$standard', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      EnglishLesson.aggregate<{ _id: number; count: number }>([
        { $group: { _id: '$standard', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      LeaderboardUser.find().sort({ updatedAt: -1 }).limit(6).lean(),
      LeaderboardUser.find().sort({ totalMarks: -1 }).limit(5).lean(),
      ExtraStudyLesson.find()
        .sort({ updatedAt: -1 })
        .limit(4)
        .select('slug standard chapterNumber title.en isPublished updatedAt')
        .lean(),
      EnglishLesson.find()
        .sort({ updatedAt: -1 })
        .limit(4)
        .select('slug standard chapterNumber title.en isPublished updatedAt')
        .lean(),
      VocabularyWord.find()
        .sort({ updatedAt: -1 })
        .limit(4)
        .select('slug standard word partOfSpeech hindiMeaning isPublished updatedAt')
        .lean(),
    ]);

    const gameTypes = ['MISSING_WORD', 'SPELLING_MASTER', 'MEANING_MATCH', 'IMAGE_GUESS'] as const;
    const gameBreakdown = gameTypes.map((type) => {
      const hit = gameBreakdownAgg.find((g) => g._id === type);
      return {
        gameType: type,
        total: hit?.total ?? 0,
        published: hit?.published ?? 0,
      };
    });

    const standardCoverage = Array.from({ length: 10 }, (_, idx) => {
      const std = idx + 1;
      const mathCount = mathStdAgg.find((s) => s._id === std)?.count ?? 0;
      const englishCount = englishStdAgg.find((s) => s._id === std)?.count ?? 0;
      return { standard: std, mathCount, englishCount };
    });

    const studentAggregate = studentStatsAgg[0] ?? {
      totalMarks: 0,
      totalStudyPoints: 0,
      totalGamesPlayed: 0,
    };

    return NextResponse.json({
      ok: true,
      counts: {
        mathLessons: mathLessonsTotal,
        englishLessons: englishLessonsTotal,
        vocabulary: vocabularyTotal,
        englishGames: englishGamesTotal,
        students: studentsCount,
        adminUsers: adminUsersCount,
      },
      published: {
        mathLessons: mathLessonsPublished,
        englishLessons: englishLessonsPublished,
        vocabulary: vocabularyPublished,
        englishGames: englishGamesPublished,
      },
      studentSummary: {
        totalMarks: studentAggregate.totalMarks,
        totalStudyPoints: studentAggregate.totalStudyPoints,
        totalGamesPlayed: studentAggregate.totalGamesPlayed,
      },
      gameBreakdown,
      standardCoverage,
      recentStudents,
      topStudents,
      recentContent: {
        mathLessons: recentMathLessons,
        englishLessons: recentEnglishLessons,
        vocabulary: recentVocabulary,
      },
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
