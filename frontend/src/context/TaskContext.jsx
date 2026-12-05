import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api, { BACKEND } from '../lib/api';
import { cacheDel, cacheClearAll } from '../lib/cache';

const TaskContext = createContext(null);
const TASKS_KEY = 'adtech_tasks_v1';
const VIDEO_STATE_KEY = 'adtech_video_state';
export const SOCIAL_DL_STATE_KEY = 'adtech_social_dl_state';
export const AUDIOTUNE_STATE_KEY = 'adtech_audiotune_state';

const TYPE_META = {
  video: { route: '/video-editor', locationLabel: 'Video Editor' },
  audio: { route: '/audio-editor', locationLabel: 'Audio Editor' },
  image: { route: '/image-editor', locationLabel: 'Image Editor' },
};

// Trigger a real browser download into Laptop / Phone Downloads folder
export function triggerDeviceDownload(url, fileName) {
  if (!url) return;
  const a = document.createElement('a');
  a.href = url;
  if (fileName) a.download = fileName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function loadSavedTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((t) =>
      t.status === 'running' && !t.jobId
        ? { ...t, status: 'error', detail: 'Stopped due to page refresh (please run again)' }
        : t
    );
  } catch {
    return [];
  }
}

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState(loadSavedTasks);
  const timersRef = useRef(new Map());

  const hasRunning = tasks.some((t) => t.status === 'running');

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch { /* ignore */ }
  }, [tasks]);

  useEffect(() => {
    if (!hasRunning) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Task is running. Do not close this tab!';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasRunning]);

  const stopJobTimer = useCallback((taskId) => {
    const timer = timersRef.current.get(taskId);
    if (timer) {
      clearInterval(timer);
      timersRef.current.delete(taskId);
    }
  }, []);

  const updateTask = useCallback((id, patch) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const startTask = useCallback(({ title, type = 'video', route, locationLabel, detail = 'Starting...' }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const meta = TYPE_META[type] || { route: '/', locationLabel: 'Adtech Corp' };
    setTasks((prev) => [
      {
        id,
        title,
        type,
        route: route || meta.route,
        locationLabel: locationLabel || meta.locationLabel,
        detail,
        progress: 0,
        status: 'running',
        outputs: [],
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    return id;
  }, []);

  const finishTask = useCallback((id, detail = 'Completed!', outputs = []) => {
    stopJobTimer(id);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, progress: 100, status: 'done', detail, outputs } : t
      )
    );
  }, [stopJobTimer]);

  const failTask = useCallback((id, detail = 'Failed') => {
    stopJobTimer(id);
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'error', detail } : t))
    );
  }, [stopJobTimer]);

  // 1. Existing VideoEditor background poller
  const trackVideoJob = useCallback((taskId, jobId) => {
    stopJobTimer(taskId);
    updateTask(taskId, { jobId, jobKind: 'media' });

    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/media/jobs/${jobId}`);
        const pct = data.pct || 0;
        if (data.status === 'done') {
          const rawOuts = data.outputs || [];
          const widgetOuts = rawOuts.map((o) => ({
            name: o.name,
            url: `${BACKEND}/api/downloader/file/${encodeURIComponent(o.name)}`,
            previewUrl: BACKEND + o.url,
          }));
          try {
            const saved = JSON.parse(localStorage.getItem(VIDEO_STATE_KEY) || 'null');
            if (saved) {
              saved.outs = rawOuts;
              localStorage.setItem(VIDEO_STATE_KEY, JSON.stringify(saved));
            }
          } catch { /* ignore */ }

          finishTask(taskId, 'Video ready for download!', widgetOuts);
          window.dispatchEvent(new CustomEvent('adtech-video-done', { detail: { jobId, outputs: rawOuts } }));
        } else if (data.status === 'error') {
          failTask(taskId, data.error || 'Processing fail ho gayi');
        } else {
          updateTask(taskId, { progress: pct, detail: `Encoding video... ${pct}%` });
        }
      } catch {
        failTask(taskId, 'Connection to the server was lost');
      }
    }, 1500);

    timersRef.current.set(taskId, timer);
  }, [stopJobTimer, updateTask, finishTask, failTask]);

  // 2. Global Downloader poller (SocialDownloader + AudioTune): runs across page changes & auto-saves to Device
  const trackDownloadJob = useCallback((taskId, jobId, opts = {}) => {
    const {
      storageKey = SOCIAL_DL_STATE_KEY,
      autoSave = true,
      openInRingtone = false,
    } = opts;

    stopJobTimer(taskId);
    updateTask(taskId, {
      jobId,
      jobKind: 'downloader',
      storageKey,
      autoSave,
      openInRingtone,
    });

    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/downloader/jobs/${jobId}`);
        if (data.status === 'done') {
          const dlUrl = data.downloadUrl
            ? BACKEND + data.downloadUrl
            : `${BACKEND}/api/downloader/file/${encodeURIComponent(data.fileName)}`;
          const previewUrl = BACKEND + data.url;

          const item = {
            jobId,
            fileName: data.fileName,
            type: data.type || 'video',
            sizeKB: data.sizeKB || 0,
            url: data.url,
            downloadUrl: dlUrl,
            previewUrl,
            completedAt: Date.now(),
          };

          // Persist completed item into that page's localStorage cache
          try {
            const prev = JSON.parse(localStorage.getItem(storageKey) || '{}');
            const history = Array.isArray(prev.history) ? prev.history : [];
            const nextHistory = [item, ...history.filter((x) => x.fileName !== item.fileName)].slice(0, 8);
            localStorage.setItem(
              storageKey,
              JSON.stringify({ ...prev, result: item, history: nextHistory, activeJobId: null })
            );
          } catch { /* ignore */ }

          finishTask(taskId, `${data.fileName} ready!`, [
            { name: data.fileName, url: dlUrl, previewUrl },
          ]);

          // Automatically save to Laptop / Phone Downloads folder (unless loading into ringtone cutter)
          if (autoSave && !openInRingtone) {
            triggerDeviceDownload(dlUrl, data.fileName);
          }

          window.dispatchEvent(
            new CustomEvent('adtech-downloader-done', {
              detail: { jobId, storageKey, item, openInRingtone },
            })
          );
        } else if (data.status === 'error') {
          failTask(taskId, data.error || 'Download fail ho gaya');
        } else {
          updateTask(taskId, {
            progress: data.progress || 15,
            detail: data.detail || 'Downloading...',
          });
        }
      } catch {
        failTask(taskId, 'Server se connection toot gaya');
      }
    }, 1200);

    timersRef.current.set(taskId, timer);
  }, [stopJobTimer, updateTask, finishTask, failTask]);

  // On page refresh, automatically resume running backend jobs
  useEffect(() => {
    tasks.forEach((t) => {
      if (t.status === 'running' && t.jobId && !timersRef.current.has(t.id)) {
        if (t.jobKind === 'downloader') {
          trackDownloadJob(t.id, t.jobId, {
            storageKey: t.storageKey || SOCIAL_DL_STATE_KEY,
            autoSave: t.autoSave !== false,
            openInRingtone: Boolean(t.openInRingtone),
          });
        } else {
          trackVideoJob(t.id, t.jobId);
        }
      }
    });
    return () => {
      timersRef.current.forEach((timer) => clearInterval(timer));
      timersRef.current.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const removeTask = useCallback((id) => {
    stopJobTimer(id);
    setTasks((prev) => {
      const target = prev.find((t) => t.id === id);
      target?.outputs?.forEach((o) => {
        if (o.cacheKey) cacheDel(o.cacheKey).catch(() => {});
      });
      return prev.filter((t) => t.id !== id);
    });
  }, [stopJobTimer]);

  const clearCompleted = useCallback(() => {
    setTasks((prev) => {
      prev.forEach((t) => {
        if (t.status !== 'running') {
          t.outputs?.forEach((o) => {
            if (o.cacheKey) cacheDel(o.cacheKey).catch(() => {});
          });
        }
      });
      return prev.filter((t) => t.status === 'running');
    });
  }, []);

  const clearAllCache = useCallback(async () => {
    if (hasRunning) return false;
    setTasks([]);
    localStorage.removeItem(TASKS_KEY);
    localStorage.removeItem(VIDEO_STATE_KEY);
    localStorage.removeItem(SOCIAL_DL_STATE_KEY);
    localStorage.removeItem(AUDIOTUNE_STATE_KEY);
    await cacheClearAll().catch(() => {});
    window.dispatchEvent(new Event('adtech-cache-cleared'));
    return true;
  }, [hasRunning]);

  return (
    <TaskContext.Provider
      value={{
        tasks,
        hasRunning,
        startTask,
        updateTask,
        finishTask,
        failTask,
        trackVideoJob,
        trackDownloadJob,
        removeTask,
        clearCompleted,
        clearAllCache,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used inside TaskProvider');
  return ctx;
}