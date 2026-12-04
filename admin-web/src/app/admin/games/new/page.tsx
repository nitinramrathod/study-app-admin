import { redirect } from 'next/navigation';

export default async function LegacyGamesNewRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  redirect(id ? `/admin/english/games/new?id=${encodeURIComponent(id)}` : '/admin/english/games/new');
}
