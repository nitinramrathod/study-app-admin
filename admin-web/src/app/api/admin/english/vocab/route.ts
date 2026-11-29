import { NextResponse, type NextRequest } from 'next/server';
import type { VocabularyWordPayload } from '../../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { VocabularyWord } from '@/models/VocabularyWord';

export async function GET(request: NextRequest) {
  try {
    const std = request.nextUrl.searchParams.get('standard');
    const filter: Record<string, unknown> = {};
    if (std && std !== 'all') filter.standard = Number(std);
    await connectToDatabase();
    const words = await VocabularyWord.find(filter).sort({ standard: 1, word: 1 }).lean();
    return NextResponse.json({ ok: true, words });
  } catch (err) {
    console.error('GET /api/admin/english/vocab error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as VocabularyWordPayload;
    if (
      !body.slug ||
      !body.standard ||
      !body.word ||
      !body.hindiMeaning ||
      !Array.isArray(body.examples) ||
      body.examples.length < 5
    ) {
      return NextResponse.json(
        { ok: false, error: 'Word, Hindi meaning, and 5 examples are required' },
        { status: 400 }
      );
    }
    await connectToDatabase();
    const existing = await VocabularyWord.findOne({ slug: body.slug });
    const nextVersion = existing ? existing.version + 1 : 1;
    const saved = await VocabularyWord.findOneAndUpdate(
      { slug: body.slug },
      {
        $set: {
          standard: body.standard,
          word: body.word.trim(),
          partOfSpeech: body.partOfSpeech || 'Noun',
          pronunciation: body.pronunciation || '',
          hindiMeaning: body.hindiMeaning.trim(),
          examples: body.examples.slice(0, 5),
          isPublished: body.isPublished ?? true,
          version: nextVersion,
        },
      },
      { upsert: true, new: true }
    ).lean();
    return NextResponse.json({ ok: true, word: saved });
  } catch (err) {
    console.error('POST /api/admin/english/vocab error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save word' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { slug?: string; isPublished?: boolean };
    if (!body.slug || typeof body.isPublished !== 'boolean') {
      return NextResponse.json({ ok: false, error: 'Missing slug or isPublished' }, { status: 400 });
    }
    await connectToDatabase();
    const updated = await VocabularyWord.findOneAndUpdate(
      { slug: body.slug },
      { $set: { isPublished: body.isPublished }, $inc: { version: 1 } },
      { new: true }
    ).lean();
    if (!updated) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, word: updated });
  } catch (err) {
    console.error('PATCH /api/admin/english/vocab error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get('slug');
    if (!slug) return NextResponse.json({ ok: false, error: 'Missing slug' }, { status: 400 });
    await connectToDatabase();
    await VocabularyWord.deleteOne({ slug });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/english/vocab error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
