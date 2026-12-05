import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Globe,
  Link2,
  Search,
  Download,
  Loader2,
  Film,
  Music,
  RefreshCw,
  Upload,
  AlertCircle,
  CheckCircle2,
  X,
  History,
  Trash2,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { fmtTime } from '../lib/media';
import {
  useTasks,
  SOCIAL_DL_STATE_KEY,
  triggerDeviceDownload,
} from '../context/TaskContext';

const PLATFORMS = ['YouTube', 'Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn'];

const QUALITIES = [
  { val: '240', label: '240p', tag: 'Low' },
  { val: '360', label: '360p', tag: 'Medium' },
  { val: '480', label: '480p', tag: 'SD' },
  { val: '720', label: '720p', tag: 'HD' },
  { val: '1080', label: '1080p', tag: 'Full HD' },
  { val: '1440', label: '2K', tag: '1440p' },
  { val: '2160', label: '4K', tag: 'Ultra HD' },
];

function readSavedState() {
  try {
    return JSON.parse(localStorage.getItem(SOCIAL_DL_STATE_KEY) || '{}');
  } catch {
    return {};
  }
}

export default function SocialDownloader() {
  const [searchParams] = useSearchParams();
  const { tasks, startTask, updateTask, finishTask, failTask, trackDownloadJob } = useTasks();

  const saved = readSavedState();

  const [section, setSection] = useState(saved.section || 'social');
  const [backendStatus, setBackendStatus] = useState(null);

  // Social Downloader state (restored from cache)
  const [url, setUrl] = useState(saved.url || '');
  const [dlType, setDlType] = useState(saved.dlType || 'video');
  const [quality, setQuality] = useState(saved.quality || '1080');
  const [bitrate, setBitrate] = useState(saved.bitrate || '320');
  const [checking, setChecking] = useState(false);
  const [info, setInfo] = useState(saved.info || null);
  const [result, setResult] = useState(saved.result || null);
  const [history, setHistory] = useState(Array.isArray(saved.history) ? saved.history : []);
  const [error, setError] = useState('');

  // Local Video Converter state
  const [convFile, setConvFile] = useState(null);
  const [convFmt, setConvFmt] = useState('mp4');
  const [convRes, setConvRes] = useState('original');
  const [convBusy, setConvBusy] = useState(false);
  const [convOut, setConvOut] = useState(saved.convOut || null);
  const [convErr, setConvErr] = useState('');

  // Live running task synced directly from global TaskContext (works even after leaving & returning)
  const activeTask = tasks.find(
    (t) => t.status === 'running' && t.storageKey === SOCIAL_DL_STATE_KEY
  );
  const busy = Boolean(activeTask);
  const pct = activeTask ? Math.round(activeTask.progress || 0) : 0;
  const detail = activeTask?.detail || '';

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'converter' || tab === 'social') setSection(tab);
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/downloader/health')
      .then(({ data }) => setBackendStatus({ online: true, ytdlpReady: data.ytdlpReady }))
      .catch(() => setBackendStatus({ online: false, ytdlpReady: false }));

    const onDone = (e) => {
      if (e.detail?.storageKey === SOCIAL_DL_STATE_KEY && e.detail.item) {
        const item = e.detail.item;
        setResult(item);
        setHistory((prev) => [item, ...prev.filter((x) => x.fileName !== item.fileName)].slice(0, 8));
      }
    };
    const onCleared = () => {
      setUrl('');
      setInfo(null);
      setResult(null);
      setHistory([]);
      setConvOut(null);
      setError('');
    };

    window.addEventListener('adtech-downloader-done', onDone);
    window.addEventListener('adtech-cache-cleared', onCleared);
    return () => {
      window.removeEventListener('adtech-downloader-done', onDone);
      window.removeEventListener('adtech-cache-cleared', onCleared);
    };
  }, []);

  // Persist current view & results in cache
  useEffect(() => {
    try {
      localStorage.setItem(
        SOCIAL_DL_STATE_KEY,
        JSON.stringify({ section, url, dlType, quality, bitrate, info, result, history, convOut })
      );
    } catch { /* ignore */ }
  }, [section, url, dlType, quality, bitrate, info, result, history, convOut]);

  const handleFetchInfo = async (e) => {
    if (e) e.preventDefault();
    if (!url.trim()) return setError('Paste a YouTube, Instagram, Facebook, X, or LinkedIn link.');
    setChecking(true);
    setError('');
    setInfo(null);
    try {
      const { data } = await api.post('/downloader/info', { url: url.trim() });
      setInfo(data);
      if (data.qualities?.length) {
        const defaultQ = data.qualities.includes(1080)
          ? '1080'
          : String(data.qualities[data.qualities.length - 1]);
        setQuality(defaultQ);
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Backend /api/downloader route 404 de raha hai — node server.js restart karein.');
      } else {
        setError(err.response?.data?.error || 'Could not fetch video details.');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleDownload = async () => {
    if (!url.trim()) return setError('Enter a valid social video link first.');
    setError('');

    const tag = dlType === 'audio' ? `MP3 ${bitrate}k` : `${quality}p MP4`;
    const taskId = startTask({
      title: `${info?.title || 'Social Video'} (${tag})`,
      type: dlType === 'audio' ? 'audio' : 'video',
      route: '/social-downloader?tab=social',
      locationLabel: 'Social Downloader',
      detail: 'Starting download...',
    });

    try {
      const { data } = await api.post('/downloader/fetch', {
        url: url.trim(),
        type: dlType,
        quality,
        bitrate,
        audioFormat: 'mp3',
        title: info?.title || 'social-video',
      });

      // Global background tracking (keeps running even if you switch pages & auto-downloads to device)
      trackDownloadJob(taskId, data.jobId, {
        storageKey: SOCIAL_DL_STATE_KEY,
        autoSave: true,
      });
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'Backend /api/downloader route 404 de raha hai — node server.js restart karein.'
          : err.response?.data?.error || err.message || 'Download failed.';
      setError(msg);
      failTask(taskId, msg);
    }
  };

  const handleConvert = async () => {
    if (!convFile) return setConvErr('Select a video file first.');
    setConvBusy(true);
    setConvErr('');
    setConvOut(null);

    const taskId = startTask({
      title: `Converting ${convFile.name} → ${convFmt.toUpperCase()}`,
      type: convFmt === 'mp3' ? 'audio' : 'video',
      route: '/social-downloader?tab=converter',
      locationLabel: 'Video Converter',
      detail: 'Converting with FFmpeg...',
    });

    try {
      const form = new FormData();
      form.append('file', convFile);
      form.append('format', convFmt);
      form.append('quality', convRes);
      form.append('bitrate', '320');

      const { data } = await api.post('/downloader/convert', form, {
        onUploadProgress: (e) => {
          if (e.total) {
            const up = Math.min(70, Math.round((e.loaded / e.total) * 70));
            updateTask(taskId, { progress: up, detail: `Uploading & converting (${up}%)...` });
          }
        },
      });

      const dlUrl = BACKEND + (data.downloadUrl || `/api/downloader/file/${encodeURIComponent(data.name)}`);
      const previewUrl = BACKEND + data.url;
      const outObj = { ...data, downloadUrl: dlUrl, previewUrl, isAudio: convFmt === 'mp3' };

      setConvOut(outObj);
      finishTask(taskId, `${data.name} ready!`, [{ name: data.name, url: dlUrl, previewUrl }]);
      triggerDeviceDownload(dlUrl, data.name);
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'Backend /api/downloader route 404 de raha hai — node server.js restart karein.'
          : err.response?.data?.error || 'Conversion failed.';
      setConvErr(msg);
      failTask(taskId, msg);
    } finally {
      setConvBusy(false);
    }
  };

  const clearHistory = () => {
    setResult(null);
    setHistory([]);
  };

  return (
    <main className="relative min-h-[calc(100vh-4rem)] bg-[#08090d] text-white px-4 py-8 overflow-x-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-10 right-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-[140px]" />

      <div className="relative z-10 max-w-4xl mx-auto space-y-6">
        {/* Header & Section Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-ilred font-semibold">
              Video Utilities
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              Social Downloader &amp; Video Converter
            </h1>
          </div>

          <div className="flex items-center gap-1 bg-white/[0.04] border border-white/[0.1] p-1 rounded-xl text-xs w-fit">
            <button
              type="button"
              onClick={() => setSection('social')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold transition-all ${
                section === 'social' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Globe size={13} /> Social Link Downloader
            </button>
            <button
              type="button"
              onClick={() => setSection('converter')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold transition-all ${
                section === 'converter' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <RefreshCw size={13} /> Format Converter
            </button>
          </div>
        </div>

        {backendStatus && (!backendStatus.online || !backendStatus.ytdlpReady) && (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs">
            <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              {!backendStatus.online ? (
                <p>
                  <strong>Backend Offline (404):</strong> Save <code className="text-white">backend/routes/downloader.js</code> and restart <code className="text-white">node server.js</code>.
                </p>
              ) : (
                <p>
                  <strong>yt-dlp Missing:</strong> Restart VS Code / terminal after installing yt-dlp, then run <code className="text-white">npm start</code>.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ==================== SECTION I: SOCIAL DOWNLOADER ==================== */}
        {section === 'social' ? (
          <div className="space-y-5">
            <div className="rounded-3xl bg-[#0c0d12]/90 backdrop-blur-2xl border border-white/[0.1] p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {PLATFORMS.map((p) => (
                  <span
                    key={p}
                    className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-zinc-300"
                  >
                    {p}
                  </span>
                ))}
              </div>

              <form onSubmit={handleFetchInfo} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Link2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="url"
                    required
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setError('');
                    }}
                    placeholder="Paste YouTube, Instagram, Facebook, X, or LinkedIn link..."
                    className="w-full bg-white/[0.05] border border-white/[0.12] focus:border-ilred rounded-xl pl-10 pr-9 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                  {url && (
                    <button
                      type="button"
                      onClick={() => {
                        setUrl('');
                        setInfo(null);
                        setError('');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={checking || busy}
                  className="inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold px-5 py-3 rounded-xl disabled:opacity-50 transition-all shrink-0"
                >
                  {checking ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                  <span>{checking ? 'Fetching...' : 'Fetch Video'}</span>
                </button>
              </form>

              {/* Video MP4 vs Audio MP3 */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => setDlType('video')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all ${
                    dlType === 'video' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <Film size={14} /> Video (240p – 4K)
                </button>
                <button
                  type="button"
                  onClick={() => setDlType('audio')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all ${
                    dlType === 'audio' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <Music size={14} /> Audio Only (MP3)
                </button>
              </div>

              {dlType === 'video' ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Select Quality</p>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {QUALITIES.map((q) => {
                      const active = quality === q.val;
                      const avail = !info?.qualities || info.qualities.includes(Number(q.val));
                      return (
                        <button
                          key={q.val}
                          type="button"
                          onClick={() => setQuality(q.val)}
                          className={`p-2 rounded-xl border text-center transition-all ${
                            active
                              ? 'bg-ilred/25 border-ilred text-white'
                              : avail
                              ? 'bg-white/[0.04] border-white/[0.12] text-zinc-200 hover:bg-white/10'
                              : 'bg-white/[0.02] border-white/[0.06] text-zinc-500'
                          }`}
                        >
                          <span className="block text-xs font-bold">{q.label}</span>
                          <span className="block text-[9px] text-zinc-400 mt-0.5">{q.tag}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Select MP3 Bitrate</p>
                  <div className="grid grid-cols-3 gap-2">
                    {['128', '192', '320'].map((br) => (
                      <button
                        key={br}
                        type="button"
                        onClick={() => setBitrate(br)}
                        className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                          bitrate === br
                            ? 'bg-ilred/25 border-ilred text-white'
                            : 'bg-white/[0.04] border-white/[0.12] text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {br} kbps MP3
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {info && (
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] flex flex-col sm:flex-row items-center gap-4">
                  {info.thumbnail && (
                    <img
                      src={info.thumbnail}
                      alt={info.title}
                      className="w-full sm:w-40 h-24 object-cover rounded-xl border border-white/10 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-ilred/25 text-red-300 border border-ilred/40">
                        {info.platform}
                      </span>
                      {info.duration > 0 && (
                        <span className="text-[11px] font-mono text-zinc-400">{fmtTime(info.duration)}</span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-white truncate">{info.title}</p>
                    <p className="text-xs text-zinc-400 truncate">{info.uploader}</p>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={busy || !url.trim()}
                onClick={handleDownload}
                className="w-full inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-3.5 rounded-xl disabled:opacity-45 transition-all"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                <span>
                  {busy
                    ? `Downloading in Background (${pct}%)...`
                    : dlType === 'audio'
                    ? `Download MP3 (${bitrate} kbps)`
                    : `Download ${quality}p MP4`}
                </span>
              </button>

              {/* Live Exporting Progress Box (stays visible even when switching pages & returning) */}
              {busy && (
                <div className="p-4 rounded-2xl bg-ilred/15 border border-ilred/45 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-2 truncate">
                      <Loader2 size={14} className="animate-spin text-ilred shrink-0" />
                      <span className="truncate">{activeTask?.title} — {detail}</span>
                    </span>
                    <span className="font-mono shrink-0 ml-2">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div style={{ width: `${pct}%` }} className="h-full bg-ilred rounded-full transition-all duration-300" />
                  </div>
                  <p className="text-[11px] text-zinc-300">
                    Complete hote hi file automatically aapke device ke Downloads folder mein save ho jayegi.
                  </p>
                </div>
              )}

              {/* Ready Preview & Save to Device Box (cached!) */}
              {result && !busy && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                        <CheckCircle2 size={15} className="text-emerald-400 shrink-0" /> {result.fileName}
                      </p>
                      <p className="text-[11px] text-emerald-300 font-mono mt-0.5">
                        {result.sizeKB} KB · Saved to cache &amp; ready for Laptop/Phone
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerDeviceDownload(result.downloadUrl, result.fileName)}
                      className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
                    >
                      <Download size={14} /> Save to Device
                    </button>
                  </div>

                  {/* Built-in Video / Audio Preview Player */}
                  {result.type === 'audio' ? (
                    <audio controls src={result.previewUrl} className="w-full h-10" />
                  ) : (
                    <video
                      controls
                      src={result.previewUrl}
                      className="w-full max-h-72 rounded-xl bg-black border border-white/10"
                    />
                  )}
                </div>
              )}

              {error && (
                <p className="text-xs text-red-300 bg-red-500/15 border border-red-500/35 rounded-xl p-3">
                  {error}
                </p>
              )}
            </div>

            {/* Cached Recent Downloads List */}
            {history.length > 0 && (
              <div className="rounded-3xl bg-[#0c0d12]/80 border border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <History size={14} className="text-ilred" /> Cached Exports ({history.length})
                  </p>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 size={12} /> Clear list
                  </button>
                </div>
                <div className="space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.fileName}
                      onClick={() => setResult(item)}
                      className={`cursor-pointer flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                        result?.fileName === item.fileName
                          ? 'bg-white/[0.08] border-emerald-400/50'
                          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.fileName}</p>
                        <p className="text-[10px] text-zinc-400 font-mono">{item.sizeKB} KB · Click to preview</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerDeviceDownload(item.downloadUrl, item.fileName);
                        }}
                        className="inline-flex items-center gap-1 bg-emerald-500/90 hover:bg-emerald-400 text-neutral-950 font-bold text-[11px] px-3 py-1.5 rounded-lg shrink-0"
                      >
                        <Download size={12} /> Save
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ==================== SECTION II: LOCAL VIDEO CONVERTER ==================== */
          <div className="rounded-3xl bg-[#0c0d12]/90 backdrop-blur-2xl border border-white/[0.1] p-6 sm:p-8 shadow-2xl space-y-5">
            <label className="block rounded-2xl border-2 border-dashed border-white/[0.15] hover:border-ilred bg-white/[0.03] p-8 text-center cursor-pointer transition-all">
              <Upload size={28} className="mx-auto text-ilred mb-2" />
              <p className="text-sm font-bold text-white">
                {convFile ? convFile.name : 'Select a local video file to convert'}
              </p>
              <p className="text-xs text-zinc-400 mt-1">Supports MP4, MOV, MKV, WEBM, AVI</p>
              <input
                type="file"
                accept="video/*"
                hidden
                onChange={(e) => {
                  setConvFile(e.target.files[0] || null);
                  setConvErr('');
                }}
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <p className="text-[11px] font-semibold text-zinc-400 mb-2">Output Format</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {['mp4', 'webm', 'mkv', 'gif', 'mp3'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setConvFmt(fmt)}
                      className={`py-2 rounded-lg text-xs font-bold uppercase border transition-all ${
                        convFmt === fmt
                          ? 'bg-ilred/25 border-ilred text-white'
                          : 'bg-white/[0.04] border-white/[0.1] text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                <span className="block text-[11px] font-semibold text-zinc-400 mb-2">Target Quality</span>
                <select
                  value={convRes}
                  disabled={convFmt === 'mp3'}
                  onChange={(e) => setConvRes(e.target.value)}
                  className="w-full bg-[#151720] border border-white/[0.12] rounded-xl px-3 py-2 text-xs text-white disabled:opacity-40 focus:outline-none focus:border-ilred"
                >
                  <option value="original">Original Resolution</option>
                  <option value="240">240p</option>
                  <option value="360">360p</option>
                  <option value="480">480p (SD)</option>
                  <option value="720">720p (HD)</option>
                  <option value="1080">1080p (Full HD)</option>
                  <option value="1440">2K (1440p)</option>
                  <option value="2160">4K (2160p)</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              disabled={convBusy || !convFile}
              onClick={handleConvert}
              className="w-full inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-3.5 rounded-xl disabled:opacity-45 transition-all"
            >
              {convBusy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
              <span>{convBusy ? 'Converting with FFmpeg...' : `Convert to ${convFmt.toUpperCase()}`}</span>
            </button>

            {convOut && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/45 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" /> {convOut.name}
                    </p>
                    <p className="text-[11px] text-emerald-300 font-mono mt-0.5">{convOut.sizeKB} KB · Ready</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDeviceDownload(convOut.downloadUrl, convOut.name)}
                    className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs px-4 py-2 rounded-xl"
                  >
                    <Download size={14} /> Save to Device
                  </button>
                </div>
                {convOut.isAudio ? (
                  <audio controls src={convOut.previewUrl} className="w-full h-10" />
                ) : (
                  <video controls src={convOut.previewUrl} className="w-full max-h-64 rounded-xl bg-black" />
                )}
              </div>
            )}

            {convErr && (
              <p className="text-xs text-red-300 bg-red-500/15 border border-red-500/35 rounded-xl p-3">
                {convErr}
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}