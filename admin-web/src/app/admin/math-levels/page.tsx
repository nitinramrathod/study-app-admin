import { redirect } from 'next/navigation';

export default async function LegacyMathLevelsRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ gameType?: string }>;
}) {
  const { gameType } = await searchParams;
  redirect(
    gameType
      ? `/admin/math/levels?gameType=${encodeURIComponent(gameType)}`
      : '/admin/math/levels'
  );
}
