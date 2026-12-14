import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GripHorizontal,
  X,
  Minimize2,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  Trash2,
  ExternalLink,
  Square,
} from 'lucide-react';
import { useTasks, triggerDeviceDownload } from '../context/TaskContext';
import { cacheGet } from '../lib/cache';

const POS_KEY = 'adtech_widget_pos';

function getInitialPos() {
  if (typeof window === 'undefined') return { x: 20, y: 100 };
  try {
    const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
      return {
        x: Math.min(Math.max(12, saved.x), Math.max(12, window.innerWidth - 72)),
        y: Math.min(Math.max(76, saved.y), Math.max(76, window.innerHeight - 72)),
      };
    }
  } catch { /* ignore */ }
  return {
    x: Math.max(12, window.innerWidth - 76),
    y: Math.max(76, window.innerHeight - 84),
  };
}

export default function FloatingTaskWidget() {
  const navigate = useNavigate();
  const { tasks, hasRunning, cancelTask, removeTask, clearAllCache } = useTasks();

  const [minimized, setMinimized] = useState(true);
  const [closeBlocked, setCloseBlocked] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [pos, setPos] = useState(getInitialPos);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const posRef = useRef(pos);
  posRef.current = pos;

  const dragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
  });
  const cardRef = useRef(null);
  const prevStatusRef = useRef(null);

  const pushToast = useCallback((type, title, message, route) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, type, title, message, route }, ...prev].slice(0, 3));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    if (prevStatusRef.current === null) {
      const initMap = new Map();
      tasks.forEach((t) => initMap.set(t.id, t.status));
      prevStatusRef.current = initMap;
      return;
    }

    const prevMap = prevStatusRef.current;
    const runningNow = tasks.filter((t) => t.status === 'running').length;

    tasks.forEach((task) => {
      const prevStatus = prevMap.get(task.id);
      if (!prevStatus) {
        if (task.status === 'running') {
          pushToast('running', `${runningNow} task(s) running`, task.title, task.route);
        } else if (task.status === 'done') {
          pushToast('done', 'Task complete!', task.title, task.route);
        }
      } else if (prevStatus !== 'done' && task.status === 'done') {
        pushToast('done', 'Download Ready!', `${task.title} saved & cached`, task.route);
      } else if (prevStatus !== 'error' && task.status === 'error') {
        pushToast('error', 'Task failed', task.detail || task.title, task.route);
      }
    });

    const nextMap = new Map();
    tasks.forEach((t) => nextMap.set(t.id, t.status));
    prevStatusRef.current = nextMap;
  }, [tasks, pushToast]);

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!hasRunning) setCloseBlocked(false);
  }, [hasRunning]);

  const panelW = minimized ? 60 : Math.min(350, viewport.w - 16);
  const panelH = minimized ? 60 : Math.min(370, viewport.h - 90);
  const displayX = Math.min(Math.max(8, pos.x), Math.max(8, viewport.w - panelW - 8));
  const displayY = Math.min(Math.max(72, pos.y), Math.max(72, viewport.h - panelH - 8));

  const onPointerDown = (e) => {
    if (!minimized && e.target.closest('button')) return;
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - displayX,
      offsetY: e.clientY - displayY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.dragging) return;
    const dist = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
    if (dist > 5) dragRef.current.moved = true;
    if (!dragRef.current.moved) return;

    const w = cardRef.current?.offsetWidth || panelW;
    const h = cardRef.current?.offsetHeight || panelH;
    setPos({
      x: Math.min(Math.max(8, e.clientX - dragRef.current.offsetX), Math.max(8, viewport.w - w - 8)),
      y: Math.min(Math.max(72, e.clientY - dragRef.current.offsetY), Math.max(72, viewport.h - h - 8)),
    });
  };

  const onPointerUp = (e) => {
    const wasDragging = dragRef.current.dragging;
    const wasMoved = dragRef.current.moved;
    dragRef.current.dragging = false;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (wasDragging && wasMoved) {
      try {
        localStorage.setItem(POS_KEY, JSON.stringify(posRef.current));
      } catch { /* ignore */ }
    } else if (wasDragging && !wasMoved && minimized) {
      setMinimized(false);
    }
  };

  const handleCloseOrMinimize = () => {
    if (hasRunning) {
      setCloseBlocked(true);
      setMinimized(false);
      return;
    }
    setMinimized(true);
  };

  const handleDeleteAll = async () => {
    const msg = hasRunning
      ? 'Saare running tasks band karke cache clear karna hai?'
      : 'Clear all cached data and task history?';
    if (window.confirm(msg)) {
      await clearAllCache(true);
      setCloseBlocked(false);
      setMinimized(true);
    }
  };

  const openTaskLocation = (task) => {
    if (task?.route) navigate(task.route);
    setMinimized(true);
  };

  const downloadOutput = async (e, o, btnKey, route) => {
    e.stopPropagation();
    if (savingKey === btnKey) return;
    setSavingKey(btnKey);
    try {
      if (o.cacheKey) {
        const blob = await cacheGet(o.cacheKey);
        if (!blob) {
          alert('Cached file not found.');
          return;
        }
        await triggerDeviceDownload(blob, o.name, route);
        return;
      }
      if (o.url) {
        await triggerDeviceDownload(o.url, o.name, route);
      }
    } finally {
      setSavingKey(null);
    }
  };

  if (tasks.length === 0 && toasts.length === 0) return null;

  const runningTasks = tasks.filter((t) => t.status === 'running');
  const runningCount = runningTasks.length;
  const avgPct = runningCount
    ? Math.round(runningTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / runningCount)
    : 100;

  return (
    <>
      {/* Glassy Toastr Notifications */}
      {toasts.length > 0 && (
        <div className="fixed top-20 right-4 z-[1050] flex flex-col gap-2 w-72 max-w-[calc(100vw-2rem)] pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              onClick={() => {
                if (toast.route) navigate(toast.route);
                else setMinimized(false);
                dismissToast(toast.id);
              }}
              className={`pointer-events-auto cursor-pointer flex items-start gap-2.5 p-3 rounded-2xl bg-neutral-950/85 backdrop-blur-2xl text-white border shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_16px_40px_rgba(0,0,0,0.45)] transition-colors ${
                toast.type === 'done'
                  ? 'border-emerald-400/50'
                  : toast.type === 'error'
                  ? 'border-red-500/60'
                  : 'border-ilred/60'
              }`}
            >
              {toast.type === 'running' && <Loader2 size={16} className="text-ilred animate-spin shrink-0 mt-0.5" />}
              {toast.type === 'done' && <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />}
              {toast.type === 'error' && <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />}

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold leading-tight text-white">{toast.title}</p>
                <p className="text-[11px] text-gray-300 truncate mt-0.5">{toast.message}</p>
              </div>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast(toast.id);
                }}
                className="text-white/50 hover:text-white shrink-0"
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Draggable Floating Box / Panel */}
      {tasks.length > 0 &&
        (minimized ? (
          <div
            ref={cardRef}
            role="button"
            tabIndex={0}
            title={
              hasRunning
                ? `${runningCount} task(s) running (${avgPct}%) — Click to view`
                : `${tasks.length} cached task(s) — Click to open`
            }
            style={{ left: `${displayX}px`, top: `${displayY}px` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setMinimized(false);
            }}
            className={`fixed z-[1000] w-[58px] h-[58px] rounded-2xl flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none bg-neutral-950/80 backdrop-blur-2xl text-white border transition-transform hover:scale-105 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_14px_34px_rgba(0,0,0,0.45)] ${
              hasRunning
                ? 'border-ilred/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_0_24px_rgba(229,50,45,0.4)]'
                : 'border-white/25 hover:border-white/45'
            }`}
          >
            {hasRunning ? (
              <>
                <Loader2 size={20} className="text-ilred animate-spin" />
                <span className="text-[10px] font-bold font-mono text-white/90 mt-0.5 leading-none">
                  {avgPct}%
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 size={20} className="text-emerald-400" />
                <span className="text-[9px] font-semibold text-white/80 mt-0.5 leading-none">Tasks</span>
              </>
            )}

            <span
              className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center border border-neutral-950 shadow ${
                hasRunning ? 'bg-ilred text-white animate-pulse' : 'bg-emerald-500 text-neutral-950'
              }`}
            >
              {hasRunning ? runningCount : tasks.length}
            </span>
          </div>
        ) : (
          <div
            ref={cardRef}
            style={{ left: `${displayX}px`, top: `${displayY}px` }}
            className="fixed z-[1000] w-[350px] max-w-[calc(100vw-16px)] rounded-2xl overflow-hidden bg-neutral-950/90 backdrop-blur-2xl text-white border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_20px_50px_rgba(0,0,0,0.55)]"
          >
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="flex items-center justify-between px-3.5 py-2.5 bg-white/10 border-b border-white/15 cursor-grab active:cursor-grabbing select-none touch-none"
            >
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide">
                <GripHorizontal size={16} className="text-white/60" />
                {hasRunning ? (
                  <Loader2 size={14} className="text-ilred animate-spin" />
                ) : (
                  <CheckCircle2 size={14} className="text-emerald-400" />
                )}
                <span>{hasRunning ? `Active Tasks (${runningCount})` : `Cached Tasks (${tasks.length})`}</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={hasRunning ? 'Stop all tasks & clear cache' : 'Clear all cached data'}
                  onClick={handleDeleteAll}
                  className="p-1 rounded-lg hover:bg-red-500/30 text-white/75 hover:text-red-300 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  title="Minimize"
                  onClick={() => setMinimized(true)}
                  className="p-1 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-colors"
                >
                  <Minimize2 size={14} />
                </button>
                <button
                  type="button"
                  title={hasRunning ? 'Minimize or stop running tasks' : 'Minimize'}
                  onClick={handleCloseOrMinimize}
                  className="p-1 rounded-lg hover:bg-ilred/30 text-white/80 hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {hasRunning && (
              <div
                className={`flex items-center gap-2 px-3.5 py-2 text-xs border-b transition-colors ${
                  closeBlocked
                    ? 'bg-ilred/35 border-ilred text-white font-semibold'
                    : 'bg-amber-500/20 border-white/10 text-amber-200'
                }`}
              >
                <AlertTriangle size={14} className="shrink-0 text-amber-300" />
                <span>
                  {closeBlocked
                    ? 'Task band karne ke liye neeche Stop dabayein, ya minimize karein.'
                    : 'Kisi bhi task ko rokne ke liye Stop button dabayein.'}
                </span>
              </div>
            )}

            <div className="p-3 space-y-2.5 max-h-72 overflow-y-auto">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => openTaskLocation(task)}
                  title={`Open ${task.locationLabel || 'Studio'}`}
                  className="cursor-pointer p-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 hover:border-ilred/60 space-y-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-semibold text-white/90">
                      <span>{task.locationLabel || 'Adtech Corp'}</span>
                      <ExternalLink size={10} className="text-ilred" />
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-mono text-white/80">
                        {task.status === 'error' ? 'Error' : `${Math.round(task.progress)}%`}
                      </span>

                      {task.status === 'running' ? (
                        <button
                          type="button"
                          title="Stop & cancel this task"
                          onClick={(e) => {
                            e.stopPropagation();
                            cancelTask(task.id);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-600/25 hover:bg-red-600 border border-red-500/40 text-[10px] font-bold text-red-300 hover:text-white transition-colors"
                        >
                          <Square size={9} className="fill-current" />
                          Stop
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Remove task"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTask(task.id);
                          }}
                          className="text-white/50 hover:text-white"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs font-semibold text-white truncate">{task.title}</p>

                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, task.progress))}%` }}
                      className={`h-full rounded-full transition-all duration-200 ${
                        task.status === 'error'
                          ? 'bg-red-500'
                          : task.status === 'done'
                          ? 'bg-emerald-400'
                          : 'bg-ilred'
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300">
                    {task.status === 'error' && <AlertCircle size={12} className="text-red-400 shrink-0" />}
                    <span className="truncate">{task.detail}</span>
                  </div>

                  {task.outputs && task.outputs.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {task.outputs.map((o, idx) => {
                        const btnKey = `${task.id}-${idx}`;
                        const isSaving = savingKey === btnKey;
                        return (
                          <button
                            key={btnKey}
                            type="button"
                            disabled={isSaving}
                            onClick={(e) => downloadOutput(e, o, btnKey, task.route)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/90 hover:bg-emerald-500 disabled:opacity-60 text-neutral-950 text-[11px] font-bold transition-colors max-w-full"
                          >
                            {isSaving ? (
                              <Loader2 size={12} className="shrink-0 animate-spin" />
                            ) : (
                              <Download size={12} className="shrink-0" />
                            )}
                            <span className="truncate">
                              {isSaving ? 'Saving...' : `Download ${o.name}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
    </>
  );
}