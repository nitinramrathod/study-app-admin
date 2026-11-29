import { NextResponse, type NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { LeaderboardUser } from '@/models/LeaderboardUser';

export async function GET(request: NextRequest) {
  try {
    const std = request.nextUrl.searchParams.get('standard');
    const filter: Record<string, unknown> = {};
    if (std && std !== 'all') {
      filter.standard = Number(std);
    }

    await connectToDatabase();
    const students = await LeaderboardUser.find(filter)
      .sort({ totalMarks: -1, studyPoints: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ ok: true, students });
  } catch (err) {
    console.error('GET /api/admin/leaderboard error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
