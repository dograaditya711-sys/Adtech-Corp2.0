import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import {
  notifyDownloadStart,
  notifyDownloadProgress,
  notifyDownloadComplete,
  notifyDownloadFailed,
} from '../lib/downloadNotify';

const isRunning = (s) => s === 'running' || s === 'active' || s === 'pending';
const isDone = (s) => s === 'done' || s === 'completed' || s === 'success';
const isFailed = (s) => s === 'error' || s === 'failed' || s === 'cancelled' || s === 'canceled';

export default function DownloadNotifyBridge() {
  const { tasks } = useTasks();
  const navigate = useNavigate();

  const trackedRef = useRef(new Map());
  const hideTimerRef = useRef(null);
  const [banner, setBanner] = useState(null);

  const showBanner = (next, autoHideMs = 0) => {
    clearTimeout(hideTimerRef.current);
    setBanner(next);
    if (autoHideMs > 0) {
      hideTimerRef.current = setTimeout(() => {
        setBanner((cur) => (cur?.id === next.id ? null : cur));
      }, autoHideMs);
    }
  };

  // Listen to manual notifications from Editor.jsx / Split.jsx
  useEffect(() => {
    const onManual = (e) => {
      const d = e.detail;
      if (!d) return;
      const ms = d.status === 'done' ? 4000 : d.status === 'error' ? 3500 : 0;
      showBanner(d, ms);
    };
    window.addEventListener('adtech-top-banner', onManual);
    return () => {
      clearTimeout(hideTimerRef.current);
      window.removeEventListener('adtech-top-banner', onManual);
    };
  }, []);

  // Automatically bridge all TaskContext downloads/exports to Android Top Notification + Call-Style Pill
  useEffect(() => {
    const list = Array.isArray(tasks) ? tasks : [];
    const tracked = trackedRef.current;

    list.forEach((t) => {
      const prev = tracked.get(t.id);

      if (isRunning(t.status)) {
        const pct = Math.round(t.progress || 0);

        if (!prev) {
          const entry = { notifId: null, lastPct: pct, lastTime: Date.now(), finished: false };
          tracked.set(t.id, entry);

          notifyDownloadStart(t.title || 'Downloading...', {
            detail: t.detail || 'Processing in background...',
            route: t.route,
            skipBanner: true,
          }).then((nid) => {
            entry.notifId = nid;
          });
        } else if (
          prev.notifId &&
          !prev.finished &&
          (Math.abs(pct - prev.lastPct) >= 15 || Date.now() - prev.lastTime >= 2000)
        ) {
          prev.lastPct = pct;
          prev.lastTime = Date.now();
          notifyDownloadProgress(prev.notifId, t.title || 'Downloading...', pct, {
            detail: t.detail,
            route: t.route,
            skipBanner: true,
          });
        }

        showBanner({
          id: t.id,
          status: 'running',
          title: t.title || 'Downloading...',
          detail: t.detail || 'Working in background...',
          progress: pct,
          route: t.route || '',
        });
      } else if (isDone(t.status) && prev && !prev.finished) {
        prev.finished = true;
        if (prev.notifId) {
          notifyDownloadComplete(prev.notifId, t.title || 'File', {
            detail: t.detail || `${t.title || 'File'} is ready!`,
            skipBanner: true,
          });
        }
        showBanner(
          {
            id: t.id,
            status: 'done',
            title: 'Download Complete',
            detail: t.detail || `${t.title || 'File'} is ready!`,
            progress: 100,
            route: t.route || '',
          },
          4000
        );
      } else if (isFailed(t.status) && prev && !prev.finished) {
        prev.finished = true;
        if (prev.notifId) {
          notifyDownloadFailed(prev.notifId, t.detail || 'Download stopped.', {
            skipBanner: true,
          });
        }
        showBanner(
          {
            id: t.id,
            status: 'error',
            title: 'Download Stopped',
            detail: t.detail || 'Cancelled or failed.',
            progress: 0,
            route: t.route || '',
          },
          3500
        );
      }
    });
  }, [tasks]);

  if (!banner) return null;

  const isRun = banner.status === 'running';
  const isOk = banner.status === 'done';

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[92vw] max-w-md pointer-events-auto">
      <div
        onClick={() => banner.route && navigate(banner.route)}
        className={`relative overflow-hidden rounded-2xl px-4 py-3 backdrop-blur-2xl border shadow-[0_18px_45px_rgba(0,0,0,0.65)] transition-all ${
          banner.route ? 'cursor-pointer' : ''
        } ${
          isOk
            ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-100'
            : isRun
            ? 'bg-neutral-950/92 border-ilred/60 text-white'
            : 'bg-red-950/90 border-red-400/50 text-red-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              isOk ? 'bg-emerald-500 text-neutral-950' : isRun ? 'bg-ilred text-white' : 'bg-red-500 text-white'
            }`}
          >
            {isRun ? (
              <Loader2 size={17} className="animate-spin" />
            ) : isOk ? (
              <CheckCircle2 size={17} />
            ) : (
              <AlertCircle size={17} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold truncate flex items-center gap-1.5">
                {isRun && <Download size={12} className="text-ilred shrink-0" />}
                <span className="truncate">{banner.title}</span>
              </p>
              {isRun && banner.progress > 0 && (
                <span className="text-[11px] font-mono font-bold text-ilred shrink-0">
                  {banner.progress}%
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-300 truncate mt-0.5">{banner.detail}</p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setBanner(null);
            }}
            className="p-1 rounded-full hover:bg-white/15 text-gray-300 hover:text-white shrink-0"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>

        {isRun && (
          <div className="mt-2 h-1 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-ilred rounded-full transition-all duration-300"
              style={{ width: `${Math.max(8, banner.progress || 12)}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}