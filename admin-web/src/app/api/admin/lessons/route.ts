import { NextResponse, type NextRequest } from 'next/server';
import type { StudyLessonPayload } from '../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { ExtraStudyLesson } from '@/models/ExtraStudyLesson';

export async function GET(request: NextRequest) {
  try {
    const std = request.nextUrl.searchParams.get('standard');
    const filter: Record<string, unknown> = {};
    if (std && std !== 'all') {
      filter.standard = Number(std);
    }

    await connectToDatabase();
    const lessons = await ExtraStudyLesson.find(filter)
      .sort({ standard: 1, chapterNumber: 1, updatedAt: -1 })
      .lean();

    return NextResponse.json({ ok: true, lessons });
  } catch (err) {
    console.error('GET /api/admin/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as StudyLessonPayload;
    if (!body.slug || !body.standard || !body.title?.en || !body.title?.hi) {
      return NextResponse.json({ ok: false, error: 'Missing required lesson fields' }, { status: 400 });
    }

    await connectToDatabase();
    const existing = await ExtraStudyLesson.findOne({ slug: body.slug });
    const nextVersion = existing ? existing.version + 1 : Math.max(1, body.version || 1);

    const saved = await ExtraStudyLesson.findOneAndUpdate(
      { slug: body.slug },
      {
        $set: {
          standard: body.standard,
          chapterNumber: body.chapterNumber || 1,
          title: body.title,
          summary: body.summary,
          sections: body.sections || [],
          solvedExamples: body.solvedExamples || [],
          quickCheck: body.quickCheck || [],
          studyPointsReward: body.studyPointsReward ?? 10,
          youtubeUrl: body.youtubeUrl?.trim() || '',
          isPublished: body.isPublished ?? true,
          version: nextVersion,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({ ok: true, lesson: saved });
  } catch (err) {
    console.error('POST /api/admin/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save lesson' }, { status: 500 });
  }
}
