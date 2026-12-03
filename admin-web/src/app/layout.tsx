import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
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
    default: "Math English Expert — Bilingual Kids Learning App (Standards 1–10)",
    template: "%s | Math English Expert",
  },
  description:
    "Math English Expert by Protonity is a bilingual English & Hindi learning app for Standards 1–10 featuring Math Arena games, English mini-games, Study Room lessons, Daily Vocabulary with 5 examples, ABCD Phonics, Fruit Counting, 1–100 Audio, and Magic Tracing.",
  keywords: [
    "Math English Expert",
    "Math English Expert Dashboard",
    "Protonity",
    "kids learning app",
    "bilingual math english",
    "Hindi English kids education",
    "standards 1 to 10 math",
    "english grammar vocabulary kids",
    "phonics magic tracing",
  ],
  authors: [{ name: "Protonity", url: "https://protonity.vercel.app" }],
  creator: "Protonity",
  publisher: "Protonity",
  openGraph: {
    title: "Math English Expert — Bilingual Learning App (Standards 1–10)",
    description:
      "Interactive Math & English games, bilingual Hindi/English Study Room lessons, Daily Vocabulary with voice & dictionary, ABCD Phonics, and Magic Tracing — built by Protonity.",
    type: "website",
    siteName: "Math English Expert",
  },
  twitter: {
    card: "summary_large_image",
    title: "Math English Expert — Bilingual Kids Learning App",
    description:
      "Master Math & English across Standards 1–10 with interactive games, bilingual voice audio, Study Room lessons, and Cloud OTA sync.",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var k='mg_admin_theme';var s=localStorage.getItem(k)||'system';var m=(s==='system')?(window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):s;var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(m);r.style.colorScheme=m;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
