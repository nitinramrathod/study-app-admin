import { NextResponse, type NextRequest } from 'next/server';
import type { EnglishGameQuestionPayload } from '../../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { EnglishGameItem } from '@/models/EnglishGameItem';

export async function GET(request: NextRequest) {
  try {
    const std = request.nextUrl.searchParams.get('standard');
    const filter: Record<string, unknown> = {};
    if (std && std !== 'all') filter.standard = Number(std);
    await connectToDatabase();
    const items = await EnglishGameItem.find(filter).sort({ standard: 1, level: 1 }).lean();
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    console.error('GET /api/admin/english/games error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EnglishGameQuestionPayload;
    if (!body.id || !body.standard || !body.gameType || !body.questionText || !body.correctAnswer) {
      return NextResponse.json({ ok: false, error: 'Missing required game fields' }, { status: 400 });
    }
    await connectToDatabase();
    const saved = await EnglishGameItem.findOneAndUpdate(
      { id: body.id },
      {
        $set: {
          standard: body.standard,
          level: body.level || 1,
          gameType: body.gameType,
          prompt: body.prompt || { en: 'Answer:', hi: 'उत्तर दें:' },
          questionText: body.questionText,
          imageEmoji: body.imageEmoji || '',
          description: body.description || { en: '', hi: '' },
          hint: body.hint,
          options: body.options || [],
          correctAnswer: body.correctAnswer,
          explanation: body.explanation || { en: '', hi: '' },
          isPublished: body.isPublished ?? true,
          version: (body.version || 0) + 1,
        },
      },
      { upsert: true, new: true }
    ).lean();
    return NextResponse.json({ ok: true, item: saved });
  } catch (err) {
    console.error('POST /api/admin/english/games error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save game question' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: string; isPublished?: boolean };
    if (!body.id || typeof body.isPublished !== 'boolean') {
      return NextResponse.json({ ok: false, error: 'Missing id or isPublished' }, { status: 400 });
    }
    await connectToDatabase();
    const updated = await EnglishGameItem.findOneAndUpdate(
      { id: body.id },
      { $set: { isPublished: body.isPublished }, $inc: { version: 1 } },
      { new: true }
    ).lean();
    if (!updated) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, item: updated });
  } catch (err) {
    console.error('PATCH /api/admin/english/games error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ ok: false, error: 'Missing id' }, { status: 400 });
    await connectToDatabase();
    await EnglishGameItem.deleteOne({ id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/english/games error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
