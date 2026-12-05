import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BellRing, Link2, Search, Download, Loader2, Upload, Play, Square,
  Sliders, Volume2, Music, X, AlertCircle, CheckCircle2, History, Trash2,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { decodeAudio, encodeWav, peaks, fmtTime, clamp } from '../lib/media';
import {
  useTasks,
  AUDIOTUNE_STATE_KEY,
  triggerDeviceDownload,
} from '../context/TaskContext';
import { cacheSet } from '../lib/cache';

const AUDIOTUNE_PRESETS = [
  { id: 'flat', label: 'Flat', bass: 0, mid: 0, treble: 0, speed: 1, gain: 100, normalize: false },
  { id: 'ringtone', label: 'Ringtone Loud', bass: 3, mid: 4, treble: 5, speed: 1, gain: 130, normalize: true },
  { id: 'bass', label: 'Bass Boost', bass: 9, mid: 0, treble: 2, speed: 1, gain: 110, normalize: true },
  { id: 'vocal', label: 'Vocal Clear', bass: -2, mid: 6, treble: 4, speed: 1, gain: 115, normalize: true },
  { id: 'slowed', label: 'Slowed Chill', bass: 4, mid: -1, treble: -2, speed: 0.85, gain: 105, normalize: false },
  { id: 'nightcore', label: 'Nightcore', bass: 2, mid: 2, treble: 4, speed: 1.2, gain: 105, normalize: true },
];

const SPEEDS = [0.75, 0.85, 1, 1.15, 1.25, 1.5];

function readSavedAudioState() {
  try {
    return JSON.parse(localStorage.getItem(AUDIOTUNE_STATE_KEY) || '{}');
  } catch {
    return {};
  }
}

async function renderTunedBuffer(buf, { start, end, speed, bass, mid, treble, gain, fadeIn, fadeOut, normalize }) {
  const sr = buf.sampleRate;
  const a = Math.floor(start * sr);
  const b = Math.min(buf.length, Math.floor(end * sr));
  const segLen = Math.max(1, b - a);

  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const raw = buf.getChannelData(c).slice(a, a + segLen);
    if (speed === 1) {
      chans.push(raw);
    } else {
      const outLen = Math.max(1, Math.floor(raw.length / speed));
      const resampled = new Float32Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const pos = i * speed;
        const i0 = Math.floor(pos);
        const i1 = Math.min(raw.length - 1, i0 + 1);
        const f = pos - i0;
        resampled[i] = raw[i0] * (1 - f) + raw[i1] * f;
      }
      chans.push(resampled);
    }
  }

  const n = chans[0].length;
  const fi = Math.floor(fadeIn * sr);
  const fo = Math.floor(fadeOut * sr);
  const gainMult = gain / 100;

  let peak = 0;
  for (let c = 0; c < chans.length; c++) {
    const arr = chans[c];
    for (let i = 0; i < n; i++) {
      let g = gainMult;
      if (fi > 0 && i < fi) g *= i / fi;
      if (fo > 0 && n - i < fo) g *= (n - i) / fo;
      arr[i] = clamp(arr[i] * g, -1, 1);
      peak = Math.max(peak, Math.abs(arr[i]));
    }
  }

  if (normalize && peak > 0) {
    const k = 0.95 / peak;
    chans.forEach((arr) => {
      for (let i = 0; i < arr.length; i++) arr[i] = clamp(arr[i] * k, -1, 1);
    });
  }

  const rawBuf = new AudioBuffer({ length: n, numberOfChannels: chans.length, sampleRate: sr });
  chans.forEach((arr, c) => rawBuf.copyToChannel(arr, c));

  if (!bass && !mid && !treble) return rawBuf;

  const off = new OfflineAudioContext(rawBuf.numberOfChannels, rawBuf.length, sr);
  const src = off.createBufferSource();
  src.buffer = rawBuf;

  const low = off.createBiquadFilter();
  low.type = 'lowshelf';
  low.frequency.value = 180;
  low.gain.value = bass;

  const midF = off.createBiquadFilter();
  midF.type = 'peaking';
  midF.frequency.value = 1200;
  midF.Q.value = 1;
  midF.gain.value = mid;

  const high = off.createBiquadFilter();
  high.type = 'highshelf';
  high.frequency.value = 4500;
  high.gain.value = treble;

  src.connect(low).connect(midF).connect(high).connect(off.destination);
  src.start(0);
  return off.startRendering();
}

