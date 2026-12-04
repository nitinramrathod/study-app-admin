import { redirect } from 'next/navigation';

export default function LegacyLessonsRedirectPage() {
  redirect('/admin/math/lessons');
}
