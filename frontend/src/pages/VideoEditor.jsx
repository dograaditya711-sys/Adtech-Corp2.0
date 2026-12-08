import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload, Download, Loader2, X, Scissors, Trash2, Undo2, Play, Pause,
  Gauge, SlidersHorizontal, Type, Move, Sparkles, ShieldCheck, Film, Square,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { fmtTime, clamp } from '../lib/media';
import Swatch, { COLOR_DOTS } from '../components/Swatch';
import { useTasks } from '../context/TaskContext';

const VIDEO_STATE_KEY = 'adtech_video_state';

const MENU = [
  ['trim', 'Trim & Split', Scissors],
  ['transform', 'Transform', Move],
  ['adjust', 'Adjust', SlidersHorizontal],
  ['speed', 'Speed', Gauge],
  ['text', 'Add Text', Type],
];
const ALIAS = { split: 'trim', rotate: 'transform', grade: 'adjust', fade: 'speed' };
const ROT = [['none', 'None'], ['cw', '90 clockwise'], ['ccw', '90 counter-clockwise'], ['180', '180 degree']];
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const N_THUMB = 16;

const GRADES = [
  { id: 'none', label: 'Original', css: '' },
  { id: 'warm', label: 'Warm', css: 'sepia(0.25) saturate(1.3) hue-rotate(-10deg)' },
  { id: 'cool', label: 'Cool', css: 'saturate(1.1) hue-rotate(15deg) brightness(1.02)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.5) contrast(0.9) brightness(1.05)' },
  { id: 'bw', label: 'B&W', css: 'grayscale(1)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.6) contrast(1.1)' },
  { id: 'fade', label: 'Faded', css: 'contrast(0.85) brightness(1.1) saturate(0.8)' },
  { id: 'drama', label: 'Dramatic', css: 'contrast(1.35) saturate(1.2) brightness(0.95)' },
  { id: 'invert', label: 'Invert', css: 'invert(1)' },
];

const DEMO_VIDEOS = [
  { id: 'neon', name: 'Neon Countdown', tag: '4s · Motion', file: 'demo-neon-countdown.webm' },
  { id: 'sunset', name: 'Sunset Waves', tag: '4s · Scenic', file: 'demo-sunset-waves.webm' },
  { id: 'promo', name: 'Studio Promo', tag: '4s · Glass UI', file: 'demo-studio-promo.webm' },
];

const VIDEO_TOOLKIT = [
  { id: 'trim', label: 'Trim, Split & Cut', desc: 'Yellow handles, multi-cut & remove segments', icon: Scissors },
  { id: 'transform', label: 'Rotate, Flip & Mute', desc: '90°/180° rotation, mirror flip & remove audio', icon: Move },
  { id: 'adjust', label: 'Color Grading', desc: '9 cinematic LUT presets + brightness/contrast', icon: SlidersHorizontal },
  { id: 'speed', label: 'Speed Control', desc: 'Smooth 0.5x slow-mo to 2x fast-forward', icon: Gauge },
  { id: 'text', label: 'Text Overlay', desc: 'Title overlay workflow (coming in next step)', icon: Type },
];

const once = (el, ev) =>
  new Promise((r, j) => {
    el.addEventListener(ev, r, { once: true });
    el.addEventListener('error', () => j(new Error('video error')), { once: true });
  });
const segKey = (s) => s.toFixed(2);

function drawDemoVideoFrame(ctx, w, h, id, p) {
  ctx.save();
  if (id === 'neon') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, w, h);

    const g1 = ctx.createRadialGradient(w * (0.3 + 0.4 * Math.sin(p * Math.PI * 2)), h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
    g1.addColorStop(0, 'rgba(229,50,45,0.65)');
    g1.addColorStop(1, 'rgba(229,50,45,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = Math.max(2, w * 0.01);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, h * 0.34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(52,211,153,0.6)';
    ctx.lineWidth = Math.max(1.5, w * 0.005);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, h * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    const num = Math.max(1, 4 - Math.floor(p * 4));
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.28)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), w * 0.5, h * 0.52);
  } else if (id === 'sunset') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.5, '#7c2d12');
    sky.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sunX = w * (0.25 + p * 0.5);
    const sunY = h * (0.48 - Math.sin(p * Math.PI) * 0.14);
    ctx.beginPath();
    ctx.arc(sunX, sunY, h * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    ctx.strokeStyle = 'rgba(253,224,71,0.5)';
    ctx.lineWidth = Math.max(1.5, h * 0.01);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const yBase = h * (0.74 + i * 0.06);
      for (let x = 0; x <= w; x += w / 24) {
        const y = yBase + Math.sin(x * 0.04 + p * Math.PI * 6 + i) * (h * 0.015);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(0.5, '#1f1024');
    bg.addColorStop(1, '#042f2e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const shift = Math.sin(p * Math.PI * 2) * w * 0.06;
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1.5, w * 0.003);
    ctx.fillRect(w * 0.18 + shift, h * 0.26, w * 0.64, h * 0.48);
    ctx.strokeRect(w * 0.18 + shift, h * 0.26, w * 0.64, h * 0.48);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(h * 0.13)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ADTECH CORP VIDEO', w * 0.5 + shift, h * 0.45);
    ctx.fillStyle = '#f87171';
    ctx.font = `600 ${Math.round(h * 0.06)}px system-ui, sans-serif`;
    ctx.fillText('TRIM · GRADE · EXPORT', w * 0.5 + shift, h * 0.6);
  }
  ctx.restore();
}

