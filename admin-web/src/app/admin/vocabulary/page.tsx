import { redirect } from 'next/navigation';

export default function LegacyVocabularyRedirectPage() {
  redirect('/admin/english/vocabulary');
}