export default function AudioTune() {
  const [searchParams] = useSearchParams();
  const { tasks, startTask, finishTask, failTask, trackDownloadJob } = useTasks();

  const saved = readSavedAudioState();

  const [section, setSection] = useState(saved.section || 'link');
  const [backendStatus, setBackendStatus] = useState(null);

  // Link Downloader state (cached)
  const [linkUrl, setLinkUrl] = useState(saved.linkUrl || '');
  const [bitrate, setBitrate] = useState(saved.bitrate || '320');
  const [dlFormat, setDlFormat] = useState(saved.dlFormat || 'mp3');
  const [checking, setChecking] = useState(false);
  const [info, setInfo] = useState(saved.info || null);
  const [dlResult, setDlResult] = useState(saved.result || null);
  const [history, setHistory] = useState(Array.isArray(saved.history) ? saved.history : []);
  const [dlErr, setDlErr] = useState('');

  // Ringtone & AudioTune state
  const [file, setFile] = useState(null);
  const [buf, setBuf] = useState(null);
  const [dur, setDur] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [peakArr, setPeakArr] = useState([]);
  const [playing, setPlaying] = useState(false);

  const [preset, setPreset] = useState('ringtone');
  const [bass, setBass] = useState(3);
  const [mid, setMid] = useState(4);
  const [treble, setTreble] = useState(5);
  const [speed, setSpeed] = useState(1);
  const [gain, setGain] = useState(120);
  const [fadeIn, setFadeIn] = useState(0.5);
  const [fadeOut, setFadeOut] = useState(1.0);
  const [normalize, setNormalize] = useState(true);
  const [outFmt, setOutFmt] = useState('mp3');
  const [exportBusy, setExportBusy] = useState(false);
  const [exportOut, setExportOut] = useState(saved.exportOut || null);
  const [tuneErr, setTuneErr] = useState('');

  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const srcRef = useRef(null);
  const startedAtRef = useRef(0);
  const fromRef = useRef(0);
  const toRef = useRef(0);
  const rafRef = useRef(0);

  // Sync live running task from global TaskContext
  const activeTask = tasks.find(
    (t) => t.status === 'running' && t.storageKey === AUDIOTUNE_STATE_KEY
  );
  const dlBusy = Boolean(activeTask);
  const dlPct = activeTask ? Math.round(activeTask.progress || 0) : 0;
  const dlDetail = activeTask?.detail || '';

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'link' || tab === 'ringtone') setSection(tab);
  }, [searchParams]);

  const loadAudioFile = async (f) => {
    if (!f) return;
    try {
      stopPlay();
      const b = await decodeAudio(f);
      setFile(f);
      setBuf(b);
      setDur(b.duration);
      setStart(0);
      setEnd(Math.min(b.duration, 30));
      setCursor(0);
      setPeakArr(peaks(b, 1000));
      setTuneErr('');
      setSection('ringtone');
    } catch {
      setTuneErr('Audio decode nahi hua. MP3, WAV, ya M4A file select karein.');
    }
  };

  useEffect(() => {
    api
      .get('/downloader/health')
      .then(({ data }) => setBackendStatus({ online: true, ytdlpReady: data.ytdlpReady }))
      .catch(() => setBackendStatus({ online: false, ytdlpReady: false }));

    const onDone = async (e) => {
      if (e.detail?.storageKey === AUDIOTUNE_STATE_KEY && e.detail.item) {
        const item = e.detail.item;
        setDlResult(item);
        setHistory((prev) => [item, ...prev.filter((x) => x.fileName !== item.fileName)].slice(0, 8));
        if (e.detail.openInRingtone) {
          try {
            const resp = await fetch(item.previewUrl);
            const blob = await resp.blob();
            await loadAudioFile(new File([blob], item.fileName, { type: 'audio/mpeg' }));
          } catch { /* ignore */ }
        }
      }
    };

    const onCleared = () => {
      setLinkUrl('');
      setInfo(null);
      setDlResult(null);
      setHistory([]);
      setExportOut(null);
      setDlErr('');
    };

    window.addEventListener('adtech-downloader-done', onDone);
    window.addEventListener('adtech-cache-cleared', onCleared);
    return () => {
      stopPlay();
      window.removeEventListener('adtech-downloader-done', onDone);
      window.removeEventListener('adtech-cache-cleared', onCleared);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Save state to cache
  useEffect(() => {
    try {
      localStorage.setItem(
        AUDIOTUNE_STATE_KEY,
        JSON.stringify({ section, linkUrl, bitrate, dlFormat, info, result: dlResult, history, exportOut })
      );
    } catch { /* ignore */ }
  }, [section, linkUrl, bitrate, dlFormat, info, dlResult, history, exportOut]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !peakArr.length || !dur) return;
    const W = c.clientWidth;
    const H = c.clientHeight;
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const X = (t) => (t / dur) * W;
    g.clearRect(0, 0, W, H);

    g.fillStyle = 'rgba(229,50,45,0.22)';
    g.fillRect(X(start), 0, Math.max(0, X(end) - X(start)), H);

    const bw = Math.max(1.2, W / peakArr.length);
    peakArr.forEach((p, i) => {
      const t = (i / peakArr.length) * dur;
      g.fillStyle = t >= start && t <= end ? '#ff4d4d' : 'rgba(255,255,255,0.25)';
      const bh = Math.max(2, p * H * 0.85);
      g.fillRect((i / peakArr.length) * W, (H - bh) / 2, bw * 0.72, bh);
    });

    g.fillStyle = '#facc15';
    g.fillRect(X(start), 0, 2.5, H);
    g.fillRect(X(end) - 2.5, 0, 2.5, H);

    g.fillStyle = '#34d399';
    g.fillRect(X(cursor) - 1, 0, 2, H);
  }, [peakArr, start, end, cursor, dur, section]);

  function stopPlay() {
    cancelAnimationFrame(rafRef.current);
    try { srcRef.current?.stop(); } catch { /* ignore */ }
    srcRef.current = null;
    setPlaying(false);
  }

  const tick = () => {
    const ctx = ctxRef.current;
    if (!ctx || !srcRef.current) return;
    const t = fromRef.current + (ctx.currentTime - startedAtRef.current) * speed;
    if (t >= toRef.current) {
      setCursor(toRef.current);
      stopPlay();
      return;
    }
    setCursor(t);
    rafRef.current = requestAnimationFrame(tick);
  };

  const playSelection = () => {
    if (!buf) return;
    if (playing) return stopPlay();
    const ctx = ctxRef.current || (ctxRef.current = new (window.AudioContext || window.webkitAudioContext)());
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = speed;

    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 180;
    low.gain.value = bass;

    const midF = ctx.createBiquadFilter();
    midF.type = 'peaking';
    midF.frequency.value = 1200;
    midF.Q.value = 1;
    midF.gain.value = mid;

    const high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 4500;
    high.gain.value = treble;

    const gNode = ctx.createGain();
    gNode.gain.value = clamp(gain / 100, 0, 2.5);

    s.connect(low).connect(midF).connect(high).connect(gNode).connect(ctx.destination);
    s.start(0, start, Math.max(0.05, end - start));
    srcRef.current = s;
    fromRef.current = start;
    toRef.current = end;
    startedAtRef.current = ctx.currentTime;
    s.onended = () => { if (srcRef.current === s) stopPlay(); };
    setPlaying(true);
    rafRef.current = requestAnimationFrame(tick);
  };

  const applyPreset = (p) => {
    setPreset(p.id);
    setBass(p.bass);
    setMid(p.mid);
    setTreble(p.treble);
    setSpeed(p.speed);
    setGain(p.gain);
    setNormalize(p.normalize);
  };

  const handleFetchInfo = async (e) => {
    if (e) e.preventDefault();
    if (!linkUrl.trim()) return setDlErr('Paste a YouTube, Spotify, or music link first.');
    setChecking(true);
    setDlErr('');
    setInfo(null);
    try {
      const { data } = await api.post('/downloader/info', { url: linkUrl.trim() });
      setInfo(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setDlErr('Backend /api/downloader route 404 de raha hai — node server.js restart karein.');
      } else {
        setDlErr(err.response?.data?.error || 'Could not fetch track details.');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleLinkDownload = async (openInRingtone = false) => {
    if (!linkUrl.trim()) return setDlErr('Valid link paste karein.');
    setDlErr('');

    const fmt = openInRingtone ? 'mp3' : dlFormat;
    const taskId = startTask({
      title: `${info?.title || 'Audio'} (${fmt.toUpperCase()})`,
      type: 'audio',
      route: openInRingtone ? '/audio-tune?tab=ringtone' : '/audio-tune?tab=link',
      locationLabel: 'AudioTune & MP3',
      detail: 'Starting audio extraction...',
    });

    try {
      const { data } = await api.post('/downloader/fetch', {
        url: linkUrl.trim(),
        type: 'audio',
        bitrate,
        audioFormat: fmt,
        title: info?.title || 'audio-track',
      });

      trackDownloadJob(taskId, data.jobId, {
        storageKey: AUDIOTUNE_STATE_KEY,
        autoSave: !openInRingtone,
        openInRingtone,
      });
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'Backend /api/downloader route 404 de raha hai — node server.js restart karein.'
          : err.response?.data?.error || err.message || 'Download failed.';
      setDlErr(msg);
      failTask(taskId, msg);
    }
  };

  const handleExportRingtone = async () => {
    if (!buf) return;
    setExportBusy(true);
    setTuneErr('');
    setExportOut(null);

    const stem = (file?.name || 'ringtone').replace(/\.[^.]+$/, '');
    const taskId = startTask({
      title: `Ringtone ${stem}.${outFmt}`,
      type: 'audio',
      route: '/audio-tune?tab=ringtone',
      locationLabel: 'AudioTune Ringtone',
      detail: 'Applying EQ & mastering...',
    });

    try {
      const rendered = await renderTunedBuffer(buf, {
        start, end, speed, bass, mid, treble, gain, fadeIn, fadeOut, normalize,
      });
      const wavBlob = encodeWav(rendered);

      if (outFmt === 'wav') {
        const name = `${stem}-ringtone.wav`;
        const cacheKey = `task_out_${taskId}_0`;
        await cacheSet(cacheKey, wavBlob);
        const blobUrl = URL.createObjectURL(wavBlob);
        setExportOut({ name, downloadUrl: blobUrl, previewUrl: blobUrl, dur: rendered.duration.toFixed(1) });
        finishTask(taskId, `${name} ready!`, [{ name, cacheKey }]);
        triggerDeviceDownload(blobUrl, name);
      } else {
        const form = new FormData();
        form.append('file', new File([wavBlob], `${stem}.wav`, { type: 'audio/wav' }));
        form.append('format', outFmt);
        form.append('bitrate', '320');
        const { data } = await api.post('/downloader/convert', form);
        const dlUrl = BACKEND + (data.downloadUrl || `/api/downloader/file/${encodeURIComponent(data.name)}`);
        const previewUrl = BACKEND + data.url;
        setExportOut({ name: data.name, downloadUrl: dlUrl, previewUrl, dur: rendered.duration.toFixed(1) });
        finishTask(taskId, `${data.name} ready!`, [{ name: data.name, url: dlUrl, previewUrl }]);
        triggerDeviceDownload(dlUrl, data.name);
      }
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'MP3/M4R export ke liye backend restart karein (ya WAV Offline select karein).'
          : err.response?.data?.error || err.message || 'Export failed.';
      setTuneErr(msg);
      failTask(taskId, msg);
    } finally {
      setExportBusy(false);
    }
  };

  return (
    <main className="relative min-h-[calc(100vh-4rem)] bg-[#08090d] text-white px-4 py-8 overflow-x-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-10 right-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-[140px]" />

      <div className="relative z-10 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-ilred font-semibold">Audio Studio</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              AudioTune, Ringtone Maker &amp; Music to MP3
            </h1>
          </div>

          <div className="flex items-center gap-1 bg-white/[0.04] border border-white/[0.1] p-1 rounded-xl text-xs w-fit">
            <button
              type="button"
              onClick={() => setSection('link')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold transition-all ${
                section === 'link' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Link2 size={13} /> YouTube / Spotify to MP3
            </button>
            <button
              type="button"
              onClick={() => setSection('ringtone')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold transition-all ${
                section === 'ringtone' ? 'bg-ilred text-white' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <BellRing size={13} /> Ringtone &amp; AudioTune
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
                  <strong>yt-dlp Missing:</strong> Restart terminal after installing yt-dlp and run <code className="text-white">npm start</code>.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ==================== SECTION 1: YOUTUBE / SPOTIFY TO MP3 ==================== */}
        {section === 'link' ? (
          <div className="space-y-5">
            <div className="rounded-3xl bg-[#0c0d12]/90 backdrop-blur-2xl border border-white/[0.1] p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {['YouTube', 'YouTube Music', 'Spotify', 'SoundCloud'].map((p) => (
                  <span key={p} className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-zinc-300">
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
                    value={linkUrl}
                    onChange={(e) => { setLinkUrl(e.target.value); setDlErr(''); }}
                    placeholder="Paste YouTube, YouTube Music, Spotify, or SoundCloud link..."
                    className="w-full bg-white/[0.05] border border-white/[0.12] focus:border-ilred rounded-xl pl-10 pr-9 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                  {linkUrl && (
                    <button
                      type="button"
                      onClick={() => { setLinkUrl(''); setInfo(null); setDlErr(''); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={checking || dlBusy}
                  className="inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold px-5 py-3 rounded-xl disabled:opacity-50 transition-all shrink-0"
                >
                  {checking ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                  <span>{checking ? 'Fetching...' : 'Fetch Track'}</span>
                </button>
              </form>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                  <p className="text-[11px] font-semibold text-zinc-400 mb-2">Audio Bitrate</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['128', '192', '320'].map((br) => (
                      <button
                        key={br}
                        type="button"
                        onClick={() => setBitrate(br)}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                          bitrate === br ? 'bg-ilred/25 border-ilred text-white' : 'bg-white/[0.04] border-white/[0.1] text-zinc-300'
                        }`}
                      >
                        {br} kbps
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                  <p className="text-[11px] font-semibold text-zinc-400 mb-2">Format</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[['mp3', 'MP3'], ['m4r', 'M4R (iOS)'], ['wav', 'WAV']].map(([fmt, lbl]) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setDlFormat(fmt)}
                        className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                          dlFormat === fmt ? 'bg-ilred/25 border-ilred text-white' : 'bg-white/[0.04] border-white/[0.1] text-zinc-300'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {info && (
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/[0.1] flex flex-col sm:flex-row items-center gap-4">
                  {info.thumbnail && (
                    <img src={info.thumbnail} alt={info.title} className="w-full sm:w-36 h-24 object-cover rounded-xl border border-white/10 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-ilred/25 text-red-300 border border-ilred/40">
                        {info.platform}
                      </span>
                      {info.duration > 0 && <span className="text-[11px] font-mono text-zinc-400">{fmtTime(info.duration)}</span>}
                    </div>
                    <p className="text-sm font-bold text-white truncate">{info.title}</p>
                    <p className="text-xs text-zinc-400 truncate">{info.uploader}</p>
                    {info.spotifyNote && <p className="text-[11px] text-emerald-300">{info.spotifyNote}</p>}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={dlBusy || !linkUrl.trim()}
                  onClick={() => handleLinkDownload(false)}
                  className="inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-3 rounded-xl disabled:opacity-45 transition-all"
                >
                  {dlBusy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  <span>
                    {dlBusy ? `Downloading (${dlPct}%)...` : `Download ${dlFormat.toUpperCase()} (${bitrate} kbps)`}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={dlBusy || !linkUrl.trim()}
                  onClick={() => handleLinkDownload(true)}
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold py-3 rounded-xl border border-white/15 disabled:opacity-45 transition-all"
                >
                  <BellRing size={15} className="text-ilred" />
                  <span>Cut as Ringtone in AudioTune</span>
                </button>
              </div>

              {/* Live Exporting Progress Box */}
              {dlBusy && (
                <div className="p-4 rounded-2xl bg-ilred/15 border border-ilred/45 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-2 truncate">
                      <Loader2 size={14} className="animate-spin text-ilred shrink-0" />
                      <span className="truncate">{activeTask?.title} — {dlDetail}</span>
                    </span>
                    <span className="font-mono shrink-0 ml-2">{dlPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div style={{ width: `${dlPct}%` }} className="h-full bg-ilred rounded-full transition-all duration-300" />
                  </div>
                  <p className="text-[11px] text-zinc-300">
                    Complete hote hi audio file automatically aapke Laptop / Phone ke Downloads mein save ho jayegi.
                  </p>
                </div>
              )}

              {/* Ready Audio Preview & Save Box */}
              {dlResult && !dlBusy && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" /> {dlResult.fileName}
                      </p>
                      <p className="text-[11px] text-emerald-300 font-mono mt-0.5">{dlResult.sizeKB} KB · Ready</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerDeviceDownload(dlResult.downloadUrl, dlResult.fileName)}
                      className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs px-4 py-2 rounded-xl"
                    >
                      <Download size={14} /> Save to Device
                    </button>
                  </div>
                  <audio controls src={dlResult.previewUrl} className="w-full h-10" />
                </div>
              )}

              {dlErr && (
                <p className="text-xs text-red-300 bg-red-500/15 border border-red-500/35 rounded-xl p-3">{dlErr}</p>
              )}
            </div>

            {/* Cached Recent Audio Exports */}
            {history.length > 0 && (
              <div className="rounded-3xl bg-[#0c0d12]/80 border border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <History size={14} className="text-ilred" /> Cached Audio Exports ({history.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => { setDlResult(null); setHistory([]); }}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 size={12} /> Clear list
                  </button>
                </div>
                <div className="space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.fileName}
                      onClick={() => setDlResult(item)}
                      className={`cursor-pointer flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                        dlResult?.fileName === item.fileName
                          ? 'bg-white/[0.08] border-emerald-400/50'
                          : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.fileName}</p>
                        <p className="text-[10px] text-zinc-400 font-mono">{item.sizeKB} KB · Click to listen</p>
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
          /* ==================== SECTION 2: AUDIOTUNE & RINGTONE MAKER ==================== */
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-3xl bg-[#0c0d12]/90 backdrop-blur-2xl border border-white/[0.1] p-6 space-y-5">
              {!file ? (
                <label className="block rounded-2xl border-2 border-dashed border-white/[0.15] hover:border-ilred bg-white/[0.03] p-12 text-center cursor-pointer transition-all">
                  <Upload size={30} className="mx-auto text-ilred mb-3" />
                  <p className="text-base font-bold text-white">Select an audio song from your device</p>
                  <p className="text-xs text-zinc-400 mt-1">MP3, WAV, M4A, OGG · Or fetch a song from YouTube/Spotify tab</p>
                  <input type="file" accept="audio/*" hidden onChange={(e) => loadAudioFile(e.target.files[0])} />
                </label>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Music size={16} className="text-ilred shrink-0" />
                      <span className="text-sm font-bold truncate">{file.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { stopPlay(); setFile(null); setBuf(null); }}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-ilred/40"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="rounded-2xl bg-black/50 border border-white/10 p-3">
                    <canvas
                      ref={canvasRef}
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        const t = clamp((e.clientX - r.left) / r.width, 0, 1) * dur;
                        setStart(clamp(t, 0, Math.max(0, dur - 1)));
                        setEnd(Math.min(dur, t + 30));
                        setCursor(t);
                      }}
                      className="w-full h-40 cursor-crosshair block"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="block text-zinc-300 font-semibold">
                      Start ({fmtTime(start)})
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0.1, end - 0.5)}
                        step={0.1}
                        value={start}
                        onChange={(e) => setStart(Number(e.target.value))}
                        className="w-full accent-red-500 mt-1"
                      />
                    </label>
                    <label className="block text-zinc-300 font-semibold">
                      End ({fmtTime(end)})
                      <input
                        type="range"
                        min={Math.min(dur, start + 0.5)}
                        max={dur}
                        step={0.1}
                        value={end}
                        onChange={(e) => setEnd(Number(e.target.value))}
                        className="w-full accent-red-500 mt-1"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={playSelection}
                      className="inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
                    >
                      {playing ? <Square size={14} /> : <Play size={14} />}
                      {playing ? 'Stop Preview' : `Preview (${fmtTime(Math.max(0, end - start))})`}
                    </button>
                    {[15, 30, 40].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setEnd(Math.min(dur, start + sec))}
                        className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/15 text-xs font-semibold"
                      >
                        {sec}s Ringtone
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#0c0d12]/90 backdrop-blur-2xl border border-white/[0.1] p-6 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2.5">
                  <Sliders size={14} className="text-ilred" /> AudioTune Presets
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {AUDIOTUNE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all ${
                        preset === p.id
                          ? 'bg-ilred/25 border-ilred text-white'
                          : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs">
                {[
                  ['Bass', bass, setBass, -12, 12, 'dB'],
                  ['Mid / Vocals', mid, setMid, -12, 12, 'dB'],
                  ['Treble', treble, setTreble, -12, 12, 'dB'],
                  ['Loudness', gain, setGain, 50, 200, '%'],
                ].map(([lbl, val, setter, mn, mx, unit]) => (
                  <label key={lbl} className="block space-y-1">
                    <span className="flex justify-between font-semibold text-zinc-200">
                      <span>{lbl}</span>
                      <span className="font-mono text-zinc-300">{val}{unit}</span>
                    </span>
                    <input
                      type="range"
                      min={mn}
                      max={mx}
                      step={1}
                      value={val}
                      onChange={(e) => { setPreset('custom'); setter(Number(e.target.value)); }}
                      className="w-full accent-red-500"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-6 gap-1 text-[11px]">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`py-1.5 rounded-lg font-bold border ${
                      speed === s ? 'bg-ilred/25 border-ilred text-white' : 'bg-white/[0.04] border-white/10 text-zinc-300'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {[['mp3', 'MP3 320k'], ['m4r', 'M4R (iPhone)'], ['wav', 'WAV (Offline)']].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setOutFmt(k)}
                    className={`py-2 rounded-lg font-bold border ${
                      outFmt === k ? 'bg-white/20 border-ilred text-white' : 'bg-white/[0.04] border-white/10 text-zinc-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!buf || exportBusy}
                onClick={handleExportRingtone}
                className="w-full inline-flex items-center justify-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs font-bold py-3 rounded-xl disabled:opacity-40 transition-all"
              >
                {exportBusy ? <Loader2 size={15} className="animate-spin" /> : <Volume2 size={15} />}
                {exportBusy ? 'Exporting Ringtone...' : `Export Ringtone (${outFmt.toUpperCase()})`}
              </button>

              {exportOut && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/45 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{exportOut.name}</span>
                    <button
                      type="button"
                      onClick={() => triggerDeviceDownload(exportOut.downloadUrl, exportOut.name)}
                      className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-[11px] px-3 py-1.5 rounded-lg shrink-0"
                    >
                      <Download size={12} /> Save
                    </button>
                  </div>
                  <audio controls src={exportOut.previewUrl} className="w-full h-9" />
                </div>
              )}

              {tuneErr && <p className="text-xs text-red-300">{tuneErr}</p>}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}