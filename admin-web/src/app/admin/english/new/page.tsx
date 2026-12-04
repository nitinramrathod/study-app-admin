import { redirect } from 'next/navigation';

export default async function LegacyEnglishNewLessonRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  redirect(
    slug ? `/admin/english/lessons/new?slug=${encodeURIComponent(slug)}` : '/admin/english/lessons/new'
  );
}
