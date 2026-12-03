'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('superadmin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Invalid credentials');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-indigo-700 via-sky-700 to-violet-800 dark:from-slate-950 dark:via-indigo-950 dark:to-slate-900 text-white flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Full-viewport ambient mesh glow */}
      <div className="pointer-events-none absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-sky-400/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-[32rem] h-[32rem] rounded-full bg-violet-400/25 blur-3xl" />

      {/* Subtle full-screen geometric grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Top Navigation */}
      <header className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-start">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-bold text-white backdrop-blur-xs transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to App Website</span>
        </Link>
      </header>

      {/* Main Content sitting directly on the full background */}
      <main className="relative z-10 max-w-6xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Messaging */}
        <div className="lg:col-span-7 space-y-6">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.1] text-white">
            Power every lesson, game &amp; young learner.
          </h1>

          <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed max-w-xl">
            Publish bilingual English &amp; Hindi Math chapters, grammar lessons, daily vocabulary with 5 real sentences, and interactive English mini-game challenges directly to the mobile app.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 max-w-xl">
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-3.5">
              <Calculator className="w-5 h-5 text-amber-300 mb-2" />
              <div className="text-xs font-extrabold text-white">Math Arena</div>
              <div className="text-[11px] text-sky-100/80 mt-0.5">7 operations &amp; Study Room</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-3.5">
              <BookOpen className="w-5 h-5 text-emerald-300 mb-2" />
              <div className="text-xs font-extrabold text-white">English Arena</div>
              <div className="text-[11px] text-sky-100/80 mt-0.5">4 mini-games &amp; daily vocab</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-3.5">
              <ShieldCheck className="w-5 h-5 text-sky-200 mb-2" />
              <div className="text-xs font-extrabold text-white">RBAC Portal</div>
              <div className="text-[11px] text-sky-100/80 mt-0.5">Role-scoped live CMS</div>
            </div>
          </div>
        </div>

        {/* Right Login Card on the full gradient background */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto lg:ml-auto">
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl text-slate-900 dark:text-slate-100 border border-white/40 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Math English Expert Dashboard
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Admin Content Portal &amp; Role-Based Access
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-semibold rounded-2xl p-3.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Admin Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="superadmin"
                    required
                    autoComplete="username"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Admin Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:border-indigo-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-indigo-600/20 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Cloud OTA Ready
              </span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">Math English Expert</span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Footer Attribution */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-sky-100/80 border-t border-white/15 pt-5">
        <span>Bilingual Learning Platform for Kids &amp; Schools</span>
        <a
          href="https://protonity.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-white hover:text-amber-200 underline underline-offset-4 transition-colors"
        >
          Built by Protonity
        </a>
      </footer>
    </div>
  );
}
