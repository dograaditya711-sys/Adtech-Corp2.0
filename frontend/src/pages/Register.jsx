import Logo from '../components/Logo';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Lock,
  Loader2,
  User,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const FREE_PERKS = [
  {
    roman: 'I',
    title: 'Instant Unlock Across All Studios',
    desc: 'PDF Suite, Text to PDF Pro, ATS Resume Builder, Image, Video, and Audio Editors.',
  },
  {
    roman: 'II',
    title: 'Personal Workspace & Signatures',
    desc: 'Save transparent PNG signatures, custom tool pipelines, and local browser drafts.',
  },
  {
    roman: 'III',
    title: 'Full Tool Access',
    desc: 'Export vector PDFs and HD media files from a single account.',
  },
];

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-white/15', text: 'text-gray-400' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500', text: 'text-red-400' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-400', text: 'text-amber-300' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-sky-400', text: 'text-sky-300' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-400', text: 'text-emerald-400' };
}

export default function Register() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setSession, showToast } = useAuth();

  const nextPath = params.get('next') || '/';
  const workspaceInvite = params.get('workspace') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      if (data.token) {
        const userObj = data.user || { name, email };
        setSession(data.token, userObj);
        showToast(
          'success',
          'Registration Successful!',
          `Welcome, ${userObj.name}! Your account is ready and all tools are unlocked.`
        );
        navigate(nextPath, { replace: true });
      } else {
        showToast(
          'success',
          'Registration Successful!',
          `Welcome, ${name}! Please sign in with your email and password.`
        );
        navigate(
          params.get('next') ? `/login?next=${encodeURIComponent(nextPath)}` : '/login',
          { replace: true }
        );
      }
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Registration failed. Please try again.';
      setError(msg);
      showToast('error', 'Sign up Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#0a0b10] text-white flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      {/* Architectural Dot Grid + Smoked Ambient Glows */}
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="pointer-events-none absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full bg-ilred/15 blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 w-[420px] h-[420px] rounded-full bg-emerald-500/12 blur-[140px]" />

      {/* Main Split Glass Container */}
      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl overflow-hidden bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_30px_80px_rgba(0,0,0,0.65)]">
        {/* Top Crimson Specular Accent Line */}
        <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-ilred/90 to-transparent" />

        {/* Left: Registration Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ilred mb-2">
              <span className="font-serif border border-ilred/40 bg-ilred/10 px-2 py-0.5 rounded">II</span>
              <span>Studio Account</span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Create your account</h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1.5">
              Unlock every PDF, resume, and media tool in seconds.
            </p>
          </div>

          {workspaceInvite && (
            <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 text-emerald-200 text-xs leading-relaxed">
              <Users size={15} className="shrink-0 text-emerald-400 mt-0.5" />
              <span>
                You were invited to join <strong>{workspaceInvite}</strong>. Create your account to continue.
              </span>
            </div>
          )}

          {params.get('next') && (
            <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs leading-relaxed">
              <Lock size={15} className="shrink-0 text-amber-400 mt-0.5" />
              <span>
                Create an account to unlock all tools — you will be taken straight to your selected studio.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-xs font-semibold text-gray-300">
              Full Name
              <div className="relative mt-1.5">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aditya Dogra"
                  className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-all"
                />
              </div>
            </label>

            <label className="block text-xs font-semibold text-gray-300">
              Email Address
              <div className="relative mt-1.5">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-all"
                />
              </div>
            </label>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">
                Password
                <div className="relative mt-1.5">
                  <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-all"
                  />
                  <button
                    type="button"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              {/* Live Password Strength Indicator */}
              {password.length > 0 && (
                <div className="space-y-1 px-0.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className={`h-1 rounded-full transition-all ${
                          bar <= strength.score ? strength.color : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-gray-400">Password strength</span>
                    <span className={`font-bold ${strength.text}`}>{strength.label}</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 bg-ilred hover:bg-red-600 text-white font-bold text-sm py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-[11px] text-gray-500 text-center">
            By signing up, you agree to our{' '}
            <Link to="/terms" className="text-gray-300 hover:text-white underline underline-offset-2">
              Terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-gray-300 hover:text-white underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
            <span>Already have an account?</span>
            <Link
              to={params.get('next') ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
              className="text-white font-semibold hover:text-ilred transition-colors"
            >
              Sign in instead →
            </Link>
          </div>
        </div>

        {/* Right: Smoked-Glass Value Panel */}
        <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 bg-gradient-to-br from-emerald-500/[0.08] via-neutral-950/60 to-ilred/[0.12] border-l border-white/10">
          <div>
            <div className="flex items-center justify-between mb-8">
              <Logo size="md" />
            </div>

            <h2 className="text-2xl font-bold text-white leading-snug">
              One account unlocks the entire Adtech Corp suite.
            </h2>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              No trials, no hidden upgrades, and no credit card prompts — built for developers, students, and teams.
            </p>

            <div className="mt-7 space-y-3">
              {FREE_PERKS.map((item) => (
                <div
                  key={item.roman}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10"
                >
                  <span className="font-serif text-xs text-emerald-400 bg-emerald-500/15 border border-emerald-500/35 px-2 py-1 rounded-lg shrink-0">
                    {item.roman}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400">
            <span className="inline-flex items-center gap-1.5 text-gray-300">
              <CheckCircle2 size={14} className="text-emerald-400" /> Instant setup
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}