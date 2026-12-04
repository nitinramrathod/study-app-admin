import { NextResponse, type NextRequest } from 'next/server';
import {
  MATH_GAME_TYPES,
  type MathGameType,
  type MathLevelConfigPayload,
} from '@/shared/contracts';
import { connectToDatabase } from '@/lib/mongodb';
import {
  ensureMathLevelConfigsSeeded,
  resetMathLevelConfigsToDefaults,
  serializeMathLevelConfig,
} from '@/lib/mathLevelSeed';
import { MathLevelConfig } from '@/models/MathLevelConfig';
import { StudentLevelProgress } from '@/models/StudentLevelProgress';

export async function GET(request: NextRequest) {
  try {
    const gameTypeParam = request.nextUrl.searchParams.get('gameType');
    const filter: Record<string, unknown> = {};
    if (gameTypeParam && gameTypeParam !== 'ALL') {
      if (!MATH_GAME_TYPES.includes(gameTypeParam as MathGameType)) {
        return NextResponse.json({ ok: false, error: 'Invalid gameType' }, { status: 400 });
      }
      filter.gameType = gameTypeParam;
    }

    await connectToDatabase();
    await ensureMathLevelConfigsSeeded();

    const [docs, progressStats, recentProgress] = await Promise.all([
      MathLevelConfig.find(filter).sort({ gameType: 1, startLevel: 1, endLevel: 1 }).lean(),
      StudentLevelProgress.aggregate<{
        _id: string;
        completions: number;
        totalStars: number;
        avgAccuracy: number;
        students: string[];
      }>([
        {
          $group: {
            _id: '$gameType',
            completions: { $sum: { $cond: ['$completed', 1, 0] } },
            totalStars: { $sum: '$bestStars' },
            avgAccuracy: { $avg: '$bestAccuracyPct' },
            students: { $addToSet: '$deviceUserId' },
          },
        },
      ]),
      StudentLevelProgress.find(
        gameTypeParam && gameTypeParam !== 'ALL'
          ? { gameType: gameTypeParam as MathGameType }
          : {}
      )
        .sort({ lastPlayedAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const configs = docs.map((d) => serializeMathLevelConfig(d));
    const statsByGame = MATH_GAME_TYPES.map((gt) => {
      const hit = progressStats.find((p) => p._id === gt);
      return {
        gameType: gt,
        completions: hit?.completions ?? 0,
        totalStars: Number((hit?.totalStars ?? 0).toFixed(1)),
        avgAccuracy: Math.round(hit?.avgAccuracy ?? 0),
        uniqueStudents: hit?.students?.length ?? 0,
      };
    });

    return NextResponse.json({
      ok: true,
      configs,
      statsByGame,
      recentProgress,
    });
  } catch (err) {
    console.error('GET /api/admin/math-levels error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<MathLevelConfigPayload>;

    if (!body.gameType || !MATH_GAME_TYPES.includes(body.gameType)) {
      return NextResponse.json({ ok: false, error: 'Valid gameType is required' }, { status: 400 });
    }

    const startLevel = Math.max(1, Math.min(100, Math.round(Number(body.startLevel) || 1)));
    const endLevel = Math.max(startLevel, Math.min(100, Math.round(Number(body.endLevel) || startLevel)));
    const label = (body.label || '').trim() || `Levels ${startLevel}–${endLevel}`;
    const operand1Digits = Math.max(1, Math.min(5, Math.round(Number(body.operand1Digits) || 1)));
    const operand2Digits = Math.max(1, Math.min(5, Math.round(Number(body.operand2Digits) || 1)));
    const allowDecimals = Boolean(body.allowDecimals);
    const decimalPlaces = (allowDecimals
      ? Math.max(1, Math.min(2, Math.round(Number(body.decimalPlaces) || 1)))
      : 0) as 0 | 1 | 2;
    const questionsPerLevel = Math.max(1, Math.min(50, Math.round(Number(body.questionsPerLevel) || 10)));
    const timeLimitSeconds = Math.max(5, Math.min(120, Math.round(Number(body.timeLimitSeconds) || 20)));
    const passAccuracyPct = Math.max(10, Math.min(100, Math.round(Number(body.passAccuracyPct) || 40)));

    await connectToDatabase();

    const id =
      (body.id || '').trim() ||
      `${body.gameType.toLowerCase()}_${String(startLevel).padStart(3, '0')}_${String(
        endLevel
      ).padStart(3, '0')}_${Date.now().toString(36)}`;

    const existing = await MathLevelConfig.findOne({ id }).lean();
    const nextVersion = existing ? (existing.version || 1) + 1 : Math.max(1, Number(body.version) || 1);

    const saved = await MathLevelConfig.findOneAndUpdate(
      { id },
      {
        $set: {
          gameType: body.gameType,
          startLevel,
          endLevel,
          label,
          description: (body.description || '').trim(),
          operand1Digits,
          operand2Digits,
          operand1Min:
            typeof body.operand1Min === 'number' && Number.isFinite(body.operand1Min)
              ? body.operand1Min
              : undefined,
          operand1Max:
            typeof body.operand1Max === 'number' && Number.isFinite(body.operand1Max)
              ? body.operand1Max
              : undefined,
          operand2Min:
            typeof body.operand2Min === 'number' && Number.isFinite(body.operand2Min)
              ? body.operand2Min
              : undefined,
          operand2Max:
            typeof body.operand2Max === 'number' && Number.isFinite(body.operand2Max)
              ? body.operand2Max
              : undefined,
          allowDecimals,
          decimalPlaces,
          pattern: body.pattern || 'STANDARD',
          allowCarry: body.allowCarry ?? true,
          requireCarry: body.requireCarry ?? false,
          allowBorrow: body.allowBorrow ?? true,
          requireBorrow: body.requireBorrow ?? false,
          allowNegative: body.allowNegative ?? false,
          allowMissingOperand: body.allowMissingOperand ?? false,
          exactDivisionOnly: body.exactDivisionOnly ?? true,
          perfectSquareOnly: body.perfectSquareOnly ?? true,
          includeBrackets: body.includeBrackets ?? false,
          termCount: Math.max(1, Math.min(5, Math.round(Number(body.termCount) || 2))),
          questionsPerLevel,
          timeLimitSeconds,
          passAccuracyPct,
          isPublished: body.isPublished !== false,
          version: nextVersion,
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      ok: true,
      config: serializeMathLevelConfig(saved),
    });
  } catch (err) {
    console.error('POST /api/admin/math-levels error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save level config' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: string;
      isPublished?: boolean;
      action?: 'RESET_DEFAULTS';
      gameType?: MathGameType;
    };

    await connectToDatabase();

    if (body.action === 'RESET_DEFAULTS') {
      const inserted = await resetMathLevelConfigsToDefaults(body.gameType);
      return NextResponse.json({ ok: true, resetCount: inserted });
    }

    if (!body.id || typeof body.isPublished !== 'boolean') {
      return NextResponse.json({ ok: false, error: 'Missing id or isPublished' }, { status: 400 });
    }

    const updated = await MathLevelConfig.findOneAndUpdate(
      { id: body.id },
      { $set: { isPublished: body.isPublished }, $inc: { version: 1 } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ ok: false, error: 'Level config not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, config: serializeMathLevelConfig(updated) });
  } catch (err) {
    console.error('PATCH /api/admin/math-levels error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: 'Missing id query param' }, { status: 400 });
    }

    await connectToDatabase();
    const res = await MathLevelConfig.deleteOne({ id });
    return NextResponse.json({ ok: true, deletedCount: res.deletedCount });
  } catch (err) {
    console.error('DELETE /api/admin/math-levels error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
