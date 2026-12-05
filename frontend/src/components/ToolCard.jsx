import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Lock } from 'lucide-react';
import { useAuth, isRouteUnlocked } from '../context/AuthContext';

export function toRoman(num) {
  const map = [
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, Number(num) || 1);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

const ENGLISH_DESC = {
  merge: 'Combine multiple PDF documents into one ordered file in seconds.',
  split: 'Separate pages or extract ranges into independent PDF documents.',
  extract: 'Pull specific pages out of any PDF into a clean standalone file.',
  delete: 'Remove unwanted or blank pages without affecting layout quality.',
  rotate: 'Fix orientation permanently by rotating pages 90°, 180°, or 270°.',
  compress: 'Shrink PDF file size cleanly while preserving crisp text and clarity.',
  word: 'Convert PDF documents into editable Microsoft Word (.docx) files.',
  excel: 'Extract structured tabular data from PDFs into spreadsheet format.',
  jpg: 'Turn JPG, PNG, and WebP images into a print-ready multi-page PDF.',
  edit: 'Annotate, add text overlays, and customize pages directly in browser.',
  watermark: 'Stamp custom text watermarks across every page for document security.',
  numbers: 'Insert clean, aligned page numbering across your entire document.',
  textToPdf: 'Transform raw notes, paragraphs, and tables into structured vector PDFs.',
  resume: 'Build ATS-ready executive resumes from a simple prompt or live editor.',
};

function resolveToolKey(tool) {
  const probe = `${tool.id || ''} ${tool.to || ''} ${tool.label || ''}`.toLowerCase();
  if (probe.includes('resume')) return 'resume';
  if (probe.includes('text-to-pdf') || probe.includes('text to pdf')) return 'textToPdf';
  if (probe.includes('merge')) return 'merge';
  if (probe.includes('split')) return 'split';
  if (probe.includes('extract')) return 'extract';
  if (probe.includes('delete') || probe.includes('remove')) return 'delete';
  if (probe.includes('rotate')) return 'rotate';
  if (probe.includes('compress')) return 'compress';
  if (probe.includes('word') || probe.includes('docx')) return 'word';
  if (probe.includes('excel') || probe.includes('csv')) return 'excel';
  if (probe.includes('jpg') || probe.includes('image')) return 'jpg';
  if (probe.includes('watermark')) return 'watermark';
  if (probe.includes('number')) return 'numbers';
  if (probe.includes('edit')) return 'edit';
  return 'default';
}

function OriginalToolIcon({ toolKey, FallbackIcon }) {
  const common = {
    viewBox: '0 0 28 28',
    fill: 'none',
    className: 'w-6 h-6 transition-transform duration-300 ease-out group-hover:scale-110',
  };

  switch (toolKey) {
    case 'merge':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="9" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="16" y="4" width="9" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
          <path d="M7.5 16v3.5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V16" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M14 21.5V25m0 0-2.5-2.5M14 25l2.5-2.5" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'split':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="8.5" height="20" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="15.5" y="4" width="8.5" height="20" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
          <path d="M14 3v22" stroke="#E5322D" strokeWidth="1.6" strokeDasharray="2.5 2.5" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.2" fill="#E5322D" />
        </svg>
      );
    case 'extract':
      return (
        <svg {...common}>
          <path d="M7 5h10l4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
          <path d="M11 14h11m0 0-3.2-3.2M22 14l-3.2 3.2" stroke="#E5322D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'delete':
      return (
        <svg {...common}>
          <path d="M5 8h18M10 8V5.5A1.5 1.5 0 0 1 11.5 4h5A1.5 1.5 0 0 1 18 5.5V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M7.5 8l1 14.5A2 2 0 0 0 10.5 24h7a2 2 0 0 0 2-1.5L20.5 8" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
          <path d="M11.5 13l5 5m0-5-5 5" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'rotate':
      return (
        <svg {...common}>
          <rect x="8" y="9" width="12" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
          <path d="M21 7.5A8.5 8.5 0 0 0 7 6.5" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M21 3.5v4h-4" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'compress':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="16" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
          <path d="M14 6.5v5.5m0 0-2.5-2.5M14 12l2.5-2.5" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 21.5V16m0 0-2.5 2.5M14 16l2.5 2.5" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 14h11" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.45" />
        </svg>
      );
    case 'word':
      return (
        <svg {...common}>
          <path d="M6 4h11l5 5v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
          <path d="M9 12.5l1.8 7 2.2-5.2 2.2 5.2 1.8-7" stroke="#60A5FA" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'excel':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="20" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
          <path d="M4 11h20M4 17h20M11 11v12" stroke="#34D399" strokeWidth="1.5" />
          <rect x="4.8" y="5.8" width="18.4" height="4.8" rx="1.5" fill="#34D399" fillOpacity="0.2" />
        </svg>
      );
    case 'jpg':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="20" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
          <circle cx="10" cy="11" r="2" fill="#FBBF24" />
          <path d="M5.5 21l5.5-5.5 3.5 3.2 3.8-4.2L22.5 21" stroke="#FBBF24" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...common}>
          <path d="M6 22h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
          <path d="M17.5 5.5l5 5L11 22H6v-5L17.5 5.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M15 8l5 5" stroke="#E5322D" strokeWidth="1.8" />
        </svg>
      );
    case 'watermark':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="20" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
          <path d="M14 9.2c-2.2 2.8-3.5 4.7-3.5 6.3a3.5 3.5 0 0 0 7 0c0-1.6-1.3-3.5-3.5-6.3Z" stroke="#E5322D" strokeWidth="1.7" fill="#E5322D" fillOpacity="0.2" />
        </svg>
      );
    case 'numbers':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="20" height="20" rx="3" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
          <path d="M11.5 9v10M16.5 9v10M9 12h10M9 16h10" stroke="#E5322D" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'textToPdf':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="20" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8.5 9.5h11M8.5 13.5h7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="8.5" y="16.5" width="11" height="4" rx="1" stroke="#E5322D" strokeWidth="1.5" fill="#E5322D" fillOpacity="0.22" />
        </svg>
      );
    case 'resume':
      return (
        <svg {...common}>
          <rect x="5" y="3.5" width="18" height="21" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="11" cy="10" r="2.2" stroke="#E5322D" strokeWidth="1.6" />
          <path d="M15.5 9h4M15.5 12h3M8.5 16.5h11M8.5 20h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    default:
      return FallbackIcon ? <FallbackIcon size={22} className="text-ilred" /> : null;
  }
}

