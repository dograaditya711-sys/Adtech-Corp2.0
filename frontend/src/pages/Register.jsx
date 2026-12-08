import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import {
  Mail,
  KeyRound,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Lock,
  Copy,
  Check,
} from 'lucide-react';
import Logo from '../components/Logo';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const GOOGLE_ENABLED = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

const REGISTER_BENEFITS = [
  {
    roman: 'I',
    title: 'Verified Real Accounts Only',
    desc: 'Every email is verified with a 6-digit OTP so your saved workflows and drafts stay secure.',
  },
  {
    roman: 'II',
    title: 'Instant 1-Click Google Sign-Up',
    desc: 'Skip OTP typing by connecting your verified Google account in a single tap.',
  },
  {
    roman: 'III',
    title: 'Unlock Every Studio Free',
    desc: 'Get full access to PDF Tools, ATS Resume Builder, Video Editor, and Audio Mastering.',
  },
];

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { setSession, showToast } = useAuth();

  const nextPath = params.get('next') || location.state?.from?.pathname || '/';

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [otp, setOtp] = useState('');
  const [copied, setCopied] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Auto-fill email and OTP when opened from the email "Copy & Verify Code" button
  useEffect(() => {
    const qEmail = params.get('email');
    const qOtp = (params.get('otp') || '').replace(/\D/g, '').slice(0, 6);
    if (qEmail && qOtp.length === 6) {
      setEmail(qEmail);
      setOtp(qOtp);
      setStep('otp');
      setInfo('Verification code auto-filled from your email. Click below to verify.');
    }
  }, [params]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const completeAuth = (data, welcomeMsg) => {
    const userObj = data.user || {
      name: name.trim() || 'Member',
      email: email.trim().toLowerCase(),
    };
    setSession(data.token, userObj);
    showToast(
      'success',
      'Welcome to Adtech Corp!',
      welcomeMsg || `Signed in as ${userObj.name}. All studio tools are now unlocked.`
    );
    navigate(nextPath, { replace: true });
  };

  const handleCopyOtp = async () => {
    if (!otp) return;
    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      showToast('success', 'Code Copied', 'Verification code copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('error', 'Copy Failed', 'Please select and copy the code manually.');
    }
  };

  // Step 1: Validate email and send 6-digit verification code via Brevo
  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data } = await api.post('/auth/send-otp', {
        name: name.trim(),
        email: cleanEmail,
        password,
      });
      setStep('otp');
      setCooldown(45);
      setInfo(data.message || 'A 6-digit verification code has been sent to your email address.');
      showToast('info', 'Verification Code Sent', `Please check ${cleanEmail} (Inbox or Spam folder).`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Unable to send verification code. Please try again.';
      setError(msg);
      showToast('error', 'Registration Blocked', msg);
    } finally {
      setBusy(false);
    }
  };

  // Step 2: Verify 6-digit OTP and create account
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      return setError('Please enter a valid 6-digit verification code.');
    }
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/verify-otp', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      completeAuth(data, `Email verified successfully. Welcome, ${data.user?.name}!`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Invalid or expired verification code. Please try again.';
      setError(msg);
      showToast('error', 'Verification Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  // Open Authentication: Google OAuth 2.0
  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/google', {
        credential: credentialResponse.credential,
      });
      completeAuth(data, `Signed in with Google as ${data.user?.name}.`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Google authentication failed. Please try again.';
      setError(msg);
      showToast('error', 'Google Auth Failed', msg);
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

        {/* Left: Registration / OTP Verification Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ilred mb-2">
              <span className="font-serif border border-ilred/40 bg-ilred/10 px-2 py-0.5 rounded">
                {step === 'form' ? 'I' : 'II'}
              </span>
              <span>{step === 'form' ? 'Create Account' : 'Email Verification'}</span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              {step === 'form' ? 'Join Adtech Corp' : 'Verify your email'}
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1.5">
              {step === 'form'
                ? 'Registration requires a valid, verified email address.'
                : `A 6-digit verification code has been sent to ${email.trim().toLowerCase()}`}
            </p>
          </div>

          {params.get('next') && step === 'form' && (
            <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs leading-relaxed">
              <Lock size={15} className="shrink-0 text-amber-400 mt-0.5" />
              <span>
                Create a free account to unlock this tool — you will be redirected automatically.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs">
              {info}
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <label className="block text-xs font-semibold text-gray-300">
                Full Name
                <div className="relative mt-1.5">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full bg-white/[0.06] border border-white/15 focus:border-ilred rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:bg-white/[0.09] transition-colors"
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
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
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
                    <span>Sending verification code...</span>
                  </>
                ) : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <label className="block text-xs font-semibold text-gray-300">
                Enter 6-Digit Verification Code
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="mt-1.5 w-full text-center tracking-[0.5em] text-xl font-mono font-bold py-3 rounded-xl bg-white/[0.06] border border-white/15 focus:border-ilred text-white focus:outline-none focus:bg-white/[0.09] transition-colors"
                />
              </label>

              {otp.length === 6 && (
                <button
                  type="button"
                  onClick={handleCopyOtp}
                  className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-gray-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied to Clipboard' : 'Copy Verification Code'}</span>
                </button>
              )}

              <button
                type="submit"
                disabled={busy || otp.length !== 6}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold text-sm py-3 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                <span>{busy ? 'Verifying...' : 'Verify & Create Account'}</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft size={13} /> Change email
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={handleSendOtp}
                  className="text-ilred font-semibold hover:underline disabled:text-gray-500 disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
                </button>
              </div>
            </form>
          )}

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
                  onError={() => setError('Google sign-up was cancelled or failed. Please try again.')}
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="continue_with"
                />
              </div>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
            <span>Already have an account?</span>
            <Link
              to={params.get('next') ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
              className="text-white font-semibold hover:text-ilred transition-colors"
            >
              Sign in →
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
              Verified access to every document and media studio.
            </h2>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              Sign up once with a verified email or 1-click Google OAuth to unlock all Adtech Corp PDF, Resume, Image, Video, and Audio tools.
            </p>

            <div className="mt-7 space-y-3">
              {REGISTER_BENEFITS.map((item) => (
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
              <ShieldCheck size={14} className="text-emerald-400" /> OTP &amp; OAuth 2.0 protected
            </span>
            <span className="inline-flex items-center gap-1.5 text-gray-300">
              <CheckCircle2 size={14} className="text-emerald-400" /> 100% Free forever
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}