function DemoVideoThumb({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = 320;
    c.height = 180;
    drawDemoVideoFrame(c.getContext('2d'), c.width, c.height, id, 0.35);
  }, [id]);
  return <canvas ref={ref} className="w-full h-24 object-cover block" />;
}

function makeDemoVideoFile(demo) {
  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined') {
      return reject(new Error('MediaRecorder is not supported in this browser'));
    }
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    const ctx = c.getContext('2d');
    const vStream = c.captureStream(24);
    const tracks = [...vStream.getVideoTracks()];

    let audioCtx = null;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const dest = audioCtx.createMediaStreamDestination();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 1.8);
      osc.frequency.exponentialRampToValueAtTime(330, audioCtx.currentTime + 3.6);
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      osc.connect(gain).connect(dest);
      osc.start();
      osc.stop(audioCtx.currentTime + 3.8);
      tracks.push(...dest.stream.getAudioTracks());
    } catch { /* audio optional */ }

    const combined = new MediaStream(tracks);
    const mime =
      ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp8', 'video/webm']
        .find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const rec = mime ? new MediaRecorder(combined, { mimeType: mime }) : new MediaRecorder(combined);
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = () => reject(new Error('Demo video recording failed'));
    rec.onstop = () => {
      try { audioCtx?.close(); } catch { /* ignore */ }
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      resolve(new File([blob], demo.file, { type: blob.type }));
    };

    const durMs = 3600;
    const t0 = performance.now();
    rec.start();
    const step = (now) => {
      const p = clamp((now - t0) / durMs, 0, 1);
      drawDemoVideoFrame(ctx, c.width, c.height, demo.id, p);
      if (p < 1) requestAnimationFrame(step);
      else rec.stop();
    };
    requestAnimationFrame(step);
  });
}

function NumIn({ label, value, max, onChange }) {
  return (
    <label className="block text-xs font-semibold text-gray-300">
      {label} (sec)
      <input
        type="number"
        step="0.1"
        min={0}
        max={max}
        value={Number(value).toFixed(2)}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0, 0, max))}
        className="mt-1 w-full bg-white/[0.08] border border-white/15 rounded-xl px-2.5 py-2 text-white text-sm focus:outline-none focus:border-ilred"
      />
    </label>
  );
}