export default function ToolCard({ tool, index = 1 }) {
  const navigate = useNavigate();
  const { isLoggedIn, showToast } = useAuth();

  const toolKey = resolveToolKey(tool);
  const locked = !isLoggedIn && !isRouteUnlocked(tool.to);
  const englishDesc = tool.englishDesc || ENGLISH_DESC[toolKey] || tool.desc;
  const roman = toRoman(index);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleClick = (e) => {
    if (locked) {
      e.preventDefault();
      showToast(
        'lock',
        `${tool.label} Requires Sign In`,
        'Sign in or create an account to unlock this studio tool.'
      );
      navigate(`/login?next=${encodeURIComponent(tool.to)}`);
    }
  };

  return (
    <Link
      to={tool.to}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      style={{ animationDelay: `${Math.min(index * 40, 480)}ms` }}
      className="fp-card-enter group relative flex flex-col justify-between p-5 rounded-2xl bg-neutral-950/55 backdrop-blur-2xl border border-white/[0.08] hover:border-white/25 hover:bg-neutral-900/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_18px_45px_rgba(0,0,0,0.5)] hover:-translate-y-1.5 transition-all duration-300 ease-out overflow-hidden"
    >
      {/* Interactive Cursor-Follow Spotlight */}
      <div
        className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(229, 50, 45, 0.14), transparent 70%)',
        }}
      />

      {/* Editorial Oversized Background Roman Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute -bottom-3 right-3 font-serif text-6xl font-light tracking-tighter text-white/[0.025] group-hover:text-ilred/[0.08] group-hover:-translate-y-1 transition-all duration-500"
      >
        {roman}
      </span>

      {/* Top Specular Edge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/[0.04] to-transparent" />

      <div className="relative z-10">
        {/* Top Row: Minimal Icon Tile + Refined Serif Roman Index */}
        <div className="flex items-start justify-between gap-2 mb-5">
          <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.11] group-hover:border-ilred/50 group-hover:bg-ilred/[0.08] text-white flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300">
            <OriginalToolIcon toolKey={toolKey} FallbackIcon={tool.icon} />
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            {tool.badge && (
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] px-2 py-0.5 rounded-full bg-white/[0.06] text-gray-300 border border-white/15 group-hover:border-ilred/50 group-hover:text-white transition-colors">
                {tool.badge}
              </span>
            )}
            <span className="font-serif text-xs tracking-[0.2em] text-white/35 group-hover:text-ilred transition-colors duration-300">
              {roman}
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-sm sm:text-[15px] font-semibold text-white/95 group-hover:text-white tracking-tight transition-colors">
          {tool.label}
        </h3>
        <p className="text-xs text-gray-400/90 group-hover:text-gray-300 mt-1.5 leading-relaxed line-clamp-2 transition-colors">
          {englishDesc}
        </p>
      </div>

      {/* Minimal Editorial Footer (No noisy SIGN IN spam) */}
      <div className="relative z-10 mt-6 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[10px] uppercase tracking-[0.18em]">
        <span className="text-gray-500 group-hover:text-gray-400 font-medium transition-colors">
          {tool.category || 'Studio'}
        </span>

        <span className="inline-flex items-center gap-1.5 text-white/35 group-hover:text-white transition-colors">
          {locked && (
            <Lock
              size={11}
              className="text-white/25 group-hover:text-ilred transition-colors"
              title="Member access"
            />
          )}
          <ArrowUpRight
            size={14}
            className="group-hover:text-ilred group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300"
          />
        </span>
      </div>

      {/* Animated Bottom Crimson Hairline Sweep */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-ilred via-red-400 to-transparent scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out" />
    </Link>
  );
}