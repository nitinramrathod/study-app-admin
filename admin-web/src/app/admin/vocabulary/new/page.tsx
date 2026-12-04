import { Suspense } from 'react';
import { redirect } from 'next/navigation';

async function RedirectInner({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  redirect(
    slug
      ? `/admin/english/vocabulary/new?slug=${encodeURIComponent(slug)}`
      : '/admin/english/vocabulary/new'
  );
  return null;
}

export default function LegacyVocabularyNewRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <RedirectInner searchParams={searchParams} />
    </Suspense>
  );
}
