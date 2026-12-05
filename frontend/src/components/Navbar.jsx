import Logo from './Logo';
import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  Image,
  Video,
  Music,
  Globe,
  BellRing,
  Lock,
  LogOut,
  LayoutGrid,
  Users,
  PenTool,
  GitBranch,
  User,
  Sliders,
} from 'lucide-react';
import { TOOLS, CATEGORIES } from '../lib/tools';
import { useAuth, isRouteUnlocked } from '../context/AuthContext';

const QUICK_PDF = [
  { label: 'Merge PDF', desc: 'Combine multiple files in order', to: '/merge' },
  { label: 'Split PDF', desc: 'Separate pages cleanly', to: '/split' },
  { label: 'Compress PDF', desc: 'Reduce file size without blur', to: '/compress' },
];

const RESUME_ITEMS = [
  { label: 'Prompt to Resume', desc: 'Generate structured resume from text', to: '/resume-builder?mode=prompt', badge: 'PRO' },
  { label: 'Modern Executive', desc: 'Tinted header card & skill pills', to: '/resume-builder?mode=editor&tpl=executive' },
  { label: 'ATS Classic', desc: 'Clean single-column ATS layout', to: '/resume-builder?mode=editor&tpl=ats' },
  { label: 'Split Pro (2-Column)', desc: 'Sidebar + main work layout', to: '/resume-builder?mode=editor&tpl=split' },
];

const VIDEO_ITEMS = [
  { label: 'Video Editor', desc: 'Trim, multi-split, color grade & export', to: '/video-editor', icon: Video },
  { label: 'Social Downloader & Converter', desc: 'YT, IG, FB, X, LinkedIn · 240p–4K & MP3', to: '/social-downloader', icon: Globe, badge: 'NEW' },
];

const AUDIO_ITEMS = [
  { label: 'Audio Editor', desc: 'Waveform trim, split, speed & studio FX', to: '/audio-editor', icon: Music },
  { label: 'AudioTune, Ringtone & MP3', desc: '3-Band EQ, 30s ringtone & YT/Spotify MP3', to: '/audio-tune', icon: BellRing, badge: 'NEW' },
];

const ACCOUNT_MENU = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutGrid },
  { label: 'Profile & Security', to: '/dashboard?tab=profile', icon: User },
  { label: 'Workspace & Team', to: '/dashboard?tab=team', icon: Users },
  { label: 'Signatures', to: '/dashboard?tab=signatures', icon: PenTool },
  { label: 'Workflows', to: '/dashboard?tab=workflows', icon: GitBranch },
  { label: 'Tools & Draft Cache', to: '/dashboard?tab=tools', icon: Sliders },
];

const DROPDOWN_PANEL =
  'relative overflow-hidden bg-[#0c0d12]/95 backdrop-blur-2xl text-white border border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.75)] rounded-2xl';

