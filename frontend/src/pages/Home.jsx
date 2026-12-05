import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ArrowUpRight, ShieldCheck, Zap, Layers, Monitor, Smartphone,
  Briefcase, CheckCircle2, FileText, FileBadge2, Image, Video, Music,
  HardDrive, Clock, Lock,
} from 'lucide-react';
import ToolCard, { toRoman } from '../components/ToolCard';
import { TOOLS, CATEGORIES } from '../lib/tools';
import { useAuth, isRouteUnlocked } from '../context/AuthContext';

const HERO_YT_ID = '6zblV1RyJWM';
const HERO_YT_EMBED =
  `https://www.youtube.com/embed/${HERO_YT_ID}` +
  `?autoplay=1&mute=1&loop=1&playlist=${HERO_YT_ID}` +
  `&controls=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&disablekb=1&fs=0&start=8`;

const EXTRA_STUDIO_CARDS = [
  {
    id: 'text-to-pdf',
    label: 'Text to PDF',
    category: 'Convert',
    to: '/text-to-pdf',
    badge: 'PRO',
    englishDesc: 'Turn raw text, lists, and tables into structured multi-page vector PDFs.',
  },
  {
    id: 'resume-builder',
    label: 'Resume Builder',
    category: 'Edit',
    to: '/resume-builder',
    badge: 'ATS',
    englishDesc: 'Generate executive ATS-ready resumes from a prompt or structured editor.',
  },
];

const filters = ['All', ...CATEGORIES];

const ROMAN_CHAPTERS = [
  { roman: 'I', label: 'Utility Suite', href: '#section-i' },
  { roman: 'II', label: 'Flagship Studios', href: '#section-ii' },
  { roman: 'III', label: 'Environments', href: '#section-iii' },
  { roman: 'IV', label: 'Standards', href: '#section-iv' },
];

const MARQUEE_ITEMS = [
  ['I', 'Pure JS Vector PDF 1.4'],
  ['II', 'Smart Auto-Table Parser'],
  ['III', 'Prompt-to-Resume ATS Engine'],
  ['IV', 'HTML5 Canvas Image Studio'],
  ['V', 'Native FFmpeg Video Pipeline'],
  ['VI', 'Web Audio 44.1kHz Mastering'],
  ['VII', 'IndexedDB Draft Persistence'],
  ['VIII', 'Privacy-First Processing'],
];

const MEDIA_STUDIOS = [
  {
    roman: 'I',
    title: 'Image Studio',
    tag: 'HTML5 Canvas Engine',
    to: '/image-editor',
    icon: Image,
    desc: 'Precision 8-handle cropping, aspect ratio presets, color grading filters, frames, and high-resolution PNG/WebP export.',
    specs: ['Instant Demo Gallery', 'Ctrl+V Clipboard Paste', 'Crisp Output'],
  },
  {
    roman: 'II',
    title: 'Video Studio',
    tag: 'Native FFmpeg Pipeline',
    to: '/video-editor',
    icon: Video,
    desc: 'Timeline multi-split editing, speed control, rotation, cinematic LUT grading, and background H.264 MP4 rendering.',
    specs: ['Large File Streaming', '480p Fast Proxy', 'Background Task Tracking'],
  },
  {
    roman: 'III',
    title: 'Audio Studio',
    tag: 'Web Audio Mastering',
    to: '/audio-editor',
    icon: Music,
    desc: 'Interactive waveform trimming, multi-cut segment removal, volume boost up to 300%, fade curves, echo, and lossless WAV export.',
    specs: ['30s Ringtone Cut', 'Zero Server Upload', 'Lossless 44.1kHz WAV'],
  },
];

