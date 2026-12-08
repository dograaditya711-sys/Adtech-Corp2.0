import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import {
  Lock,
  Loader2,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../components/Logo';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

const STUDIO_HIGHLIGHTS = [
  {
    roman: 'I',
    title: 'Full PDF & Smart Table Engine',
    desc: 'Unlock Compress, Word/Excel conversion, Edit PDF, and auto-structured Text to PDF.',
  },
  {
    roman: 'II',
    title: 'ATS Resume Builder & Workflows',
    desc: 'Generate executive resumes from prompts, track ATS scores, and save custom pipelines.',
  },
  {
    roman: 'III',
    title: 'Creative Media Studios',
    desc: 'Access browser-native Image, FFmpeg Video, and Web Audio mastering with local draft cache.',
  },
];

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setSession, showToast } = useAuth();

  const nextPath = params.get('next') || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const completeLogin = (data, fallbackEmail = '') => {
    const userObj = data.user || {
      name: fallbackEmail ? fallbackEmail.split('@')[0] : 'Member',
      email: fallbackEmail,
    };
    setSession(data.token, userObj);
    showToast(
      'success',
      'Login Successful!',
      `Welcome back, ${userObj.name}. All studio tools are now unlocked.`
    );
    navigate(nextPath, { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data } = await api.post('/auth/login', {
        email: cleanEmail,
        password,
      });
      completeLogin(data, cleanEmail);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Invalid email address or password.';
      setError(msg);
      showToast('error', 'Login Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/google', {
        credential: credentialResponse.credential,
      });
      completeLogin(data);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Google sign-in failed. Please try again.';
      setError(msg);
      showToast('error', 'Google Login Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#0a0b10] text-white flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      {/* Architectural Dot Grid + Desktop Ambient Glows */}
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="hidden md:block pointer-events-none absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-ilred/15 blur-[140px]" />
      <div className="hidden md:block pointer-events-none absolute -bottom-24 right-1/4 w-[420px] h-[420px] rounded-full bg-emerald-500/12 blur-[140px]" />

      {/* Main Split Glass Container */}
      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl overflow-hidden bg-neutral-950/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_30px_80px_rgba(0,0,0,0.65)]">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-ilred/90 to-transparent" />

        {/* Left: Login Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-7">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ilred mb-2">
              <span className="font-serif border border-ilred/40 bg-ilred/10 px-2 py-0.5 rounded">I</span>
              <span>Member Access</span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Welcome back</h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1.5">
              Sign in to access your Adtech Corp workspace, saved drafts, and unlocked studios.
            </p>
          </div>

          {params.get('next') && (
            <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs leading-relaxed">
              <Lock size={15} className="shrink-0 text-amber-400 mt-0.5" />
              <span>
                Sign in to unlock this tool — you will be redirected automatically right after login.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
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
                  placeholder="you@gmail.com"
                  className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-colors"
                />
              </div>
            </label>

            <label className="block text-xs font-semibold text-gray-300">
              Password
              <div className="relative mt-1.5">
                <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-colors"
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

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 bg-ilred hover:bg-red-600 text-white font-bold text-sm py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {GOOGLE_ENABLED && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-[11px] text-gray-400 uppercase tracking-wider">or continue with</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setError('Google sign-in was cancelled or failed. Please try again.')}
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="signin_with"
                />
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
            <span>New to Adtech Corp?</span>
            <Link
              to={params.get('next') ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
              className="text-white font-semibold hover:text-ilred transition-colors"
            >
              Create an account →
            </Link>
          </div>
        </div>

        {/* Right: Smoked-Glass Studio Showcase Panel */}
        <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 bg-gradient-to-br from-white/[0.05] via-neutral-950/60 to-ilred/[0.12] border-l border-white/10">
          <div>
            <div className="flex items-center justify-between mb-8">
              <Logo size="md" />
            </div>

            <h2 className="text-2xl font-bold text-white leading-snug">
              All document and media studios in one workspace.
            </h2>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              Your workspace syncs saved signatures, reusable multi-step tool workflows, and browser-cached drafts privately on your device.
            </p>

            <div className="mt-7 space-y-3">
              {STUDIO_HIGHLIGHTS.map((item) => (
                <div
                  key={item.roman}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10"
                >
                  <span className="font-serif text-xs text-ilred bg-ilred/15 border border-ilred/35 px-2 py-1 rounded-lg shrink-0">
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
              <ShieldCheck size={14} className="text-emerald-400" /> Browser-first privacy
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-300">
              <CheckCircle2 size={14} className="text-emerald-400" /> No credit card required
            </span>
          </div>
        </div>
      </div>
    </div>
  );
} 