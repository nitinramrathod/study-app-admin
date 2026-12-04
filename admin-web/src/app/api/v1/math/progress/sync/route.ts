import { NextResponse, type NextRequest } from 'next/server';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type StarRating,
  type StudentLevelProgressPayload,
} from '@/shared/contracts';
import { calculateLevelStars } from '@/shared/mathLevelPresets';
import { connectToDatabase } from '@/lib/mongodb';
import { StudentLevelProgress } from '@/models/StudentLevelProgress';

export async function GET(request: NextRequest) {
  try {
    const deviceUserId = request.nextUrl.searchParams.get('deviceUserId')?.trim();
    if (!deviceUserId) {
      return NextResponse.json({ ok: false, error: 'Missing deviceUserId' }, { status: 400 });
    }

    await connectToDatabase();
    const records = await StudentLevelProgress.find({ deviceUserId })
      .sort({ gameType: 1, level: 1 })
      .lean();

    return NextResponse.json({
      ok: true,
      records,
    });
  } catch (err) {
    console.error('GET /api/v1/math/progress/sync error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as
      | StudentLevelProgressPayload
      | { items?: StudentLevelProgressPayload[] };

    const rawItems = Array.isArray((body as { items?: StudentLevelProgressPayload[] }).items)
      ? (body as { items: StudentLevelProgressPayload[] }).items
      : [body as StudentLevelProgressPayload];

    if (rawItems.length === 0) {
      return NextResponse.json({ ok: false, error: 'Empty progress payload' }, { status: 400 });
    }

    await connectToDatabase();

    let syncedCount = 0;
    for (const item of rawItems) {
      if (
        !item?.deviceUserId ||
        !MATH_GAME_TYPES.includes(item.gameType as MathGameType) ||
        typeof item.level !== 'number' ||
        item.level < 1 ||
        item.level > 100
      ) {
        continue;
      }

      const accuracyPct = Math.max(0, Math.min(100, Math.round(Number(item.accuracyPct) || 0)));
      const starCalc = calculateLevelStars(accuracyPct);
      const starsEarned: 0 | StarRating =
        item.starsEarned && [0, 1, 1.5, 2, 2.5, 3].includes(item.starsEarned)
          ? item.starsEarned
          : starCalc.starsEarned;
      const completed = Boolean(item.completed || starCalc.completed);

      const existing = await StudentLevelProgress.findOne({
        deviceUserId: item.deviceUserId,
        gameType: item.gameType,
        level: item.level,
      }).lean();

      const bestAccuracyPct = Math.max(existing?.bestAccuracyPct ?? 0, accuracyPct);
      const bestStars = Math.max(existing?.bestStars ?? 0, starsEarned) as 0 | StarRating;
      const attemptsCount = Math.max((existing?.attemptsCount ?? 0) + 1, item.attemptsCount ?? 1);

      await StudentLevelProgress.findOneAndUpdate(
        {
          deviceUserId: item.deviceUserId,
          gameType: item.gameType,
          level: item.level,
        },
        {
          $set: {
            studentName: item.studentName || existing?.studentName || 'Student',
            standard: item.standard,
            completed: Boolean(existing?.completed || completed),
            attemptsCount,
            questionsAttempted: Math.max(0, Number(item.questionsAttempted) || 0),
            correctCount: Math.max(0, Number(item.correctCount) || 0),
            wrongCount: Math.max(0, Number(item.wrongCount) || 0),
            notGivenCount: Math.max(0, Number(item.notGivenCount) || 0),
            accuracyPct,
            bestAccuracyPct,
            starsEarned,
            bestStars,
            marksEarned: Math.max(0, Number(item.marksEarned) || 0),
            lastPlayedAt: item.lastPlayedAt ? new Date(item.lastPlayedAt) : new Date(),
          },
        },
        { upsert: true, new: true }
      );
      syncedCount += 1;
    }

    return NextResponse.json({
      ok: true,
      syncedCount,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('POST /api/v1/math/progress/sync error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
