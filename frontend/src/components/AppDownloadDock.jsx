import { useEffect, useState } from 'react';
import { Download, X, CheckCircle2, Sparkles } from 'lucide-react';

// 1) Yahan apna GitHub Release APK link ya '/AdtechCorp.apk' daalein
const ANDROID_APK_URL = 'https://github.com/dograaditya711-sys/Adtech-Corp2.0/releases/download/v1.0/AdtechCorp.apk.apk'; 
const ANDROID_APK_NAME = 'AdtechCorp-App.apk';

// 2) Agar Windows .exe hai to link daalein, warna '' chhod dein (1-click Windows PWA install chalega)
const WINDOWS_APP_URL = '';

function AndroidIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.523 15.341a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8m-11.046 0a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8m11.405-6.02 1.897-3.285a.4.4 0 0 0-.146-.545.4.4 0 0 0-.545.146l-1.922 3.33a11.83 11.83 0 0 0-5.166-1.158c-1.84 0-3.588.416-5.166 1.158L4.912 5.637a.4.4 0 0 0-.545-.146.4.4 0 0 0-.146.545L6.118 9.32C2.963 11.044.84 14.234.5 18h23c-.34-3.766-2.463-6.956-5.618-8.679" />
    </svg>
  );
}

function WindowsIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3 5.55 10.35 4.5v7.1H3V5.55zm8.25-1.18L21 3v8.6h-9.75V4.37zM3 12.4h7.35v7.1L3 18.45V12.4zm8.25 0H21V21l-9.75-1.37V12.4z" />
    </svg>
  );
}

export default function AppDownloadDock() {
  const [open, setOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [winNote, setWinNote] = useState('');

  // Agar user already Android APK (Capacitor) ke andar hai to dock hide rakhein
  const isNativeApp =
    typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (isNativeApp) return null;

  const handleWindowsClick = async () => {
    if (WINDOWS_APP_URL) {
      const a = document.createElement('a');
      a.href = WINDOWS_APP_URL;
      a.download = 'AdtechCorp-Setup.exe';
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setWinNote('Installing Windows App...');
        setDeferredPrompt(null);
      }
      return;
    }

    setWinNote('Chrome/Edge address bar mein Install App icon par click karein.');
    setTimeout(() => setWinNote(''), 4000);
  };

  return (
    <>
      <style>{`
        @keyframes adtechFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        .adtech-dock-float {
          animation: adtechFloat 3.2s ease-in-out infinite;
        }
      `}</style>

      {/* Left-middle hanging animated dock */}
      <div
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="fixed left-0 top-1/2 -translate-y-1/2 z-50 flex items-center"
      >
        {/* Sliding Glass Card */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            open ? 'w-64 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-4 pointer-events-none'
          }`}
        >
          <div className="w-64 rounded-r-2xl bg-neutral-950/92 backdrop-blur-2xl border border-l-0 border-white/15 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.75)] relative">
            <div className="pointer-events-none absolute inset-x-4 top-0 h-[1.5px] bg-gradient-to-r from-ilred via-emerald-400 to-transparent" />

            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <Sparkles size={13} className="text-ilred" />
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                  Get Adtech App
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
                aria-label="Close download panel"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Android APK Download Button */}
              <a
  href={ANDROID_APK_URL}
  download={ANDROID_APK_NAME}
  target="_blank"
  rel="noopener noreferrer"
  className="group flex items-center gap-3 w-full p-2.5 rounded-xl bg-gradient-to-r from-emerald-500/20 to-emerald-500/5 hover:from-emerald-500/35 hover:to-emerald-500/15 border border-emerald-400/35 text-white transition-all"
>
                <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0 group-hover:scale-105 transition-transform">
                  <AndroidIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white leading-tight">Android App</p>
                  <p className="text-[10px] text-emerald-300 mt-0.5">Download APK · Free</p>
                </div>
                <Download size={14} className="text-emerald-300 shrink-0" />
              </a>

              {/* Windows App Button */}
              <button
                type="button"
                onClick={handleWindowsClick}
                className="group flex items-center gap-3 w-full p-2.5 rounded-xl bg-gradient-to-r from-ilred/20 to-white/[0.04] hover:from-ilred/35 hover:to-white/[0.09] border border-ilred/40 text-left text-white transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-ilred/20 border border-ilred/45 flex items-center justify-center text-red-300 shrink-0 group-hover:scale-105 transition-transform">
                  <WindowsIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white leading-tight">Windows App</p>
                  <p className="text-[10px] text-gray-300 mt-0.5">
                    {WINDOWS_APP_URL ? 'Download .EXE' : 'Install Desktop App'}
                  </p>
                </div>
                <Download size={14} className="text-red-300 shrink-0" />
              </button>
            </div>

            {winNote && (
              <p className="mt-2.5 text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                <CheckCircle2 size={12} className="shrink-0 mt-0.5" />
                <span>{winNote}</span>
              </p>
            )}
          </div>
        </div>

        {/* Hanging Aesthetic Tab Trigger */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Download Adtech Corp App"
          className={`adtech-dock-float group relative flex flex-col items-center gap-2 py-3.5 px-2.5 rounded-r-2xl bg-neutral-950/90 backdrop-blur-2xl border border-l-0 border-white/20 shadow-[0_12px_35px_rgba(229,50,45,0.28)] hover:border-ilred/70 transition-all ${
            open ? 'opacity-0 pointer-events-none w-0 px-0 overflow-hidden' : 'opacity-100'
          }`}
        >
          <span className="absolute left-0 inset-y-3 w-[3px] rounded-r-full bg-gradient-to-b from-ilred via-amber-400 to-emerald-400" />
          <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400">
            <AndroidIcon className="w-4 h-4" />
          </span>
          <span className="w-7 h-7 rounded-lg bg-ilred/15 border border-ilred/40 flex items-center justify-center text-red-400">
            <WindowsIcon className="w-3.5 h-3.5" />
          </span>
          <span
            className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-gray-200 group-hover:text-white"
            style={{ writingMode: 'vertical-rl' }}
          >
            GET APP
          </span>
        </button>
      </div>
    </>
  );
}