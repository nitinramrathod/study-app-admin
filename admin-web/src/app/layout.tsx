import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Math & English Guru — Bilingual Kids Learning & Admin Portal",
    template: "%s | Math & English Guru",
  },
  description:
    "Interactive Math, English, Phonics, Fruit Counting, Magic ABC Tracing & Daily Vocabulary learning platform for Standards 1–10 in English & Hindi.",
  keywords: [
    "Math Guru",
    "English Learning",
    "Kids Education",
    "Bilingual Hindi English",
    "Phonics",
    "ABC Tracing",
    "Standards 1-10",
  ],
  openGraph: {
    title: "Math & English Guru — Bilingual Learning App (Standards 1–10)",
    description:
      "Fun Math games, Fruit Counting, Magic ABC & Number Tracing, English Grammar, Daily Vocabulary with 5 examples, and Hindi/English audio.",
    type: "website",
    siteName: "Math & English Guru",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Math & English Guru — Bilingual Learning App",
    description:
      "Interactive Math & English games, lessons, phonics, and vocabulary for Standards 1–10.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