function MobileAccordion({ title, isOpen, onToggle, children }) {
  return (
    <div className="border-b border-white/[0.08]">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between py-3 text-sm font-medium text-white hover:text-ilred transition-colors"
      >
        <span>{title}</span>
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-ilred' : 'text-white/50'}`}
        />
      </button>
      {isOpen && <div className="pb-3 pl-2 space-y-1">{children}</div>}
    </div>
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const navRef = useRef(null);
  const { user, isLoggedIn, logout, showToast } = useAuth();

  const [pdfOpen, setPdfOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openSection, setOpenSection] = useState('pdf');

  const closeMenus = () => {
    setPdfOpen(false);
    setResumeOpen(false);
    setVideoOpen(false);
    setAudioOpen(false);
    setProfileOpen(false);
  };

  const closeAll = () => {
    closeMenus();
    setMobileOpen(false);
  };

  useEffect(() => {
    closeAll();
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        closeMenus();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeAll();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isLocked = (to) => !isLoggedIn && !isRouteUnlocked(to);

  const handleToolClick = (e, to, label) => {
    if (isLocked(to)) {
      e.preventDefault();
      closeAll();
      showToast(
        'lock',
        `${label} Locked`,
        'Sign in or create an account to unlock this feature.'
      );
      navigate(`/login?next=${encodeURIComponent(to)}`);
      return;
    }
    closeAll();
  };

  const handleLogout = () => {
    closeAll();
    logout();
    navigate('/');
  };

  const byCat = (cat) => TOOLS.filter((t) => t.category === cat);
  const isResumeActive = location.pathname === '/resume-builder';
  const isImageActive = location.pathname === '/image-editor';
  const isVideoActive = ['/video-editor', '/social-downloader'].includes(location.pathname);
  const isAudioActive = ['/audio-editor', '/audio-tune'].includes(location.pathname);

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || 'Member';
  const initial = displayName.charAt(0).toUpperCase();
  const avatarBg = user?.avatarColor || '#E5322D';

  const navItemClass = (active) =>
    `relative flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
      active
        ? 'text-white bg-white/[0.08]'
        : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
    }`;

  return (
    <header ref={navRef} className="sticky top-0 z-[999]">
      {/* Deep Obsidian Glass Layer — Matches #08090d Home & Studio Canvas */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[#08090d]/85 backdrop-blur-xl border-b border-white/[0.07]" />

      <nav className="max-w-7xl mx-auto flex items-center h-16 px-4 sm:px-6 gap-6">
        {/* Brand Wordmark */}
        <Link
          to="/"
          onClick={closeAll}
          className="flex items-center gap-2 font-semibold text-lg tracking-tight shrink-0 whitespace-nowrap"
        >
          <Logo size="md" />
        </Link>

        {/* Subtle Vertical Divider */}
        <span className="hidden lg:block h-4 w-px bg-white/[0.1]" />

        {/* Desktop Navigation */}
        <ul className="hidden lg:flex items-center gap-1 h-full">
          {/* PDF TOOLS DROPDOWN */}
          <li
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              closeMenus();
              setPdfOpen(true);
            }}
            onMouseLeave={() => setPdfOpen(false)}
          >
            <button
              type="button"
              onClick={() => {
                const next = !pdfOpen;
                closeMenus();
                setPdfOpen(next);
              }}
              className={navItemClass(pdfOpen)}
            >
              <span>PDF Tools</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${pdfOpen ? 'rotate-180 text-white' : 'text-zinc-500'}`}
              />
            </button>

            <div
              className={`absolute left-0 top-full pt-2 w-[740px] max-w-[92vw] transition-all duration-200 ease-out origin-top ${
                pdfOpen
                  ? 'opacity-100 visible translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 invisible -translate-y-1.5 scale-[0.98] pointer-events-none'
              }`}
            >
              <div className={`${DROPDOWN_PANEL} p-5`}>
                <div className="relative z-10">
                  {/* Top Quick Cards */}
                  <div className="grid grid-cols-3 gap-2.5 pb-4 mb-4 border-b border-white/[0.08]">
                    {QUICK_PDF.map((item) => {
                      const locked = isLocked(item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={(e) => handleToolClick(e, item.to, item.label)}
                          className="group/card p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:border-white/20 hover:bg-white/[0.06] transition-all"
                        >
                          <div className="flex items-center justify-between text-white font-medium text-sm">
                            <span className="flex items-center gap-1.5">{item.label}</span>
                            {locked ? (
                              <Lock size={13} className="text-zinc-500 group-hover/card:text-ilred transition-colors shrink-0" />
                            ) : (
                              <ArrowUpRight
                                size={14}
                                className="text-zinc-500 group-hover/card:text-white group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 transition-all"
                              />
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 mt-1 font-normal">
                            {locked ? 'Sign in to unlock' : item.desc}
                          </p>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Convert + Categories */}
                  <div className="grid grid-cols-4 gap-5">
                    <div className="border-r border-white/[0.08] pr-4">
                      <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-semibold mb-2.5">
                        Convert PDF
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-zinc-600 mb-1">To PDF</p>
                      <Link
                        to="/text-to-pdf"
                        onClick={(e) => handleToolClick(e, '/text-to-pdf', 'Text to PDF')}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg text-[13px] text-zinc-200 hover:bg-white/[0.06] hover:text-white transition-colors"
                      >
                        <span>Text to PDF</span>
                        {isLocked('/text-to-pdf') ? (
                          <Lock size={12} className="text-zinc-500 shrink-0" />
                        ) : (
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-ilred/90 text-white">NEW</span>
                        )}
                      </Link>
                      <Link
                        to="/jpg-to-pdf"
                        onClick={(e) => handleToolClick(e, '/jpg-to-pdf', 'JPG to PDF')}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg text-[13px] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                      >
                        <span>JPG to PDF</span>
                        {isLocked('/jpg-to-pdf') && <Lock size={12} className="text-zinc-500 shrink-0" />}
                      </Link>

                      <p className="text-[10px] uppercase tracking-wider text-zinc-600 mt-3 mb-1">From PDF</p>
                      <Link
                        to="/convert-to-word"
                        onClick={(e) => handleToolClick(e, '/convert-to-word', 'PDF to Word')}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg text-[13px] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                      >
                        <span>PDF to Word</span>
                        {isLocked('/convert-to-word') && <Lock size={12} className="text-zinc-500 shrink-0" />}
                      </Link>
                      <Link
                        to="/convert-to-excel"
                        onClick={(e) => handleToolClick(e, '/convert-to-excel', 'PDF to Excel')}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg text-[13px] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                      >
                        <span>PDF to Excel</span>
                        {isLocked('/convert-to-excel') && <Lock size={12} className="text-zinc-500 shrink-0" />}
                      </Link>
                    </div>

                    <div className="col-span-3 grid grid-cols-3 gap-5">
                      {CATEGORIES.map((cat) => (
                        <div key={cat}>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-semibold mb-2.5">
                            {cat}
                          </p>
                          <div className="space-y-0.5">
                            {byCat(cat).map(({ id, label, icon: Icon, to }) => {
                              const locked = isLocked(to);
                              return (
                                <Link
                                  key={id}
                                  to={to}
                                  onClick={(e) => handleToolClick(e, to, label)}
                                  className="group/item flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-[13px] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors"
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <Icon size={14} className="text-zinc-500 group-hover/item:text-ilred transition-colors shrink-0" />
                                    <span className="truncate">{label}</span>
                                  </span>
                                  {locked && <Lock size={11} className="text-zinc-600 group-hover/item:text-ilred shrink-0" />}
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </li>

          {/* RESUME BUILDER DROPDOWN */}
          <li
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              closeMenus();
              setResumeOpen(true);
            }}
            onMouseLeave={() => setResumeOpen(false)}
          >
            <Link
              to="/resume-builder"
              onClick={(e) => handleToolClick(e, '/resume-builder', 'Resume Builder')}
              className={navItemClass(resumeOpen || isResumeActive)}
            >
              <span>Resume Builder</span>
              {isLocked('/resume-builder') && <Lock size={11} className="text-zinc-500" />}
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${resumeOpen ? 'rotate-180 text-white' : 'text-zinc-500'}`}
              />
            </Link>

            <div
              className={`absolute left-0 top-full pt-2 w-72 transition-all duration-200 ease-out origin-top ${
                resumeOpen
                  ? 'opacity-100 visible translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 invisible -translate-y-1.5 scale-[0.98] pointer-events-none'
              }`}
            >
              <div className={`${DROPDOWN_PANEL} p-2.5`}>
                <div className="relative z-10 space-y-0.5">
                  {RESUME_ITEMS.map((item) => {
                    const locked = isLocked(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={(e) => handleToolClick(e, item.to, item.label)}
                        className="group/res block p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-white transition-colors">
                            {item.label}
                          </span>
                          {locked ? (
                            <Lock size={12} className="text-zinc-500 group-hover/res:text-ilred shrink-0" />
                          ) : item.badge ? (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-zinc-200 border border-white/15">
                              {item.badge}
                            </span>
                          ) : (
                            <ArrowUpRight size={13} className="text-zinc-500 group-hover/res:text-ilred" />
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-400 font-normal mt-0.5">
                          {locked ? 'Sign in to unlock' : item.desc}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </li>

          {/* IMAGE DIRECT LINK */}
          <li className="h-full flex items-center">
            <Link
              to="/image-editor"
              onClick={(e) => handleToolClick(e, '/image-editor', 'Image Studio')}
              className={navItemClass(isImageActive)}
            >
              <span>Image</span>
              {isLocked('/image-editor') && <Lock size={11} className="text-zinc-500" />}
            </Link>
          </li>

          {/* VIDEO DROPDOWN (Video Editor + Social Downloader & Converter) */}
          <li
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              closeMenus();
              setVideoOpen(true);
            }}
            onMouseLeave={() => setVideoOpen(false)}
          >
            <button
              type="button"
              onClick={() => {
                const next = !videoOpen;
                closeMenus();
                setVideoOpen(next);
              }}
              className={navItemClass(videoOpen || isVideoActive)}
            >
              <span>Video</span>
              {isLocked('/video-editor') && <Lock size={11} className="text-zinc-500" />}
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${videoOpen ? 'rotate-180 text-white' : 'text-zinc-500'}`}
              />
            </button>

            <div
              className={`absolute left-0 top-full pt-2 w-72 transition-all duration-200 ease-out origin-top ${
                videoOpen
                  ? 'opacity-100 visible translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 invisible -translate-y-1.5 scale-[0.98] pointer-events-none'
              }`}
            >
              <div className={`${DROPDOWN_PANEL} p-2.5`}>
                <div className="relative z-10 space-y-0.5">
                  {VIDEO_ITEMS.map(({ label, desc, to, icon: Icon, badge }) => {
                    const locked = isLocked(to);
                    return (
                      <Link
                        key={to}
                        to={to}
                        onClick={(e) => handleToolClick(e, to, label)}
                        className="group/vid flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors"
                      >
                        <Icon size={15} className="text-zinc-400 group-hover/vid:text-ilred transition-colors shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-medium text-white truncate">{label}</span>
                            {locked ? (
                              <Lock size={12} className="text-zinc-500 group-hover/vid:text-ilred shrink-0" />
                            ) : badge ? (
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-ilred/90 text-white shrink-0">
                                {badge}
                              </span>
                            ) : (
                              <ArrowUpRight size={13} className="text-zinc-500 group-hover/vid:text-ilred shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 font-normal mt-0.5">
                            {locked ? 'Sign in to unlock' : desc}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </li>

          {/* AUDIO DROPDOWN (Audio Editor + AudioTune, Ringtone & MP3) */}
          <li
            className="relative h-full flex items-center"
            onMouseEnter={() => {
              closeMenus();
              setAudioOpen(true);
            }}
            onMouseLeave={() => setAudioOpen(false)}
          >
            <button
              type="button"
              onClick={() => {
                const next = !audioOpen;
                closeMenus();
                setAudioOpen(next);
              }}
              className={navItemClass(audioOpen || isAudioActive)}
            >
              <span>Audio</span>
              {isLocked('/audio-editor') && <Lock size={11} className="text-zinc-500" />}
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${audioOpen ? 'rotate-180 text-white' : 'text-zinc-500'}`}
              />
            </button>

            <div
              className={`absolute left-0 top-full pt-2 w-72 transition-all duration-200 ease-out origin-top ${
                audioOpen
                  ? 'opacity-100 visible translate-y-0 scale-100 pointer-events-auto'
                  : 'opacity-0 invisible -translate-y-1.5 scale-[0.98] pointer-events-none'
              }`}
            >
              <div className={`${DROPDOWN_PANEL} p-2.5`}>
                <div className="relative z-10 space-y-0.5">
                  {AUDIO_ITEMS.map(({ label, desc, to, icon: Icon, badge }) => {
                    const locked = isLocked(to);
                    return (
                      <Link
                        key={to}
                        to={to}
                        onClick={(e) => handleToolClick(e, to, label)}
                        className="group/aud flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-white/[0.06] transition-colors"
                      >
                        <Icon size={15} className="text-zinc-400 group-hover/aud:text-ilred transition-colors shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-medium text-white truncate">{label}</span>
                            {locked ? (
                              <Lock size={12} className="text-zinc-500 group-hover/aud:text-ilred shrink-0" />
                            ) : badge ? (
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-ilred/90 text-white shrink-0">
                                {badge}
                              </span>
                            ) : (
                              <ArrowUpRight size={13} className="text-zinc-500 group-hover/aud:text-ilred shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-400 font-normal mt-0.5">
                            {locked ? 'Sign in to unlock' : desc}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </li>
        </ul>

        {/* Right Controls */}
        <div className="ml-auto flex items-center gap-2 shrink-0 h-full">
          {isLoggedIn ? (
            <div
              className="hidden sm:flex relative h-full items-center"
              onMouseEnter={() => {
                closeMenus();
                setProfileOpen(true);
              }}
              onMouseLeave={() => setProfileOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  const next = !profileOpen;
                  closeMenus();
                  setProfileOpen(next);
                }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
                  profileOpen || location.pathname === '/dashboard'
                    ? 'bg-white/[0.1] border-white/25 text-white'
                    : 'bg-white/[0.04] border-white/[0.1] text-zinc-200 hover:bg-white/[0.08] hover:border-white/20'
                }`}
              >
                <span
                  style={{ backgroundColor: avatarBg }}
                  className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                >
                  {initial}
                </span>
                <span className="text-xs font-medium text-white max-w-[120px] truncate">
                  {displayName}
                </span>
                <ChevronDown
                  size={13}
                  className={`text-zinc-400 transition-transform duration-200 ${profileOpen ? 'rotate-180 text-white' : ''}`}
                />
              </button>

              {/* Profile Dropdown */}
              <div
                className={`absolute right-0 top-full pt-2 w-64 transition-all duration-200 ease-out origin-top-right ${
                  profileOpen
                    ? 'opacity-100 visible translate-y-0 scale-100 pointer-events-auto'
                    : 'opacity-0 invisible -translate-y-1.5 scale-[0.98] pointer-events-none'
                }`}
              >
                <div className={`${DROPDOWN_PANEL} p-2.5`}>
                  <div className="relative z-10">
                    <div className="flex items-center gap-3 p-2 pb-3 mb-2 border-b border-white/[0.08]">
                      <span
                        style={{ backgroundColor: avatarBg }}
                        className="w-9 h-9 rounded-xl text-white font-bold text-sm flex items-center justify-center shrink-0"
                      >
                        {initial}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                        <p className="text-[11px] text-zinc-400 truncate">{displayEmail}</p>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      {ACCOUNT_MENU.map(({ label, to, icon: Icon }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={closeAll}
                          className="group/acc flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-colors"
                        >
                          <Icon size={14} className="text-zinc-500 group-hover/acc:text-ilred transition-colors shrink-0" />
                          <span>{label}</span>
                        </Link>
                      ))}
                    </div>

                    <div className="mt-2 pt-2 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                      >
                        <LogOut size={14} />
                        <span>Log out</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 whitespace-nowrap">
              <Link
                to="/login"
                className="text-[13px] font-medium text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="bg-ilred hover:bg-[#cc2925] text-white text-[13px] font-medium px-4 py-1.5 rounded-lg transition-colors whitespace-nowrap"
              >
                Sign up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <div
        className={`lg:hidden overflow-hidden transition-all duration-300 ease-out ${
          mobileOpen ? 'max-h-[calc(100vh-4rem)] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-[#0a0b10]/95 backdrop-blur-2xl text-white border-t border-white/[0.08] max-h-[calc(100vh-4rem)] overflow-y-auto px-4 py-3">
          <MobileAccordion
            title="PDF Tools"
            isOpen={openSection === 'pdf'}
            onToggle={() => setOpenSection((prev) => (prev === 'pdf' ? null : 'pdf'))}
          >
            <div className="grid grid-cols-3 gap-2 py-2">
              {QUICK_PDF.map((item) => {
                const locked = isLocked(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={(e) => handleToolClick(e, item.to, item.label)}
                    className="flex items-center justify-center gap-1 py-2 px-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-white hover:border-white/25"
                  >
                    <span>{item.label}</span>
                    {locked && <Lock size={11} className="text-zinc-500 shrink-0" />}
                  </Link>
                );
              })}
            </div>

            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold pt-2">Convert PDF</p>
            {[
              ['/text-to-pdf', 'Text to PDF'],
              ['/jpg-to-pdf', 'JPG to PDF'],
              ['/convert-to-word', 'PDF to Word'],
              ['/convert-to-excel', 'PDF to Excel'],
            ].map(([to, lbl]) => (
              <Link
                key={to}
                to={to}
                onClick={(e) => handleToolClick(e, to, lbl)}
                className="flex items-center justify-between py-1.5 text-sm text-zinc-300 hover:text-white"
              >
                <span>{lbl}</span>
                {isLocked(to) && <Lock size={12} className="text-zinc-500" />}
              </Link>
            ))}

            {CATEGORIES.map((cat) => (
              <div key={cat} className="pt-2">
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold mb-1">{cat}</p>
                {byCat(cat).map(({ id, label, icon: Icon, to }) => (
                  <Link
                    key={id}
                    to={to}
                    onClick={(e) => handleToolClick(e, to, label)}
                    className="flex items-center justify-between py-1.5 text-sm text-zinc-300 hover:text-white"
                  >
                    <span className="flex items-center gap-2">
                      <Icon size={14} className="text-ilred" /> {label}
                    </span>
                    {isLocked(to) && <Lock size={12} className="text-zinc-500" />}
                  </Link>
                ))}
              </div>
            ))}
          </MobileAccordion>

          <MobileAccordion
            title="Resume Builder"
            isOpen={openSection === 'resume'}
            onToggle={() => setOpenSection((prev) => (prev === 'resume' ? null : 'resume'))}
          >
            {RESUME_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleToolClick(e, item.to, item.label)}
                className="flex items-center justify-between py-1.5 text-sm text-zinc-300 hover:text-white"
              >
                <span>{item.label}</span>
                {isLocked(item.to) && <Lock size={12} className="text-zinc-500" />}
              </Link>
            ))}
          </MobileAccordion>

          <MobileAccordion
            title="Video"
            isOpen={openSection === 'video'}
            onToggle={() => setOpenSection((prev) => (prev === 'video' ? null : 'video'))}
          >
            {VIDEO_ITEMS.map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={(e) => handleToolClick(e, to, label)}
                className="flex items-center justify-between py-1.5 text-sm text-zinc-300 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Icon size={14} className="text-ilred" /> {label}
                </span>
                {isLocked(to) && <Lock size={12} className="text-zinc-500" />}
              </Link>
            ))}
          </MobileAccordion>

          <MobileAccordion
            title="Audio"
            isOpen={openSection === 'audio'}
            onToggle={() => setOpenSection((prev) => (prev === 'audio' ? null : 'audio'))}
          >
            {AUDIO_ITEMS.map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={(e) => handleToolClick(e, to, label)}
                className="flex items-center justify-between py-1.5 text-sm text-zinc-300 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Icon size={14} className="text-ilred" /> {label}
                </span>
                {isLocked(to) && <Lock size={12} className="text-zinc-500" />}
              </Link>
            ))}
          </MobileAccordion>

          <div className="py-2 border-b border-white/[0.08]">
            <Link
              to="/image-editor"
              onClick={(e) => handleToolClick(e, '/image-editor', 'Image Studio')}
              className="flex items-center justify-between py-2.5 px-2 rounded-lg text-sm font-medium text-zinc-200 hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-2.5">
                <Image size={15} className="text-ilred" />
                <span>Image Studio</span>
              </span>
              {isLocked('/image-editor') && <Lock size={13} className="text-zinc-500" />}
            </Link>
          </div>

          {isLoggedIn ? (
            <div className="pt-3 pb-2 space-y-2">
              <div className="flex items-center gap-2.5 px-2">
                <span
                  style={{ backgroundColor: avatarBg }}
                  className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                >
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                  <p className="text-[11px] text-zinc-400 truncate">{displayEmail}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {ACCOUNT_MENU.slice(0, 4).map(({ label, to, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={closeAll}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.05] border border-white/[0.08] text-xs font-medium text-zinc-200"
                  >
                    <Icon size={13} className="text-ilred shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-1.5 text-sm font-medium text-white bg-ilred py-2 rounded-lg"
              >
                <LogOut size={14} /> Log out
              </button>
            </div>
          ) : (
            <div className="sm:hidden pt-4 pb-2 flex items-center gap-3">
              <Link
                to="/login"
                onClick={closeAll}
                className="flex-1 text-center text-sm font-medium text-white border border-white/15 bg-white/[0.05] py-2 rounded-lg"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={closeAll}
                className="flex-1 text-center bg-ilred text-white text-sm font-medium py-2 rounded-lg"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}