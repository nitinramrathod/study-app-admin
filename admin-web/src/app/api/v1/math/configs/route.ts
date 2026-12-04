import { NextResponse, type NextRequest } from 'next/server';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type MathLevelConfigsSyncResponse,
} from '@/shared/contracts';
import { DEFAULT_TOTAL_LEVELS_PER_GAME } from '@/shared/mathLevelPresets';
import { connectToDatabase } from '@/lib/mongodb';
import {
  ensureMathLevelConfigsSeeded,
  serializeMathLevelConfig,
} from '@/lib/mathLevelSeed';
import { MathLevelConfig } from '@/models/MathLevelConfig';

export async function GET(request: NextRequest) {
  try {
    const gameTypeParam = request.nextUrl.searchParams.get('gameType');
    const filter: Record<string, unknown> = { isPublished: { $ne: false } };

    if (gameTypeParam && gameTypeParam !== 'ALL') {
      if (!MATH_GAME_TYPES.includes(gameTypeParam as MathGameType)) {
        return NextResponse.json({ ok: false, error: 'Invalid gameType' }, { status: 400 });
      }
      filter.gameType = gameTypeParam;
    }

    await connectToDatabase();
    await ensureMathLevelConfigsSeeded();

    const docs = await MathLevelConfig.find(filter)
      .sort({ gameType: 1, startLevel: 1, endLevel: 1 })
      .lean();

    const configs = docs.map((d) => serializeMathLevelConfig(d));
    const latestVersion = configs.reduce((max, c) => Math.max(max, c.version || 1), 1);

    const response: MathLevelConfigsSyncResponse = {
      ok: true,
      totalLevelsPerGame: DEFAULT_TOTAL_LEVELS_PER_GAME,
      latestVersion,
      configs,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error('GET /api/v1/math/configs error:', err);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
