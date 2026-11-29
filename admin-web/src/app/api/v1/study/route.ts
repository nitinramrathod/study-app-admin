import { NextResponse, type NextRequest } from 'next/server';
import type { StandardNumber, StudySyncResponse } from '../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { ExtraStudyLesson } from '@/models/ExtraStudyLesson';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const stdParam = Number(searchParams.get('standard') || '5');
    const sinceParam = Number(searchParams.get('sinceVersion') ?? searchParams.get('maxVersion') ?? '0');

    if (!Number.isInteger(stdParam) || stdParam < 1 || stdParam > 10) {
      return NextResponse.json({ ok: false, error: 'Invalid standard (1-10)' }, { status: 400 });
    }

    const standard = stdParam as StandardNumber;
    const sinceVersion = Number.isFinite(sinceParam) ? sinceParam : 0;

    await connectToDatabase();
    const lessons = await ExtraStudyLesson.find({
      standard,
      isPublished: true,
      version: { $gt: sinceVersion },
    })
      .sort({ chapterNumber: 1 })
      .lean();

    const latestVersion = lessons.reduce((max, l) => Math.max(max, l.version), sinceVersion);

    const response: StudySyncResponse = {
      ok: true,
      standard,
      latestVersion,
      lessons: lessons.map((l) => ({
        slug: l.slug,
        standard: l.standard,
        chapterNumber: l.chapterNumber,
        title: l.title,
        summary: l.summary,
        sections: l.sections,
        solvedExamples: l.solvedExamples,
        quickCheck: l.quickCheck,
        studyPointsReward: l.studyPointsReward,
        youtubeUrl: l.youtubeUrl || '',
        source: 'CLOUD_OTA',
        isPublished: l.isPublished,
        version: l.version,
      })),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('GET /api/v1/study error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
