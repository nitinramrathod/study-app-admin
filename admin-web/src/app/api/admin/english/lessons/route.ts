import { NextResponse, type NextRequest } from 'next/server';
import type { EnglishLessonPayload } from '../../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { EnglishLesson } from '@/models/EnglishLesson';

export async function GET(request: NextRequest) {
  try {
    const std = request.nextUrl.searchParams.get('standard');
    const filter: Record<string, unknown> = {};
    if (std && std !== 'all') filter.standard = Number(std);
    await connectToDatabase();
    const lessons = await EnglishLesson.find(filter).sort({ standard: 1, chapterNumber: 1 }).lean();
    return NextResponse.json({ ok: true, lessons });
  } catch (err) {
    console.error('GET /api/admin/english/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EnglishLessonPayload;
    if (!body.slug || !body.standard || !body.title?.en || !body.title?.hi) {
      return NextResponse.json({ ok: false, error: 'Missing required fields' }, { status: 400 });
    }
    await connectToDatabase();
    const existing = await EnglishLesson.findOne({ slug: body.slug });
    const nextVersion = existing ? existing.version + 1 : 1;
    const saved = await EnglishLesson.findOneAndUpdate(
      { slug: body.slug },
      {
        $set: {
          standard: body.standard,
          chapterNumber: body.chapterNumber || 1,
          title: body.title,
          summary: body.summary,
          theoryPoints: body.theoryPoints || [],
          examples: body.examples || [],
          basicQuestions: body.basicQuestions || [],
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
    console.error('POST /api/admin/english/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save lesson' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { slug?: string; isPublished?: boolean };
    if (!body.slug || typeof body.isPublished !== 'boolean') {
      return NextResponse.json({ ok: false, error: 'Missing slug or isPublished' }, { status: 400 });
    }
    await connectToDatabase();
    const updated = await EnglishLesson.findOneAndUpdate(
      { slug: body.slug },
      { $set: { isPublished: body.isPublished }, $inc: { version: 1 } },
      { new: true }
    ).lean();
    if (!updated) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, lesson: updated });
  } catch (err) {
    console.error('PATCH /api/admin/english/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get('slug');
    if (!slug) return NextResponse.json({ ok: false, error: 'Missing slug' }, { status: 400 });
    await connectToDatabase();
    await EnglishLesson.deleteOne({ slug });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/english/lessons error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
