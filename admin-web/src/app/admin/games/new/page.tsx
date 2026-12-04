import { Suspense } from 'react';
import { redirect } from 'next/navigation';

async function RedirectInner({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  redirect(id ? `/admin/english/games/new?id=${encodeURIComponent(id)}` : '/admin/english/games/new');
  return null;
}

export default function LegacyGamesNewRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <RedirectInner searchParams={searchParams} />
    </Suspense>
  );
}