const WORKFLOW_PILLARS = [
  {
    roman: 'I',
    icon: Monitor,
    title: 'Desktop Precision',
    desc: 'Full studio keyboard workflows, multi-page WYSIWYG canvas previews, and high-speed batch document control directly in your browser.',
  },
  {
    roman: 'II',
    icon: Smartphone,
    title: 'Mobile Adaptive',
    desc: 'Responsive frosted interfaces engineered for quick document splits, resume edits, and instant downloads on any screen size.',
  },
  {
    roman: 'III',
    icon: Briefcase,
    title: 'Teams & Workspaces',
    desc: 'Organize digital signatures, reusable multi-step tool workflows, and local draft caches inside your personal workspace hub.',
  },
];

const ARCHITECTURE_SPECS = [
  {
    roman: 'I',
    icon: ShieldCheck,
    title: 'Browser-First Privacy',
    desc: 'Text to PDF, Resume Builder, Image Studio, and Audio mastering execute 100% locally inside your browser with zero third-party APIs.',
  },
  {
    roman: 'II',
    icon: Clock,
    title: 'Ephemeral Server Cleanup',
    desc: 'Heavy server conversions and FFmpeg exports are isolated and automatically purged within 2 hours of processing.',
  },
  {
    roman: 'III',
    icon: HardDrive,
    title: 'IndexedDB Draft Persistence',
    desc: 'Never lose progress on accidental refresh — active projects auto-cache safely until you explicitly clear them.',
  },
  {
    roman: 'IV',
    icon: Zap,
    title: 'Transparent Access',
    desc: 'Core tools are available without a paid subscription across every PDF, resume, and media tool.',
  },
];

const RESUME_PREVIEWS = [
  {
    id: 'executive',
    roman: 'I',
    name: 'Modern Executive',
    score: 98,
    layoutHint: 'Tinted header card · Skill pills · Crisp hierarchy',
  },
  {
    id: 'ats',
    roman: 'II',
    name: 'ATS Classic',
    score: 100,
    layoutHint: 'Single-column minimalist · 100% parser compatible',
  },
  {
    id: 'split',
    roman: 'III',
    name: 'Split Pro 2-Col',
    score: 95,
    layoutHint: 'Dedicated contact sidebar · Main project timeline',
  },
];

