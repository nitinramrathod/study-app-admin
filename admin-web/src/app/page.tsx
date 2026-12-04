import Image from 'next/image';
import Link from 'next/link';
import {
  Apple,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  Cloud,
  Compass,
  Divide,
  ExternalLink,
  Flame,
  Gamepad2,
  Globe,
  Hash,
  Headphones,
  Languages,
  Layers,
  MessageSquareQuote,
  Minus,
  Palette,
  PenTool,
  Percent,
  Plus,
  Search,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  WifiOff,
  X as MultiplyIcon,
} from 'lucide-react';
import { HeaderAuthButton } from '@/components/HeaderAuthButton';
import { ThemeToggle } from '@/components/ThemeToggle';

const MATH_OPERATIONS = [
  {
    code: 'ADD',
    title: 'Addition (+)',
    desc: 'From single-digit number bonds to multi-digit carries for quick mental math.',
    Icon: Plus,
    tone: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  {
    code: 'SUB',
    title: 'Subtraction (−)',
    desc: 'Fast takeaway intuition and borrowing fluency across grade difficulties.',
    Icon: Minus,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
  {
    code: 'MUL',
    title: 'Multiplication (×)',
    desc: 'Times tables and rapid mental products scaled for Standards 1–10.',
    Icon: MultiplyIcon,
    tone: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  },
  {
    code: 'DIV',
    title: 'Division (÷)',
    desc: 'Clean integer division drills for building inverse multiplication recall.',
    Icon: Divide,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  {
    code: 'SQRT',
    title: 'Square Roots (√)',
    desc: 'Perfect squares and root estimation challenges for middle & high grades.',
    Icon: Brain,
    tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  {
    code: 'BODMAS',
    title: 'BODMAS Equations',
    desc: 'Multi-step bracket and order-of-operations expressions with instant validation.',
    Icon: Percent,
    tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
];

const ENGLISH_GAMES = [
  {
    title: 'Missing Word Fill',
    tag: 'Grammar & Context',
    desc: 'Complete real-world everyday English sentences with the right tense, preposition, or vocabulary word.',
    accent: 'from-sky-500 to-indigo-600',
  },
  {
    title: 'Spelling Master',
    tag: 'Accuracy & Phonics',
    desc: 'Choose the exact spelling among look-alike distractors guided by phonetic hints and bilingual explanations.',
    accent: 'from-indigo-500 to-violet-600',
  },
  {
    title: 'Meaning Match',
    tag: 'Vocabulary Depth',
    desc: 'Connect English words to crisp real-life meanings and synonyms in both English and Hindi.',
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    title: 'Picture Word Guess',
    tag: 'Visual Memory',
    desc: 'Identify visual emoji cues and descriptive clues to sharpen observation and object naming.',
    accent: 'from-amber-500 to-orange-600',
  },
];

const KIDS_STUDIO_MODULES = [
  {
    title: 'ABCD Phonics Explorer',
    subtitle: 'Letters A–Z · Pictures & Bilingual Voice',
    desc: 'Tap any letter from A for Apple (सेब) to Z for Zebra (ज़ेबरा) with vivid visuals, bilingual speech narration, carousel playback, and sound rewards.',
    Icon: Headphones,
    badge: 'Audio + Pictures',
    cardClass: 'border-rose-200 dark:border-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20',
    iconClass: 'bg-rose-600 text-white',
  },
  {
    title: 'Fruit Counting Studio',
    subtitle: 'Drag & Count · Interactive Basket',
    desc: 'Tactile drag-and-drop counting using apples, bananas, oranges, and mangoes with spoken feedback in both English and Hindi.',
    Icon: Apple,
    badge: 'Hands-On Tactile',
    cardClass: 'border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20',
    iconClass: 'bg-amber-500 text-slate-950',
  },
  {
    title: '1–100 Numbers Audio',
    subtitle: 'Grouped 1–20 · 21–50 · 51–100',
    desc: 'Hear crystal-clear English & Hindi number pronunciations paired with written number words and auto-play range walkthroughs.',
    Icon: Hash,
    badge: 'EN + HI Voice',
    cardClass: 'border-sky-200 dark:border-sky-500/30 bg-sky-50/50 dark:bg-sky-950/20',
    iconClass: 'bg-sky-600 text-white',
  },
  {
    title: 'Magic Tracing & Free Draw',
    subtitle: 'Trace A–Z · 0–9 · Shapes · Doodle',
    desc: 'Guided stroke-evaluation canvas for alphabets, numbers, and shapes with vibrant brushes, undo/redo, gentle retries, and star rewards.',
    Icon: PenTool,
    badge: 'Stroke Evaluation',
    cardClass: 'border-violet-200 dark:border-violet-500/30 bg-violet-50/50 dark:bg-violet-950/20',
    iconClass: 'bg-violet-600 text-white',
  },
];

const CURRICULUM_BANDS = [
  {
    band: 'Standards 1–3',
    label: 'Foundation & Play',
    color: 'border-sky-200 dark:border-sky-500/30',
    pill: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
    points: [
      'ABCD Phonics with pictures & bilingual speech',
      'Fruit Counting (Drag & Count) + 1–100 Numbers Audio',
      'Magic Tracing for A–Z letters, 0–9 digits & shapes',
      'Starter Addition, Subtraction & Picture Word Guess',
    ],
  },
  {
    band: 'Standards 4–6',
    label: 'Core Fluency',
    color: 'border-emerald-200 dark:border-emerald-500/30',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    points: [
      'Multiplication & Division fluency + timed Pro challenges',
      'Study Room Math & English Grammar chapters',
      'Daily Vocabulary cards with 5 bilingual sentences',
      'Spelling Master & Missing Word real-sentence quizzes',
    ],
  },
  {
    band: 'Standards 7–10',
    label: 'Exam Mastery',
    color: 'border-indigo-200 dark:border-indigo-500/30',
    pill: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
    points: [
      'BODMAS expressions, Square Roots & Mixed Legend drills',
      'In-depth Study Room solved examples & Quick Check MCQs',
      'Built-in English Dictionary + Meanings & Synonym Match',
      'Cloud Leaderboard competition & Daily Streak goals',
    ],
  },
];

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Math English Expert',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Android, iOS',
  description:
    'Bilingual English & Hindi kids learning app for Standards 1–10 with Math Arena games, English mini-games, Study Room lessons, Daily Vocabulary, ABCD Phonics, Counting, 1–100 Audio, and Magic Tracing.',
  creator: {
    '@type': 'Organization',
    name: 'Protonity',
    url: 'https://protonity.vercel.app',
  },
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shadow-sm overflow-hidden">
              <Image
                src="/app-icon.png"
                alt="Math English Expert icon"
                width={30}
                height={30}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                Math English Expert
              </div>
              <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                by Protonity
              </div>
            </div>
          </Link>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600 dark:text-slate-300"
          >
            <a href="#math" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Math Arena
            </a>
            <a href="#english" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              English Arena
            </a>
            <a href="#kids-studio" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Kids Studio
            </a>
            <a href="#standards" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Standards 1–10
            </a>
            <a href="#protonity" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Protonity
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <HeaderAuthButton />
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900/50">
          <div className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-sky-400/15 dark:bg-sky-500/10 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/4 w-96 h-96 rounded-full bg-indigo-400/15 dark:bg-indigo-500/10 blur-3xl" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.08]">
                Master{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                  Math &amp; English
                </span>{' '}
                through interactive play.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                <strong>Math English Expert</strong> transforms daily practice for students in Standards 1 to 10. Combine timed math drills, real-sentence English mini-games, bilingual Study Room chapters, Daily Vocabulary with 5 examples, Phonics, Fruit Counting, and Magic Tracing inside one offline-ready mobile experience.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#math"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-extrabold shadow-lg shadow-indigo-600/20 transition-all"
                >
                  <span>Explore App Features</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="https://protonity.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors"
                >
                  <span>Developed by Protonity</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Quick Trust Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                {[
                  { value: '7 Modes', label: 'Math Operations' },
                  { value: '4 Games', label: 'English Arenas' },
                  { value: 'Std 1–10', label: 'Structured Lessons' },
                  { value: 'EN + HI', label: 'UI & Voice Audio' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 shadow-2xs"
                  >
                    <div className="text-lg font-black text-slate-900 dark:text-white">{stat.value}</div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive App Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl shadow-indigo-500/10 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center font-black shadow-xs">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Dual-Subject Mobile Hub
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Switch effortlessly between Math &amp; English
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-extrabold">
                    Offline + OTA
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-indigo-600 text-white p-4 space-y-2 shadow-sm">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <Calculator className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-black">Math Arena</div>
                    <p className="text-[11px] text-indigo-100 leading-relaxed">
                      Daily 5 problems, 7 operations, BODMAS &amp; Speed vs Relaxed modes.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-600 text-white p-4 space-y-2 shadow-sm">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="text-sm font-black">English Arena</div>
                    <p className="text-[11px] text-emerald-100 leading-relaxed">
                      4 sentence games, grammar study chapters, daily vocab &amp; dictionary.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-500" />
                      Daily Goals &amp; Cloud Leaderboard
                    </span>
                    <span className="text-indigo-600 dark:text-indigo-400">Live Sync</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
                      <div className="text-xs font-black text-slate-900 dark:text-white">Daily 5</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Math Streak</div>
                    </div>
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
                      <div className="text-xs font-black text-slate-900 dark:text-white">Word Goal</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">English Practice</div>
                    </div>
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5">
                      <div className="text-xs font-black text-slate-900 dark:text-white">Cloud Rank</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Scoreboard</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Math Arena Section */}
        <section id="math" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold">
                <Calculator className="w-3.5 h-3.5" />
                <span>Math Arena &amp; Study Room</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                7 Math Operations + Mixed Arena &amp; Step-by-Step Study Guides
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              Pick Starter (25s), Pro (20s), or Legend (15s) timers — or turn off the timer for relaxed conceptual learning alongside Daily 5 Math Problems.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MATH_OPERATIONS.map((op) => {
              const Icon = op.Icon;
              return (
                <article
                  key={op.code}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow space-y-3"
                >
                  <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${op.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {op.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {op.desc}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Mixed Challenge + Study Room Highlight */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white p-6 sm:p-7 flex flex-col justify-between gap-4 shadow-md">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Mixed Challenge &amp; Daily 5
                </span>
                <h3 className="text-xl font-black">Timed Reflexes or Relaxed Practice</h3>
                <p className="text-xs sm:text-sm text-sky-100 leading-relaxed">
                  Students switch seamlessly between relaxed practice and rapid countdown challenges (Starter 25s, Pro 20s, Legend 15s), earning marks and study streaks every day.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded-xl bg-white/15">Level 1 · Starter 25s</span>
                <span className="px-3 py-1 rounded-xl bg-white/15">Level 2 · Pro 20s</span>
                <span className="px-3 py-1 rounded-xl bg-white/15">Level 3 · Legend 15s</span>
              </div>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 space-y-3 shadow-xs">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                <Layers className="w-4 h-4" />
                <span>Math Study Room (Standards 1–10)</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                Bilingual Explanations, Formulas &amp; Quick Check Quizzes
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Every chapter includes clean rich-text theory in English &amp; Hindi, highlighted formula boxes, multi-step solved examples, BODMAS &amp; SQRT focus filters, YouTube study links, and Quick Check quizzes that award Study Points.
              </p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Formula Boxes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Solved Steps
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Offline + Cloud OTA
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* English Arena Section */}
        <section
          id="english"
          className="border-y border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>English Arena, Grammar &amp; Vocabulary</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                  4 Real-Sentence English Games, Grammar Chapters &amp; Dictionary
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                Designed for practical fluency: real-world sentence context, bilingual Hindi explanations, spoken voice playback, and a built-in English word dictionary.
              </p>
            </div>

            {/* 4 English Games */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ENGLISH_GAMES.map((game) => (
                <article
                  key={game.title}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white bg-gradient-to-r ${game.accent}`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{game.tag}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {game.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {game.desc}
                    </p>
                  </div>
                  <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    Levels 1–3 · EN &amp; HI Explanations
                  </div>
                </article>
              ))}
            </div>

            {/* Vocabulary + Dictionary + Grammar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 flex items-center justify-center">
                  <MessageSquareQuote className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Daily Vocabulary (5 Examples Each)
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every vocabulary card displays part of speech, phonetic spelling, Hindi meaning, spoken audio playback, and 5 bilingual English + Hindi sentences.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 flex items-center justify-center">
                  <Search className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Instant English Dictionary
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Built right inside the Vocabulary screen so students can search any English word on the spot, read definitions, and listen to pronunciation.
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  English Study Room &amp; Quizzes
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Standards 1–10 grammar theory points with highlighted rules, example sentence breakdowns, comprehension questions, and daily word target streaks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Kids Studio */}
        <section id="kids-studio" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 text-violet-700 dark:text-violet-300 text-xs font-extrabold">
                <Palette className="w-3.5 h-3.5" />
                <span>Early Learning &amp; Voice Studio</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                Playful Audio, Drag Counting, Phonics &amp; Magic Tracing
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
              Crafted for young beginners and visual learners with friendly animations, positive sound effects, and voice guidance in both English and Hindi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {KIDS_STUDIO_MODULES.map((mod) => {
              const Icon = mod.Icon;
              return (
                <article
                  key={mod.title}
                  className={`rounded-3xl border p-6 sm:p-7 space-y-4 shadow-xs ${mod.cardClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${mod.iconClass}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                      {mod.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">{mod.title}</h3>
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mt-0.5">
                      {mod.subtitle}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {mod.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Bilingual, Offline-First & Cloud Sync Platform Highlights */}
        <section
          id="bilingual-sync"
          className="border-y border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 text-xs font-extrabold">
                <Globe className="w-3.5 h-3.5" />
                <span>Smart Learning Infrastructure</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                Built for Real Homes &amp; Classrooms
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Fast on any device, works without constant internet, and stays fresh via live MongoDB Over-the-Air curriculum delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  Icon: Languages,
                  title: 'Instant English & हिन्दी Switching',
                  desc: 'Toggle full app UI and text-to-speech pronunciation between English and Hindi at any moment.',
                  tone: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15',
                },
                {
                  Icon: WifiOff,
                  title: 'Offline-First SQLite Engine',
                  desc: 'All lessons, game banks, tracing paths, and score histories run smoothly from local Expo SQLite even offline.',
                  tone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/15',
                },
                {
                  Icon: Cloud,
                  title: 'MongoDB Cloud OTA Updates',
                  desc: 'New chapters, vocabulary cards, and English mini-game sets published in the Admin Dashboard sync automatically to mobile apps.',
                  tone: 'text-sky-600 bg-sky-50 dark:text-sky-300 dark:bg-sky-500/15',
                },
                {
                  Icon: Users,
                  title: 'Multi-Profile Family Support',
                  desc: 'Multiple siblings can save their own avatar, grade standard (1–10), daily targets, and high-score history on one device.',
                  tone: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/15',
                },
                {
                  Icon: Trophy,
                  title: 'Cloud Rank & Progress History',
                  desc: 'Review score logs, accuracy stats, completed Study Room chapters, and compete fairly on the synced Leaderboard.',
                  tone: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15',
                },
                {
                  Icon: Bell,
                  title: 'Smart Practice Reminders & Audio',
                  desc: 'Configure custom study reminders plus soothing sound effects and spoken English/Hindi cues.',
                  tone: 'text-rose-600 bg-rose-50 dark:text-rose-300 dark:bg-rose-500/15',
                },
              ].map(({ Icon, title, desc, tone }) => (
                <div
                  key={title}
                  className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Standards 1-10 Progression */}
        <section id="standards" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-extrabold">
                <Compass className="w-3.5 h-3.5" />
                <span>Standards 1 to 10 Progression</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
                Adaptive Curriculum That Grows With Every Child
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400">
              <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Voice-assisted learning across every grade</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {CURRICULUM_BANDS.map((band) => (
              <div
                key={band.band}
                className={`rounded-3xl bg-white dark:bg-slate-900 border ${band.color} p-6 space-y-4 shadow-xs`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${band.pill}`}>
                    {band.band}
                  </span>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {band.label}
                  </span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {band.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Protonity Developer Section */}
        <section id="protonity" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-7 sm:p-10 lg:p-12 border border-indigo-500/30 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-amber-200 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Crafted by Protonity</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
                  Designed &amp; Engineered by Protonity
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  <strong>Math English Expert</strong> and the{' '}
                  <strong>Math English Expert Dashboard</strong> are built by{' '}
                  <a
                    href="https://protonity.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-300 hover:text-amber-200 font-bold underline underline-offset-4"
                  >
                    Protonity
                  </a>{' '}
                  with a mission to make high-quality bilingual STEM and language learning accessible, joyful, and interactive for young learners everywhere.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="https://protonity.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold transition-colors"
                  >
                    <span>Visit Protonity Website</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-bold transition-colors"
                  >
                    <span>Educator &amp; Admin Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-white/5 border border-white/15 p-5 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Connect with Protonity Learn
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
                  <a
                    href="https://www.instagram.com/protonitylearn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-between"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                  <a
                    href="https://www.youtube.com/@protonitylearn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-between"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                  <a
                    href="https://www.facebook.com/protonitylearn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-between"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                  <a
                    href="https://twitter.com/protonitylearn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-between"
                  >
                    <span>Twitter / X</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
            <span className="w-5 h-5 rounded-md bg-white border border-slate-200 dark:border-slate-700 p-0.5 inline-flex items-center justify-center overflow-hidden">
              <Image
                src="/app-icon.png"
                alt="Math English Expert icon"
                width={16}
                height={16}
                className="w-full h-full object-contain"
              />
            </span>
            <span>Math English Expert · Bilingual Learning Platform (Standards 1–10)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-semibold">
            <a href="#math" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Math Arena
            </a>
            <a href="#english" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              English Arena
            </a>
            <Link href="/admin" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Admin Dashboard
            </Link>
            <a
              href="https://protonity.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Protonity</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