function DSlider({ label, value, min, max, step = 1, onChange }) {
  return (
    <label className="block text-xs space-y-1.5">
      <span className="flex items-center justify-between">
        <span className="font-semibold text-gray-200">{label}</span>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-white border border-white/15">
          {Number(value).toFixed(step < 1 ? 2 : 0)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-red-500 cursor-pointer"
      />
    </label>
  );
}

export default function VideoEditor() {
  const { tasks, startTask, updateTask, finishTask, failTask, cancelTask, trackVideoJob } = useTasks();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('trim');
  const [file, setFile] = useState(null);
  const [src, setSrc] = useState(null);
  const [url, setUrl] = useState('');
  const [dur, setDur] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [cuts, setCuts] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [rot, setRot] = useState('none');
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [mute, setMute] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [adj, setAdj] = useState({ b: 0, c: 1, s: 1 });
  const [grade, setGrade] = useState('none');
  const [single, setSingle] = useState(true);
  const [peakArr, setPeakArr] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [upPct, setUpPct] = useState(0);
  const [proxyReady, setProxyReady] = useState(false);
  const [proxyPct, setProxyPct] = useState(0);
  const [note, setNote] = useState('');
  const [outs, setOuts] = useState([]);
  const [demoLoading, setDemoLoading] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const vref = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const audioRef = useRef(null);
  const dragRef = useRef(null);
  const proxyTimer = useRef(null);
  const restoredRef = useRef(false);
  const uploadAbortRef = useRef(null);
  const uploadTaskIdRef = useRef(null);
  const latest = useRef({});
  latest.current = { start, end, dur };

  const runningVideoTask = tasks.find((t) => t.type === 'video' && t.jobId && t.status === 'running');
  const jobBusy = Boolean(runningVideoTask);
  const jobPct = runningVideoTask ? Math.round(runningVideoTask.progress || 0) : 0;

  useEffect(() => {
    const raw = params.get('tab');
    const t = raw && (ALIAS[raw] || raw);
    if (t && MENU.some(([k]) => k === t)) setTab(t);
  }, [params]);

  useEffect(() => () => { clearInterval(proxyTimer.current); }, []);
  useEffect(() => () => { if (url && url.startsWith('blob:')) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => { if (vref.current) vref.current.playbackRate = speed; }, [speed, url]);

  useEffect(() => {
    const onDone = (e) => { if (e.detail?.outputs) setOuts(e.detail.outputs); };
    const onCacheCleared = () => reset(false);
    window.addEventListener('adtech-video-done', onDone);
    window.addEventListener('adtech-cache-cleared', onCacheCleared);
    return () => {
      window.removeEventListener('adtech-video-done', onDone);
      window.removeEventListener('adtech-cache-cleared', onCacheCleared);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // On mount, restore the previous VideoEditor session from cache
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(VIDEO_STATE_KEY) || 'null');
      if (saved?.src?.id) {
        setSrc(saved.src);
        setFile({ name: saved.fileName || saved.src.name || 'cached-video.mp4' });
        setDur(saved.dur || saved.src.duration || 0);
        setStart(saved.start || 0);
        setEnd(saved.end || saved.dur || saved.src.duration || 0);
        setCuts(saved.cuts || []);
        setRemoved(saved.removed || []);
        setRot(saved.rot || 'none');
        setFlipH(Boolean(saved.flipH));
        setFlipV(Boolean(saved.flipV));
        setMute(Boolean(saved.mute));
        setSpeed(saved.speed || 1);
        setAdj(saved.adj || { b: 0, c: 1, s: 1 });
        setGrade(saved.grade || 'none');
        setSingle(saved.single !== undefined ? saved.single : true);
        setOuts(saved.outs || []);

        api.get(`/media/sources/${saved.src.id}`)
          .then(({ data }) => {
            if (data.proxyReady) {
              setProxyReady(true);
              setUrl(`${BACKEND}/api/media/sources/${saved.src.id}/proxy`);
            } else {
              setNote('Preview is being generated in the background...');
              pollProxy(saved.src.id);
            }
            loadPeaks(saved.src.id);
          })
          .catch(() => {
            setNote('The temporary video has expired on the server. Please select the video again.');
          });
      }
    } catch { /* ignore */ }
    restoredRef.current = true;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Save the session to cache on every edit
  useEffect(() => {
    if (!restoredRef.current || !src?.id) return;
    try {
      localStorage.setItem(VIDEO_STATE_KEY, JSON.stringify({
        src, fileName: file?.name || src.name, dur, start, end, cuts, removed, rot, flipH, flipV, mute, speed, adj, grade, single, outs,
      }));
    } catch { /* ignore */ }
  }, [src, file, dur, start, end, cuts, removed, rot, flipH, flipV, mute, speed, adj, grade, single, outs]);

  // Timeline thumbnails
  useEffect(() => {
    if (!url || !dur || !thumbRef.current) return;
    let cancel = false;
    (async () => {
      try {
        const v = document.createElement('video');
        v.src = url;
        v.muted = true;
        v.preload = 'auto';
        await once(v, 'loadeddata');
        const c = thumbRef.current;
        c.width = 1200;
        c.height = 64;
        const g = c.getContext('2d');
        const slot = c.width / N_THUMB;
        for (let i = 0; i < N_THUMB && !cancel; i++) {
          v.currentTime = ((i + 0.5) * dur) / N_THUMB;
          await once(v, 'seeked');
          const ar = v.videoWidth / v.videoHeight || 16 / 9;
          const dw = c.height * ar;
          g.save();
          g.beginPath();
          g.rect(i * slot, 0, slot, c.height);
          g.clip();
          g.drawImage(v, i * slot + (slot - dw) / 2, 0, dw, c.height);
          g.restore();
        }
        v.removeAttribute('src');
        v.load();
      } catch { /* thumbnails optional */ }
    })();
    return () => { cancel = true; };
  }, [url, dur]);

  // Waveform (peaks from the server)
  useEffect(() => {
    const c = audioRef.current;
    if (!c || !peakArr.length) return;
    c.width = 1200;
    c.height = 48;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = '#34d399';
    const bw = c.width / peakArr.length;
    peakArr.forEach((p, i) => {
      const h = Math.max(1, p * 44);
      g.fillRect(i * bw, (c.height - h) / 2, Math.max(1, bw * 0.6), h);
    });
  }, [peakArr]);

  const seek = (t) => {
    if (vref.current) vref.current.currentTime = t;
    setCursor(t);
  };

  const tAt = (x) => {
    const r = trackRef.current.getBoundingClientRect();
    return clamp((x - r.left) / r.width, 0, 1) * (latest.current.dur || 0);
  };

  useEffect(() => {
    const mv = (e) => {
      const mode = dragRef.current;
      if (!mode || !trackRef.current) return;
      const { start: s, end: en, dur: D } = latest.current;
      const t = tAt(e.clientX);
      if (mode === 'start') {
        const v = clamp(t, 0, en - 0.1);
        setStart(v);
        seek(v);
      } else if (mode === 'end') {
        setEnd(clamp(t, s + 0.1, D));
      } else {
        seek(clamp(t, 0, D));
      }
    };
    const up = () => { dragRef.current = null; };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const begin = (e, mode) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = mode;
    if (mode === 'playhead') seek(tAt(e.clientX));
  };

  const abortActiveUpload = () => {
    const oldTaskId = uploadTaskIdRef.current;
    const oldController = uploadAbortRef.current;
    uploadTaskIdRef.current = null;
    uploadAbortRef.current = null;

    if (oldTaskId) {
      cancelTask(oldTaskId);
    } else if (oldController) {
      try { oldController.abort(); } catch { /* ignore */ }
    }
  };

  const reset = (clearStorage = true) => {
    abortActiveUpload();
    clearInterval(proxyTimer.current);
    if (clearStorage) localStorage.removeItem(VIDEO_STATE_KEY);
    setFile(null);
    setSrc(null);
    setUrl('');
    setDur(0);
    setCursor(0);
    setStart(0);
    setEnd(0);
    setCuts([]);
    setRemoved([]);
    setPeakArr([]);
    setOuts([]);
    setError('');
    setNote('');
    setProxyReady(false);
    setProxyPct(0);
    setUploading(false);
    setUpPct(0);
  };

  const pollProxy = (id) => {
    clearInterval(proxyTimer.current);
    proxyTimer.current = setInterval(async () => {
      try {
        const { data } = await api.get(`/media/sources/${id}`);
        setProxyPct(data.proxyPct || 0);
        if (data.proxyError) {
          clearInterval(proxyTimer.current);
          setNote('Preview could not be generated, but export is still available.');
        } else if (data.proxyReady) {
          clearInterval(proxyTimer.current);
          setProxyReady(true);
          setNote('');
          setUrl(`${BACKEND}/api/media/sources/${id}/proxy`);
        }
      } catch {
        clearInterval(proxyTimer.current);
      }
    }, 3000);
  };

  const loadPeaks = async (id) => {
    try {
      const { data } = await api.get(`/media/sources/${id}/peaks`, { params: { n: 1200 } });
      setPeakArr(Array.isArray(data) ? data : []);
    } catch {
      setPeakArr([]);
    }
  };

  const pick = async (f, targetTab = 'trim') => {
    if (!f) return;
    reset();
    setFile(f);
    setTab(targetTab);
    setUploading(true);
    setUpPct(0);

    const controller = new AbortController();
    uploadAbortRef.current = controller;

    const upTaskId = startTask({
      title: `Uploading ${f.name}`,
      type: 'video',
      route: '/video-editor',
      locationLabel: 'Video Editor',
      detail: 'Uploading video to server...',
      controller,
      onCancel: () => {
        if (uploadAbortRef.current === controller) {
          uploadAbortRef.current = null;
          uploadTaskIdRef.current = null;
          setUploading(false);
          setUpPct(0);
          setFile(null);
          setNote('');
        }
      },
    });
    uploadTaskIdRef.current = upTaskId;

    try {
      const form = new FormData();
      form.append('file', f);
      const { data } = await api.post('/media/upload', form, {
        signal: controller.signal,
        onUploadProgress: (e) => {
          if (e.total && !controller.signal.aborted) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUpPct(pct);
            updateTask(upTaskId, { progress: pct, detail: `Uploading ${pct}%` });
          }
        },
      });

      if (controller.signal.aborted) return;

      uploadAbortRef.current = null;
      uploadTaskIdRef.current = null;
      setSrc(data);
      setDur(data.duration);
      setEnd(data.duration);
      setUrl(URL.createObjectURL(f));
      setNote('Preview is being generated in the background...');
      finishTask(upTaskId, 'Upload complete!');
      pollProxy(data.id);
      loadPeaks(data.id);
    } catch (e) {
      if (e.code === 'ERR_CANCELED' || e.name === 'CanceledError' || e.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      const msg = e.response?.data?.error || 'Upload failed. Is the backend running?';
      setError(msg);
      failTask(upTaskId, msg);
      setFile(null);
    } finally {
      if (uploadAbortRef.current === controller) {
        uploadAbortRef.current = null;
        uploadTaskIdRef.current = null;
        setUploading(false);
      } else if (!uploadAbortRef.current) {
        setUploading(false);
      }
    }
  };

  const loadDemo = async (demo = DEMO_VIDEOS[0], targetTab = 'trim') => {
    if (demoLoading) return;
    setError('');
    setDemoLoading(demo.id);
    try {
      const f = await makeDemoVideoFile(demo);
      setDemoLoading('');
      await pick(f, targetTab);
    } catch (e) {
      setDemoLoading('');
      setError('Could not generate the demo clip: ' + e.message);
    }
  };

  const onDropFile = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('video/')) pick(f);
  };

  const onMeta = () => {
    if (!dur && vref.current) {
      const d = vref.current.duration;
      if (Number.isFinite(d) && d > 0) {
        setDur(d);
        setEnd(d);
      }
    }
  };

  const onTime = () => {
    const v = vref.current;
    if (!v) return;
    const { start: s, end: en } = latest.current;
    if (v.currentTime >= en && !v.paused) {
      v.pause();
      v.currentTime = s;
    }
    setCursor(v.currentTime);
  };

  const toggle = () => {
    const v = vref.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime < start || v.currentTime >= end) v.currentTime = start;
      v.playbackRate = speed;
      v.play().catch(() => setNote('Preview is not playing yet. Please wait while the proxy is being generated.'));
    } else {
      v.pause();
    }
  };

  const segments = () => {
    const pts = [
      start,
      ...cuts.filter((t) => t > start + 0.05 && t < end - 0.05).sort((a, b) => a - b),
      end,
    ];
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      out.push({ s: pts[i], e: pts[i + 1], key: segKey(pts[i]) });
    }
    return out;
  };
  const segs = dur ? segments() : [];
  const seg = segs.find((g) => cursor >= g.s && cursor < g.e);
  const keptCount = segs.filter((g) => !removed.includes(g.key)).length;

  const split = () => {
    const t = +cursor.toFixed(2);
    if (t <= start + 0.05 || t >= end - 0.05) {
      return setError('Keep the playhead inside the trim range (yellow)');
    }
    setError('');
    setCuts((c) => (c.some((x) => Math.abs(x - t) < 0.05) ? c : [...c, t].sort((a, b) => a - b)));
  };

  const toggleSeg = () => {
    if (!seg) return;
    setRemoved((r) => (r.includes(seg.key) ? r.filter((k) => k !== seg.key) : [...r, seg.key]));
  };

  const runExport = async () => {
    if (!src) return;
    const keep = segs.filter((g) => !removed.includes(g.key));
    if (!keep.length) return setError('Keep at least one segment (restore a removed segment)');

    setError('');
    setOuts([]);
    const taskId = startTask({
      title: `Exporting ${src.name}`,
      type: 'video',
      route: '/video-editor',
      locationLabel: 'Video Editor',
      detail: 'Starting server export...',
    });
    try {
      const { data } = await api.post('/media/process', {
        id: src.id,
        base: src.name.replace(/\.[^.]+$/, ''),
        segments: keep.map((g) => [g.s, g.e]),
        single,
        rot,
        flipH,
        flipV,
        grade,
        adj,
        speed,
        mute,
      });
      trackVideoJob(taskId, data.jobId);
    } catch (e) {
      const msg = e.response?.data?.error || 'Could not start the export';
      setError(msg);
      failTask(taskId, msg);
    }
  };

  const previewFilter = `${GRADES.find((x) => x.id === grade)?.css || ''} brightness(${1 + adj.b}) contrast(${adj.c}) saturate(${adj.s})`.trim();
  const rotDeg = rot === 'cw' ? 90 : rot === 'ccw' ? -90 : rot === '180' ? 180 : 0;
  const previewTransform = `rotate(${rotDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow (hidden on mobile for smooth FPS) */}
      <div className="hidden md:block pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="hidden md:block pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      {/* Left: Video Studio / Empty State */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Glassy Dark Top Bar */}
        <div className="flex items-center gap-2.5 bg-neutral-950/70 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <span className="font-bold text-white tracking-tight">Video Editor</span>
          {file ? (
            <>
              <span className="hidden sm:inline-block text-xs text-gray-300 bg-white/[0.07] border border-white/10 px-2.5 py-0.5 rounded-lg truncate max-w-xs">
                {file.name}
              </span>
              {src && !proxyReady && !uploading && (
                <span className="text-[11px] text-amber-300 font-mono">Proxy {proxyPct}%</span>
              )}
              <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-colors">
                <Film size={14} className="text-ilred" />
                <span className="hidden sm:inline">Change Video</span>
                <input
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) pick(picked, tab);
                  }}
                />
              </label>
              <button
                onClick={runExport}
                disabled={!src || uploading || jobBusy || !dur}
                className="flex items-center gap-1.5 bg-ilred hover:bg-red-600 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-white/20 shadow-[0_0_18px_rgba(229,50,45,0.4)] disabled:opacity-50 transition-colors"
              >
                {jobBusy ? <Loader2 className="animate-spin" size={14} /> : <Download size={14} />}
                {jobBusy ? `${jobPct}%` : 'Export'}
              </button>
              <button
                onClick={() => reset(true)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-colors"
                title="Close video & stop upload"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={Boolean(demoLoading)}
              onClick={() => loadDemo(DEMO_VIDEOS[0], 'trim')}
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-ilred/90 hover:bg-ilred text-white border border-white/20 shadow-[0_0_16px_rgba(229,50,45,0.35)] disabled:opacity-60 transition-colors"
            >
              {demoLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {demoLoading ? 'Generating Demo...' : 'Open Demo Clip'}
            </button>
          )}
        </div>

        {!file ? (
          /* EMPTY STUDIO + 3 ANIMATED DEMO VIDEO CLIPS */
          <div
            className="flex-1 overflow-auto p-6 flex items-center justify-center"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div className="w-full max-w-3xl space-y-6">
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDropFile}
                className={`relative block overflow-hidden rounded-3xl p-8 sm:p-10 text-center border-2 border-dashed cursor-pointer transition-colors shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl ${
                  dragOver
                    ? 'bg-neutral-950/90 border-ilred'
                    : 'bg-white/[0.05] border-white/20 hover:border-ilred hover:bg-white/[0.08]'
                }`}
              >
                <div className="hidden md:block pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full bg-ilred/25 blur-3xl" />
                <div className="hidden md:block pointer-events-none absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-ilred/20 border border-ilred/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(229,50,45,0.35)]">
                    <Upload className="text-ilred" size={30} />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    Drop your video here, or click to browse
                  </h2>
                  <p className="text-sm text-gray-300 mt-1.5">
                    MP4, MOV, MKV, WEBM · Any file size — streams directly to FFmpeg engine
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl border border-white/20 shadow-[0_0_20px_rgba(229,50,45,0.45)] transition-colors">
                    Select Video
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-3 text-[11px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> H.264 MP4 Export
                    </span>
                    <span>•</span>
                    <span>480p Fast Proxy</span>
                    <span>•</span>
                    <span>Background Export</span>
                  </div>
                </div>
                <input
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) pick(picked);
                  }}
                />
              </label>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-ilred" /> Or try an Animated Demo Clip (with Audio)
                  </p>
                  <span className="text-[11px] text-gray-400">Generated in ~3s · Full timeline test</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {DEMO_VIDEOS.map((demo) => {
                    const isGen = demoLoading === demo.id;
                    return (
                      <button
                        key={demo.id}
                        type="button"
                        disabled={Boolean(demoLoading)}
                        onClick={() => loadDemo(demo, 'trim')}
                        className="group text-left bg-white/[0.05] backdrop-blur-xl rounded-2xl overflow-hidden border border-white/15 shadow-lg hover:border-ilred hover:-translate-y-1 disabled:opacity-60 transition-transform"
                      >
                        <div className="relative overflow-hidden">
                          <DemoVideoThumb id={demo.id} />
                          <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white border border-white/15">
                            {demo.tag}
                          </span>
                          {isGen && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center gap-1.5 text-xs font-bold text-white">
                              <Loader2 size={14} className="animate-spin text-ilred" /> Creating...
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-100 group-hover:text-ilred truncate">
                            {demo.name}
                          </span>
                          <Play size={12} className="text-ilred shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              {error && <p className="text-xs text-red-400 text-center">{error}</p>}
            </div>
          </div>
        ) : (
          /* ACTIVE VIDEO PLAYER + TIMELINE */
          <>
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center bg-black/80 p-4 relative">
              {uploading ? (
                <div className="w-full max-w-md p-6 rounded-2xl bg-neutral-950/90 backdrop-blur-xl border border-white/15 text-center space-y-3">
                  <p className="text-sm font-semibold">Uploading... {upPct}%</p>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-2 bg-ilred rounded-full transition-all" style={{ width: `${upPct}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (uploadTaskIdRef.current) cancelTask(uploadTaskIdRef.current);
                      else reset(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-xs font-semibold transition-colors"
                  >
                    <Square size={11} className="fill-current" />
                    Cancel Upload
                  </button>
                </div>
              ) : url ? (
                <video
                  ref={vref}
                  src={url}
                  onLoadedMetadata={onMeta}
                  onTimeUpdate={onTime}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onClick={toggle}
                  onError={() => setNote('The original preview cannot play in this browser. Waiting for the proxy...')}
                  className="max-h-full max-w-full cursor-pointer rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
                  style={{ filter: previewFilter, transform: previewTransform }}
                />
              ) : null}
              {note && !uploading && (
                <p className="absolute bottom-2 left-3 text-xs px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-amber-300">
                  {note}
                </p>
              )}
            </div>

            {/* Glassy Transport Bar */}
            <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-neutral-950/80 backdrop-blur-xl border-t border-white/10">
              <button
                onClick={toggle}
                disabled={!url}
                className="p-2 rounded-full bg-ilred hover:bg-red-600 text-white shadow-[0_0_14px_rgba(229,50,45,0.45)] disabled:opacity-40 transition-colors"
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <span className="text-xs font-mono text-gray-200 bg-white/[0.07] border border-white/10 px-2.5 py-1 rounded-lg">
                {fmtTime(cursor)} / {fmtTime(dur)}
              </span>
              <button
                onClick={split}
                className="flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/70 text-amber-300 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-amber-400/25 transition-colors"
              >
                <Scissors size={14} /> Split
              </button>
              <button
                onClick={toggleSeg}
                disabled={!seg}
                className="flex items-center gap-1.5 bg-white/[0.06] border border-white/15 px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-white/15 disabled:opacity-35 transition-colors"
              >
                {seg && removed.includes(seg.key) ? <><Undo2 size={14} /> Restore</> : <><Trash2 size={14} /> Remove segment</>}
              </button>
              <span className="ml-auto text-xs text-gray-400 font-mono">
                Start {fmtTime(start)} · End {fmtTime(end)}
              </span>
            </div>

            {/* Timeline */}
            <div className="px-4 pb-4 pt-7 bg-neutral-950/90 border-t border-white/10">
              <div ref={trackRef} onMouseDown={(e) => begin(e, 'playhead')}
                className="relative h-16 bg-white/[0.06] border border-white/10 rounded-xl cursor-pointer">
                <canvas ref={thumbRef} className="absolute inset-0 w-full h-full rounded-xl" />

                {dur > 0 && (
                  <>
                    <div className="absolute inset-y-0 left-0 bg-black/70 pointer-events-none rounded-l-xl"
                      style={{ width: `${(start / dur) * 100}%` }} />
                    <div className="absolute inset-y-0 right-0 bg-black/70 pointer-events-none rounded-r-xl"
                      style={{ left: `${(end / dur) * 100}%` }} />

                    {segs.filter((g) => removed.includes(g.key)).map((g) => (
                      <div key={g.key} className="absolute inset-y-0 bg-red-900/75 pointer-events-none"
                        style={{ left: `${(g.s / dur) * 100}%`, width: `${((g.e - g.s) / dur) * 100}%` }} />
                    ))}

                    <div className="absolute inset-y-0 border-y-[3px] border-yellow-400 pointer-events-none"
                      style={{ left: `${(start / dur) * 100}%`, width: `${((end - start) / dur) * 100}%` }} />

                    {cuts.map((t) => (
                      <div key={t} title="Click to remove this cut"
                        onMouseDown={(e) => { e.stopPropagation(); setCuts((c) => c.filter((x) => x !== t)); }}
                        className="absolute inset-y-0 w-1.5 -ml-[3px] bg-white hover:bg-red-400 cursor-pointer"
                        style={{ left: `${(t / dur) * 100}%` }} />
                    ))}

                    <div onMouseDown={(e) => begin(e, 'start')}
                      className="absolute -top-1 -bottom-1 w-3 -ml-3 bg-yellow-400 rounded-l cursor-ew-resize"
                      style={{ left: `${(start / dur) * 100}%` }} />
                    <div onMouseDown={(e) => begin(e, 'end')}
                      className="absolute -top-1 -bottom-1 w-3 bg-yellow-400 rounded-r cursor-ew-resize"
                      style={{ left: `${(end / dur) * 100}%` }} />

                    <div className="absolute -top-2 -bottom-2 w-0.5 bg-white pointer-events-none"
                      style={{ left: `${(cursor / dur) * 100}%` }}>
                      <div className="absolute -top-6 -translate-x-1/2 bg-yellow-400 text-black text-[11px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap">
                        {fmtTime(cursor)}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="relative mt-2 h-12 bg-white/[0.05] border border-white/10 rounded-xl overflow-hidden">
                <canvas ref={audioRef} className="w-full h-full" />
                {!peakArr.length && (
                  <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">
                    Audio track (left empty if this video has no audio)
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Right Glassy Dark Panel */}
      <aside className="relative z-10 w-full lg:w-80 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 shadow-[inset_1px_0_0_rgba(255,255,255,0.08)] flex flex-col">
        {!file ? (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-white/15 bg-white/[0.04]">
              <p className="text-[11px] uppercase tracking-wider text-ilred font-bold">Video Studio Toolkit</p>
              <h3 className="text-sm font-bold text-white mt-0.5">Click any tool to test with Demo</h3>
            </div>

            <div className="p-3.5 space-y-2 flex-1 overflow-y-auto">
              {VIDEO_TOOLKIT.map(({ id, label, desc, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  disabled={Boolean(demoLoading)}
                  onClick={() => loadDemo(DEMO_VIDEOS[0], id)}
                  className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-ilred/15 hover:border-ilred/50 disabled:opacity-50 transition-colors group"
                >
                  <div className="p-2 rounded-lg bg-white/10 border border-white/15 text-ilred group-hover:bg-ilred group-hover:text-white transition-colors shrink-0">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-100 group-hover:text-white">{label}</p>
                    <p className="text-[11px] text-gray-400 leading-snug mt-0.5">{desc}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-2">
              <button
                type="button"
                disabled={Boolean(demoLoading)}
                onClick={() => loadDemo(DEMO_VIDEOS[1], 'adjust')}
                className="w-full flex items-center justify-center gap-2 bg-ilred/90 hover:bg-ilred text-white text-xs font-bold py-2.5 rounded-xl border border-white/20 shadow-[0_0_18px_rgba(229,50,45,0.35)] disabled:opacity-50 transition-colors"
              >
                {demoLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {demoLoading ? 'Generating Clip...' : 'Try Demo with Color Grading'}
              </button>
              <p className="text-[11px] text-gray-400 text-center">
                Exports run in background — you can switch pages anytime.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="p-3 space-y-1 border-b border-white/15 bg-white/[0.03]">
              {MENU.map(([k, label, Icon]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                    tab === k
                      ? 'bg-ilred/25 border-ilred text-white shadow-[0_0_16px_rgba(229,50,45,0.3)]'
                      : 'border-transparent text-gray-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={16} className={tab === k ? 'text-ilred' : 'text-gray-400'} /> {label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              {tab === 'trim' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <NumIn label="Start" value={start} max={dur} onChange={(v) => setStart(Math.min(v, end - 0.1))} />
                    <NumIn label="End" value={end} max={dur} onChange={(v) => setEnd(Math.max(v, start + 0.1))} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setStart(Math.min(cursor, end - 0.1))} className="bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">Start = playhead</button>
                    <button onClick={() => setEnd(Math.max(cursor, start + 0.1))} className="bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">End = playhead</button>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Drag the yellow handles on the timeline. Press Split at the playhead, or click the white line to add a cut. Removed segments appear in red.
                  </p>

                  <label className="flex items-start gap-2 text-xs text-gray-200 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <input type="checkbox" className="mt-0.5 accent-red-500" checked={single} onChange={(e) => setSingle(e.target.checked)} />
                    <span>Join all kept parts into one video (removed sections are excluded)</span>
                  </label>

                  <p className="text-[11px] text-gray-300">
                    Cuts: {cuts.length} · {single
                      ? `One video will be created (${keptCount} parts joined)`
                      : `Export will create ${keptCount} separate video(s)`}
                  </p>
                </>
              )}

              {tab === 'transform' && (
                <>
                  <label className="block text-xs font-semibold text-gray-300">
                    Rotate
                    <select
                      value={rot}
                      onChange={(e) => setRot(e.target.value)}
                      className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none focus:border-ilred"
                    >
                      {ROT.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setFlipH(!flipH)}
                      className={`border rounded-xl py-2 text-xs font-semibold transition-colors ${
                        flipH ? 'bg-ilred/25 border-ilred text-white' : 'bg-white/[0.06] border-white/15 text-gray-200 hover:bg-white/15'
                      }`}
                    >
                      Flip horizontal
                    </button>
                    <button
                      onClick={() => setFlipV(!flipV)}
                      className={`border rounded-xl py-2 text-xs font-semibold transition-colors ${
                        flipV ? 'bg-ilred/25 border-ilred text-white' : 'bg-white/[0.06] border-white/15 text-gray-200 hover:bg-white/15'
                      }`}
                    >
                      Flip vertical
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-gray-200 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <input type="checkbox" checked={mute} onChange={(e) => setMute(e.target.checked)} className="accent-red-500" />
                    Audio hata do (mute)
                  </label>
                </>
              )}

              {tab === 'adjust' && (
                <>
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Color presets</p>
                  <div className="grid grid-cols-3 gap-y-3 justify-items-center p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                    {GRADES.map((g) => (
                      <Swatch
                        key={g.id}
                        dark
                        color={COLOR_DOTS[g.id]}
                        label={g.label}
                        active={grade === g.id}
                        onClick={() => setGrade(g.id)}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold pt-1">Fine tuning</p>
                  <DSlider label="Brightness" value={adj.b} min={-0.5} max={0.5} step={0.01} onChange={(v) => setAdj({ ...adj, b: v })} />
                  <DSlider label="Contrast" value={adj.c} min={0.5} max={2} step={0.01} onChange={(v) => setAdj({ ...adj, c: v })} />
                  <DSlider label="Saturation" value={adj.s} min={0} max={2} step={0.01} onChange={(v) => setAdj({ ...adj, s: v })} />
                  <button
                    onClick={() => { setGrade('none'); setAdj({ b: 0, c: 1, s: 1 }); }}
                    className="w-full bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15"
                  >
                    Reset all colors
                  </button>
                </>
              )}

              {tab === 'speed' && (
                <>
                  <p className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Speed (video &amp; audio)</p>
                  <div className="grid grid-cols-3 gap-2">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSpeed(s)}
                        className={`border rounded-xl py-2.5 text-xs font-bold transition-colors ${
                          speed === s
                            ? 'bg-ilred/25 border-ilred text-white shadow-[0_0_14px_rgba(229,50,45,0.3)]'
                            : 'bg-white/[0.06] border-white/15 text-gray-200 hover:bg-white/15'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </>
              )}

              {tab === 'text' && (
                <p className="text-xs text-gray-400 p-3 rounded-xl bg-white/[0.04] border border-white/10 leading-relaxed">
                  Text overlays on video are not included in the export yet. A font file is required, which will be added in a future update.
                </p>
              )}

              {error && <p className="text-xs text-red-400">{error}</p>}

              {jobBusy && (
                <div className="p-3 rounded-xl bg-white/[0.05] border border-white/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-gray-200 font-semibold">Exporting... {jobPct}%</p>
                    <button
                      type="button"
                      onClick={() => runningVideoTask && cancelTask(runningVideoTask.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-[11px] font-semibold transition-colors"
                    >
                      <Square size={9} className="fill-current" />
                      Stop
                    </button>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-2 bg-ilred rounded-full transition-all" style={{ width: `${jobPct}%` }} />
                  </div>
                </div>
              )}

              {outs.map((o) => (
                <a key={o.url} href={BACKEND + o.url} download={o.name}
                  className="block text-center bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl transition-colors">
                  Download {o.name}
                </a>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}