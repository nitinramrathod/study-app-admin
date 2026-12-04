import { redirect } from 'next/navigation';

export default async function LegacyVocabularyNewRedirectPage({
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
}
