import { Suspense } from 'react';
import { redirect } from 'next/navigation';

async function RedirectInner({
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
  return null;
}

export default function LegacyMathLevelsRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ gameType?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <RedirectInner searchParams={searchParams} />
    </Suspense>
  );
}
