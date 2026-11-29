import { NextResponse, type NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ExtraStudyLesson } from '@/models/ExtraStudyLesson';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = (await request.json()) as { isPublished?: boolean };

    await connectToDatabase();
    const updated = await ExtraStudyLesson.findOneAndUpdate(
      { slug },
      {
        $set: { isPublished: Boolean(body.isPublished) },
        $inc: { version: 1 },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ ok: false, error: 'Lesson not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, lesson: updated });
  } catch (err) {
    console.error('PATCH /api/admin/lessons/[slug] error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await connectToDatabase();
    await ExtraStudyLesson.deleteOne({ slug });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/lessons/[slug] error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
