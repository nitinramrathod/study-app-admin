import { NextResponse, type NextRequest } from 'next/server';
import type { ScoreSyncPayload, ScoreSyncResponse } from '../../../../../../../shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import { LeaderboardUser } from '@/models/LeaderboardUser';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<ScoreSyncPayload>;

    if (
      !body.deviceUserId ||
      !body.name ||
      typeof body.standard !== 'number' ||
      body.standard < 1 ||
      body.standard > 10
    ) {
      return NextResponse.json({ ok: false, error: 'Invalid score sync payload' }, { status: 400 });
    }

    await connectToDatabase();

    const updated = await LeaderboardUser.findOneAndUpdate(
      { deviceUserId: body.deviceUserId },
      {
        $set: {
          name: body.name.trim(),
          avatar: body.avatar || 'owl',
          standard: body.standard,
          totalMarks: Math.max(0, Number(body.totalMarks) || 0),
          studyPoints: Math.max(0, Number(body.studyPoints) || 0),
          gamesPlayed: Math.max(0, Number(body.gamesPlayed) || 0),
        },
      },
      { upsert: true, new: true }
    ).lean();

    const [higherCount, totalInStandard] = await Promise.all([
      LeaderboardUser.countDocuments({
        standard: body.standard,
        totalMarks: { $gt: updated.totalMarks },
      }),
      LeaderboardUser.countDocuments({ standard: body.standard }),
    ]);

    const response: ScoreSyncResponse = {
      ok: true,
      rank: higherCount + 1,
      totalInStandard,
      syncedAt: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('POST /api/v1/scores/sync error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