// Full-Bleed Aesthetic YouTube Background Video (Auto-cropped 16:9 cover with zero black bars or YT chrome)
function HeroVideoBg() {
  const wrapRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [frameBox, setFrameBox] = useState({ width: 1600, height: 900 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || 620;
      // 1.24x overscan crops out YouTube's top title & bottom watermark cleanly on every screen
      const overscan = 1.24;
      const targetW = Math.max(w * overscan, h * overscan * (16 / 9));
      const targetH = targetW * (9 / 16);
      setFrameBox({ width: Math.ceil(targetW), height: Math.ceil(targetH) });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#12141b]"
    >
      {/* Smooth YouTube Video Cover Layer */}
      <iframe
        src={HERO_YT_EMBED}
        title="FreePDF Hero Background Video"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        tabIndex={-1}
        onLoad={() => setLoaded(true)}
        style={{
          width: `${frameBox.width}px`,
          height: `${frameBox.height}px`,
        }}
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-1000 saturate-[0.82] contrast-[1.08] brightness-[0.72] ${
          loaded ? 'opacity-65' : 'opacity-0'
        }`}
      />

      {/* Subtle Crimson Film Tint + Edge Vignette into #1b1e26 */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#12141b]/80 via-[#1b1e26]/45 to-[#1b1e26]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(229,50,45,0.08)_0%,rgba(27,30,38,0.58)_62%,rgba(27,30,38,0.96)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1b1e26] to-transparent" />
    </div>
  );
}

// Lightweight Scroll-Reveal wrapper using native IntersectionObserver
function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeader({ roman, eyebrow, title, subtitle }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-9 border-b border-white/[0.08]">
      <div>
        <div className="flex items-center gap-3 mb-2.5">
          <span className="font-serif text-xs tracking-[0.26em] text-ilred border border-ilred/40 bg-ilred/10 px-2.5 py-0.5 rounded">
            {roman}
          </span>
          <span className="h-px w-6 bg-white/15" />
          <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-gray-400">
            {eyebrow}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{title}</h2>
      </div>
      {subtitle && (
        <p className="text-xs sm:text-sm text-gray-400 max-w-md leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { isLoggedIn, showToast } = useAuth();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [activeResumeIdx, setActiveResumeIdx] = useState(0);

  const allTools = useMemo(() => {
    const existingRoutes = new Set(TOOLS.map((t) => t.to));
    const extras = EXTRA_STUDIO_CARDS.filter((c) => !existingRoutes.has(c.to));
    return [...TOOLS, ...extras];
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTools.filter((t) => {
      const catOk = filter === 'All' || t.category === filter;
      const qOk =
        !q ||
        t.label.toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q) ||
        (t.englishDesc || t.desc || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allTools, filter, query]);

  const openProtected = (e, to, label) => {
    if (!isLoggedIn && !isRouteUnlocked(to)) {
      e.preventDefault();
      showToast('lock', `${label} Requires Sign In`, 'Sign in or create an account to open this studio.');
      navigate(`/login?next=${encodeURIComponent(to)}`);
    }
  };

  const activeResume = RESUME_PREVIEWS[activeResumeIdx];

  return (
    <main className="relative min-h-screen bg-[#1b1e26] text-white overflow-x-hidden">
      {/* Scoped Editorial Animations (zero extra config required) */}
      <style>{`
        @keyframes fpCardEnter {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fpFloatOrb {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(18px, -22px, 0) scale(1.06); }
        }
        @keyframes fpMarquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes fpScan {
          0% { transform: translateY(-100%); opacity: 0; }
          20% { opacity: 0.75; }
          80% { opacity: 0.75; }
          100% { transform: translateY(420%); opacity: 0; }
        }
        @keyframes fpShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
        .fp-card-enter {
          animation: fpCardEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .fp-orb {
          animation: fpFloatOrb 14s ease-in-out infinite;
        }
        .fp-orb-slow {
          animation: fpFloatOrb 19s ease-in-out infinite reverse;
        }
        .fp-marquee-track {
          display: flex;
          width: max-content;
          animation: fpMarquee 34s linear infinite;
        }
        .fp-marquee-track:hover {
          animation-play-state: paused;
        }
        .fp-scan-beam {
          animation: fpScan 4.5s ease-in-out infinite;
        }
        .fp-shimmer {
          animation: fpShimmer 2.8s ease-in-out infinite;
        }
      `}</style>

      {/* Architectural Dot Grid + Subtle Ambient Orbs for Lower Sections */}
      <div
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div className="fp-orb-slow pointer-events-none absolute top-[42rem] right-1/6 w-[440px] h-[440px] rounded-full bg-emerald-500/10 blur-[160px]" />
      <div className="fp-orb pointer-events-none absolute bottom-32 left-1/3 w-[460px] h-[460px] rounded-full bg-ilred/10 blur-[170px]" />

      {/* ==================== HERO SECTION (AESTHETIC YOUTUBE VIDEO BACKDROP) ==================== */}
      <section className="relative z-10 border-b border-white/[0.08] overflow-hidden">
        <HeroVideoBg />

        <div className="relative z-10 max-w-5xl mx-auto px-4 pt-20 pb-14 text-center">
          {/* Editorial Masthead */}
          <p className="text-[11px] uppercase tracking-[0.28em] text-zinc-300 font-medium mb-5 drop-shadow">
            Document &amp; Media Workspace
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-semibold tracking-[-0.03em] text-white max-w-3xl mx-auto leading-[1.08] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
            All your PDF, resume &amp; media tools in one quiet studio.
          </h1>

          <p className="text-sm sm:text-[15px] text-zinc-200/90 max-w-xl mx-auto mt-5 leading-relaxed font-normal drop-shadow">
            Fast browser-native PDF editing, structured tables, ATS resumes, and creative media tools in one place.
          </p>

          {/* Direct Search + Roman Category Filters */}
          <div className="mt-10 max-w-2xl mx-auto space-y-4">
            <div className="relative group">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-ilred transition-colors" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a tool — Merge, Compress, Text to PDF, Resume, Word..."
                className="w-full bg-[#151821]/75 backdrop-blur-2xl border border-white/[0.16] focus:border-white/35 rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-400 focus:outline-none shadow-[0_12px_40px_rgba(0,0,0,0.5)] transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {filters.map((f, idx) => {
                const active = filter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium border backdrop-blur-xl transition-all duration-200 ${
                      active
                        ? 'bg-ilred/25 border-ilred/85 text-white shadow-[0_0_18px_rgba(229,50,45,0.28)]'
                        : 'bg-[#151821]/65 border-white/[0.12] text-zinc-300 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <span className={`font-serif text-[10px] tracking-widest ${active ? 'text-ilred' : 'text-white/40'}`}>
                      {toRoman(idx + 1)}
                    </span>
                    <span>{f}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimal Roman Chapter Quick-Jump Rail */}
          <div className="mt-12 pt-6 border-t border-white/[0.1] flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[11px] text-zinc-300/80">
            {ROMAN_CHAPTERS.map((ch) => (
              <a
                key={ch.roman}
                href={ch.href}
                className="inline-flex items-center gap-2 hover:text-white transition-colors"
              >
                <span className="font-serif text-ilred/90 tracking-widest">{ch.roman}.</span>
                <span className="uppercase tracking-[0.16em]">{ch.label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Minimal Architectural Capabilities Marquee */}
        <div className="relative z-10 border-t border-white/[0.08] bg-[#151821]/70 backdrop-blur-xl py-3 overflow-hidden">
          <div className="fp-marquee-track">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(([rom, label], idx) => (
              <div
                key={`${rom}-${idx}`}
                className="inline-flex items-center gap-2.5 mx-7 text-[11px] uppercase tracking-[0.18em] text-zinc-300"
              >
                <span className="font-serif text-ilred/90">{rom}</span>
                <span className="text-white/25">·</span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SECTION I: DOCUMENT & PDF SUITE ==================== */}
      <section id="section-i" className="relative z-10 max-w-6xl mx-auto px-4 py-16 scroll-mt-16">
        <Reveal>
          <SectionHeader
            roman="I"
            eyebrow="Document Utility Suite"
            title="Precision PDF & Conversion Tools"
            subtitle="Distraction-free instruments indexed cleanly for rapid document processing. Merge and Split open immediately without sign-in."
          />
        </Reveal>

        {visible.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white/[0.03] border border-white/10 text-center">
            <p className="text-sm text-gray-300 font-semibold">No matching tools found for &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setFilter('All'); }}
              className="mt-3 text-xs font-bold text-ilred hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visible.map((tool, i) => (
              <ToolCard key={tool.id || tool.to} tool={tool} index={i + 1} />
            ))}
          </div>
        )}
      </section>

      {/* ==================== SECTION II: FLAGSHIP STUDIO BANNERS ==================== */}
      <section id="section-ii" className="relative z-10 max-w-6xl mx-auto px-4 py-12 space-y-6 scroll-mt-16">
        <Reveal>
          <SectionHeader
            roman="II"
            eyebrow="Flagship Studios"
            title="Engineered Beyond Standard Converters"
            subtitle="Dedicated browser-native studios for structured document authoring, career resumes, and full creative media editing."
          />
        </Reveal>

        {/* Banner II·A: Smart Text to PDF Engine */}
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-[#262a35]/45 backdrop-blur-2xl border border-white/[0.11] hover:border-white/20 transition-colors p-6 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_28px_70px_rgba(0,0,0,0.55)]">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-ilred/20 blur-[110px]" />
            <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-serif tracking-[0.22em] text-ilred">II · A</span>
                  <span className="h-px w-5 bg-white/15" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                    Pure Vector Engine
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Smart Text to PDF Studio
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Paste unformatted notes, call lists, or raw data — our browser-native layout engine automatically builds executive headers, balanced paragraphs, repeating multi-page tables, and status badges without external APIs.
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5 pt-1 text-xs text-gray-300">
                  {[
                    'Auto-detects space, dash, CSV & pipe tables',
                    'Multi-page repeating table headers',
                    'Selectable Vector PDF + Unicode HD fallback',
                    'Live exact WYSIWYG canvas preview',
                  ].map((pt) => (
                    <div key={pt} className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2">
                  <Link
                    to="/text-to-pdf"
                    onClick={(e) => openProtected(e, '/text-to-pdf', 'Text to PDF')}
                    className="group inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-semibold px-5 py-2.5 rounded-xl border border-white/20 shadow-[0_0_22px_rgba(229,50,45,0.35)] transition-all"
                  >
                    <FileText size={14} />
                    <span>Open Text to PDF Studio</span>
                    <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Animated Architectural Document Preview */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-2xl bg-[#252933]/70 border border-white/[0.12] p-5 space-y-3 shadow-2xl">
                  <div className="fp-scan-beam pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-transparent via-ilred/15 to-transparent" />

                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-ilred animate-pulse" />
                      <span className="text-xs font-semibold text-white">Executive Document Output</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400">A4 · VECTOR</span>
                  </div>

                  <div className="p-3 rounded-xl bg-ilred/[0.08] border-l-2 border-ilred">
                    <p className="text-xs font-bold text-white">Quarterly Operations Report</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">Auto-Formatted Header · Date Pill · 24 Records</p>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-white/10 text-[10px] font-mono">
                    <div className="grid grid-cols-3 bg-ilred/85 text-white font-bold px-3 py-1.5">
                      <span>MODULE</span><span>ENGINE</span><span>STATUS</span>
                    </div>
                    <div className="grid grid-cols-3 px-3 py-2 bg-white/[0.03] hover:bg-white/[0.06] text-gray-300 border-t border-white/10 transition-colors">
                      <span>Tables</span><span>Auto-Grid</span><span className="text-emerald-400">Active</span>
                    </div>
                    <div className="grid grid-cols-3 px-3 py-2 bg-white/[0.01] hover:bg-white/[0.06] text-gray-300 border-t border-white/10 transition-colors">
                      <span>Pages</span><span>Multi-Break</span><span className="text-emerald-400">Synced</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Banner II·B: Interactive ATS Resume Builder Studio */}
        <Reveal delay={80}>
          <div className="relative overflow-hidden rounded-3xl bg-[#262a35]/45 backdrop-blur-2xl border border-white/[0.11] hover:border-white/20 transition-colors p-6 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_28px_70px_rgba(0,0,0,0.55)]">
            <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-[110px]" />
            <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 order-2 lg:order-1">
                <div className="rounded-2xl bg-[#252933]/70 border border-white/[0.12] p-5 space-y-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Live ATS Readiness</span>
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      {activeResume.score} / 100 · ATS Ready
                    </span>
                  </div>

                  <div className="relative w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${activeResume.score}%` }}
                      className="relative h-full rounded-full bg-gradient-to-r from-ilred via-amber-400 to-emerald-400 transition-all duration-500 overflow-hidden"
                    >
                      <div className="fp-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                    {RESUME_PREVIEWS.map((tpl, idx) => {
                      const isSel = activeResumeIdx === idx;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setActiveResumeIdx(idx)}
                          className={`p-2.5 rounded-xl border transition-all duration-200 ${
                            isSel
                              ? 'bg-ilred/15 border-ilred/75 text-white shadow-[0_0_16px_rgba(229,50,45,0.22)]'
                              : 'bg-white/[0.03] border-white/10 text-gray-400 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          <span className={`block font-serif mb-1 ${isSel ? 'text-ilred' : 'text-white/35'}`}>
                            {tpl.roman}
                          </span>
                          <span className="font-semibold block truncate">{tpl.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-gray-400 pt-2 border-t border-white/10">
                    <span className="truncate">{activeResume.layoutHint}</span>
                    <span className="text-emerald-400 font-mono shrink-0 ml-2">PDF 1.4</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 order-1 lg:order-2 space-y-4">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-serif tracking-[0.22em] text-ilred">II · B</span>
                  <span className="h-px w-5 bg-white/15" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-red-300">
                    Career Studio
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Prompt-to-Resume ATS Builder
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  Describe your background in plain text to generate a structured resume instantly, refine every section in the tabbed editor, audit your ATS score in real time, and export crisp selectable vector PDFs.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Link
                    to={`/resume-builder?mode=prompt&tpl=${activeResume.id}`}
                    onClick={(e) => openProtected(e, `/resume-builder?mode=prompt&tpl=${activeResume.id}`, 'Prompt to Resume')}
                    className="group inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-semibold px-5 py-2.5 rounded-xl border border-white/20 shadow-[0_0_22px_rgba(229,50,45,0.35)] transition-all"
                  >
                    <FileBadge2 size={14} />
                    <span>Launch {activeResume.name}</span>
                    <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                  <Link
                    to="/resume-builder?mode=editor&tpl=ats"
                    onClick={(e) => openProtected(e, '/resume-builder?mode=editor&tpl=ats', 'ATS Classic Template')}
                    className="inline-flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.12] text-white text-xs font-medium px-4 py-2.5 rounded-xl border border-white/15 transition-all"
                  >
                    Manual Editor
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Banner II·I / II·II / II·III: Creative Media Suite */}
        <div className="grid md:grid-cols-3 gap-4 pt-2">
          {MEDIA_STUDIOS.map(({ roman, title, tag, to, icon: Icon, desc, specs }, idx) => {
            const locked = !isLoggedIn && !isRouteUnlocked(to);
            return (
              <Reveal key={to} delay={idx * 90}>
                <Link
                  to={to}
                  onClick={(e) => openProtected(e, to, title)}
                  className="group relative h-full flex flex-col justify-between p-6 rounded-3xl bg-[#262a35]/40 backdrop-blur-2xl border border-white/[0.1] hover:border-ilred/55 transition-all duration-300 hover:-translate-y-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -bottom-3 right-4 font-serif text-7xl font-light text-white/[0.025] group-hover:text-ilred/[0.08] transition-colors duration-500"
                  >
                    {roman}
                  </span>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/15 group-hover:border-ilred/50 group-hover:bg-ilred/10 flex items-center justify-center text-ilred transition-all">
                        <Icon size={20} />
                      </div>
                      <span className="font-serif text-xs tracking-[0.22em] text-white/35 group-hover:text-ilred transition-colors">
                        II · {roman}
                      </span>
                    </div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-400/90">{tag}</p>
                    <h4 className="text-lg font-bold text-white mt-1 flex items-center justify-between">
                      <span>{title}</span>
                      <span className="inline-flex items-center gap-1.5 text-white/35 group-hover:text-ilred transition-colors">
                        {locked && <Lock size={12} className="text-white/25 group-hover:text-ilred" />}
                        <ArrowUpRight size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </span>
                    </h4>
                    <p className="text-xs text-gray-400 mt-2 leading-relaxed">{desc}</p>
                  </div>

                  <div className="relative z-10 mt-5 pt-4 border-t border-white/[0.08] space-y-1.5">
                    {specs.map((s) => (
                      <p key={s} className="text-[11px] text-gray-300 flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full bg-ilred/85" />
                        <span>{s}</span>
                      </p>
                    ))}
                  </div>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-ilred via-red-400 to-transparent scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500" />
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ==================== SECTION III: WORK YOUR WAY ==================== */}
      <section id="section-iii" className="relative z-10 max-w-6xl mx-auto px-4 py-14 scroll-mt-16">
        <Reveal>
          <SectionHeader
            roman="III"
            eyebrow="Cross-Platform Design"
            title="Work Seamlessly Across Every Environment"
            subtitle="Consistent frosted dark workspaces engineered for speed whether you are at a workstation, on mobile, or collaborating with a team."
          />
        </Reveal>

        <div className="grid md:grid-cols-3 gap-5">
          {WORKFLOW_PILLARS.map(({ roman, icon: Icon, title, desc }, idx) => (
            <Reveal key={title} delay={idx * 90}>
              <div className="group relative h-full p-7 rounded-3xl bg-[#262a35]/40 backdrop-blur-2xl border border-white/[0.09] hover:border-white/20 transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] overflow-hidden">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/15 group-hover:border-ilred/50 flex items-center justify-center text-ilred transition-colors">
                    <Icon size={20} />
                  </div>
                  <span className="font-serif text-sm tracking-[0.22em] text-white/30 group-hover:text-ilred transition-colors">
                    {roman}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
                <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ==================== SECTION IV: ARCHITECTURE & ACCESS BANNER ==================== */}
      <section id="section-iv" className="relative z-10 max-w-6xl mx-auto px-4 pt-6 pb-20 scroll-mt-16">
        <Reveal>
          <SectionHeader
            roman="IV"
            eyebrow="Standards & Security"
            title="Built on Privacy & Speed"
            subtitle="Every technical decision prioritizes user privacy, crisp vector output, and uninterrupted local productivity."
          />
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {ARCHITECTURE_SPECS.map(({ roman, icon: Icon, title, desc }, idx) => (
            <Reveal key={title} delay={idx * 70}>
              <div className="group h-full p-5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] backdrop-blur-xl border border-white/[0.09] hover:border-white/20 transition-all duration-300 space-y-3">
                <div className="flex items-center justify-between">
                  <Icon size={18} className="text-emerald-400" />
                  <span className="font-serif text-xs text-white/30 group-hover:text-ilred tracking-[0.22em] transition-colors">
                    {roman}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white">{title}</h4>
                <p className="text-xs text-gray-400 leading-relaxed">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Final Dark Glass Call-to-Action Banner */}
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ilred/20 via-neutral-950/90 to-emerald-500/15 backdrop-blur-2xl border border-white/15 p-8 sm:p-12 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_28px_70px_rgba(0,0,0,0.6)]">
            <div className="pointer-events-none absolute inset-x-12 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-ilred to-transparent" />
            <span className="font-serif text-xs tracking-[0.3em] text-ilred uppercase">
              Adtech Corp Suite · MMXXVI
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-3 tracking-tight">
              Everything in One Workspace.
            </h2>
            <p className="text-sm text-gray-300 max-w-xl mx-auto mt-3 leading-relaxed">
              Crisp vector PDFs, custom digital signatures, and reusable tool workflows in one professional workspace.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-6 mt-6 mb-8 text-xs font-medium text-gray-200">
              {[
                'Unlimited Edits & Exports',
                'Crisp Output',
                'Private Browser Processing',
              ].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-400" /> {item}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isLoggedIn ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-sm font-semibold px-7 py-3.5 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_25px_rgba(229,50,45,0.45)] transition-all"
              >
                <Layers size={16} />
                <span>{isLoggedIn ? 'Open Workspace Dashboard' : 'Create Account'}</span>
              </Link>
              <Link
                to="/edit"
                onClick={(e) => openProtected(e, '/edit', 'Edit PDF')}
                className="inline-flex items-center gap-2 bg-white/[0.07] hover:bg-white/15 text-white text-sm font-medium px-7 py-3.5 rounded-xl border border-white/15 transition-all"
              >
                <span>Start Editing PDFs</span>
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}