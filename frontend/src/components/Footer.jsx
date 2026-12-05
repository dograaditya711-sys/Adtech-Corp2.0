import Logo from './Logo';
import { Link } from 'react-router-dom';
import {
  Image,
  Video,
  Music,
  ShieldCheck,
  Clock,
  Lock,
  ArrowUp,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { TOOLS } from '../lib/tools';

const MEDIA_LINKS = [
  { label: 'Image Editor', to: '/image-editor', icon: Image },
  { label: 'Video Editor', to: '/video-editor', icon: Video },
  { label: 'Audio Editor', to: '/audio-editor', icon: Music },
];

const GLASS_BLOCK =
  'relative overflow-hidden rounded-2xl p-6 bg-white/[0.06] backdrop-blur-xl border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_12px_36px_rgba(0,0,0,0.35)] hover:bg-white/[0.1] hover:border-ilred/50 hover:-translate-y-1 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_18px_42px_rgba(229,50,45,0.18)] transition-all duration-300';

export default function Footer() {
  const year = new Date().getFullYear();

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const organizeAndEdit = TOOLS.filter((t) => t.category !== 'Convert');
  const convertTools = TOOLS.filter((t) => t.category === 'Convert');

  return (
    <footer className="relative overflow-hidden bg-neutral-950/65 backdrop-blur-2xl backdrop-saturate-150 text-gray-200 border-t border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
      {/* Scoped animations for floating glass glow & top shimmer */}
      <style>{`
        @keyframes footerOrbOne {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(70px, -28px) scale(1.15); }
        }
        @keyframes footerOrbTwo {
          0%, 100% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-65px, 24px) scale(1.12); }
        }
        @keyframes footerShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(250%); }
        }
      `}</style>

      {/* Animated Ambient Glass Background Orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          style={{ animation: 'footerOrbOne 11s ease-in-out infinite' }}
          className="absolute -top-24 left-[8%] w-80 h-80 rounded-full bg-ilred/30 blur-[110px]"
        />
        <div
          style={{ animation: 'footerOrbTwo 14s ease-in-out infinite' }}
          className="absolute -bottom-28 right-[10%] w-96 h-96 rounded-full bg-emerald-500/20 blur-[120px]"
        />
        <div
          style={{ animation: 'footerOrbOne 16s ease-in-out infinite reverse' }}
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-white/10 blur-[100px]"
        />
        {/* Subtle Glass Grid Pattern */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
      </div>

      {/* Animated Top Glass Specular Shimmer */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden">
        <div
          style={{ animation: 'footerShimmer 5.5s linear infinite' }}
          className="w-2/5 h-full bg-gradient-to-r from-transparent via-ilred to-transparent"
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/[0.08] to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8">
        {/* Animated Frosted Glass Blocks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5 pb-8">
          {/* Block 1: Brand & Promise */}
          <div className={`${GLASS_BLOCK} lg:col-span-4 flex flex-col justify-between space-y-5`}>
            <div className="space-y-4">
              <Link
                to="/"
                onClick={scrollTop}
                className="inline-flex items-center gap-2 font-bold text-2xl drop-shadow-sm"
              >
                <Logo size="lg" />
              </Link>

              <p className="text-sm text-gray-300/90 leading-relaxed">
                All-in-one PDF, Image, Video, and Audio toolkit for professional document and media work.
              </p>
            </div>

            {/* Glass Trust Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Clock size={13} className="text-ilred" /> Auto-Delete in 2h
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Lock size={13} className="text-sky-400" /> Privacy First
              </span>
            </div>
          </div>

          {/* Block 2: PDF Tools */}
          <div className={`${GLASS_BLOCK} lg:col-span-3`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
              <FileText size={14} className="text-ilred" /> PDF Tools
            </h3>
            <ul className="space-y-1.5 text-sm">
              {organizeAndEdit.map(({ id, label, to }) => (
                <li key={id}>
                  <Link
                    to={to}
                    onClick={scrollTop}
                    className="group flex items-center justify-between py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all"
                  >
                    <span>{label}</span>
                    <ArrowUpRight
                      size={13}
                      className="text-ilred opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Block 3: Convert & Media Studio */}
          <div className={`${GLASS_BLOCK} lg:col-span-3 flex flex-col justify-between gap-6`}>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3.5">
                Convert PDF
              </h3>
              <ul className="space-y-1.5 text-sm">
                {convertTools.length > 0 ? (
                  convertTools.map(({ id, label, to }) => (
                    <li key={id}>
                      <Link
                        to={to}
                        onClick={scrollTop}
                        className="group flex items-center justify-between py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all"
                      >
                        <span>{label}</span>
                        <ArrowUpRight
                          size={13}
                          className="text-ilred opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                        />
                      </Link>
                    </li>
                  ))
                ) : (
                  <>
                    <li><Link to="/jpg-to-pdf" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">JPG to PDF</Link></li>
                    <li><Link to="/convert-to-word" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">PDF to Word</Link></li>
                    <li><Link to="/convert-to-excel" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">PDF to Excel</Link></li>
                  </>
                )}
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Media Tools
              </h3>
              <ul className="space-y-1.5 text-sm">
                {MEDIA_LINKS.map(({ label, to, icon: Icon }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      onClick={scrollTop}
                      className="flex items-center gap-2 py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 hover:translate-x-1 transition-all"
                    >
                      <Icon size={14} className="text-ilred shrink-0" />
                      <span>{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Block 4: Company, Legal & Account */}
          <div className={`${GLASS_BLOCK} lg:col-span-2 flex flex-col justify-between gap-6`}>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3.5">
                Legal
              </h3>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <Link to="/" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">
                    Terms & Conditions
                  </Link>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                Account
              </h3>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <Link to="/login" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" onClick={scrollTop} className="block py-1 px-2 -mx-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-all">
                    Sign up
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Glass Copyright Strip */}
        <div className="rounded-2xl px-5 py-4 bg-white/[0.05] backdrop-blur-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-300">
          <p>
            © {year} <span className="text-white font-semibold">Adtech Corp</span>. All rights reserved. 
          </p>

          <div className="flex items-center gap-5">
            <Link to="/privacy" onClick={scrollTop} className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link to="/terms" onClick={scrollTop} className="hover:text-white transition-colors">
              Terms
            </Link>
            <button
              type="button"
              onClick={scrollTop}
              aria-label="Back to top"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-ilred text-white border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-all"
            >
              <ArrowUp size={13} /> Top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}