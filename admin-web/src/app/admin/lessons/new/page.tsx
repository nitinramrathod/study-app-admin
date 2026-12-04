import { redirect } from 'next/navigation';

export default async function LegacyNewLessonRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;
  redirect(slug ? `/admin/math/lessons/new?slug=${encodeURIComponent(slug)}` : '/admin/math/lessons/new');
}
