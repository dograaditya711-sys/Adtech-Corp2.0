import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload, Download, Loader2, Play, Square, X, Scissors, Undo2, Trash2,
  Sparkles, Volume2, Gauge, Wand2, Music, ShieldCheck, SlidersHorizontal,
} from 'lucide-react';
import { decodeAudio, encodeWav, peaks, fmtTime, clamp } from '../lib/media';
import { useTasks } from '../context/TaskContext';
import { cacheGet, cacheSet, cacheDel } from '../lib/cache';

const AUDIO_CACHE_KEY = 'audio_editor_state';

const TABS = [
  ['trim', 'Trim'],
  ['split', 'Split'],
  ['volume', 'Volume'],
  ['speed', 'Speed'],
  ['effects', 'Effects'],
];
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const ECHO_DELAY = 0.25;

const DEMO_TRACKS = [
  { id: 'lofi', name: 'Lo-Fi Chill Beat', tag: '10s · Warm', file: 'demo-lofi-beat.wav', grad: 'from-rose-600/80 to-amber-500/70' },
  { id: 'synth', name: 'Synthwave Pulse', tag: '10s · Retro', file: 'demo-synthwave.wav', grad: 'from-fuchsia-600/80 to-cyan-500/70' },
  { id: 'ringtone', name: 'Crystal Ringtone', tag: '8s · Crisp', file: 'demo-ringtone.wav', grad: 'from-emerald-500/80 to-teal-600/70' },
  { id: 'ambient', name: 'Studio Chime', tag: '10s · Calm', file: 'demo-studio-chime.wav', grad: 'from-indigo-500/80 to-red-500/70' },
];

const AUDIO_TOOLKIT = [
  { id: 'trim', label: 'Trim & Ringtone Cut', desc: 'Precision start/end selection & 30s ringtone cut', icon: SlidersHorizontal },
  { id: 'split', label: 'Multi-Split & Remove', desc: 'Cut unwanted parts & merge kept segments', icon: Scissors },
  { id: 'volume', label: 'Volume, Fade & Norm', desc: 'Boost up to 300%, smooth fade-in/out & normalize', icon: Volume2 },
  { id: 'speed', label: 'Speed Control', desc: 'Slow down 0.5x or speed up to 2x instantly', icon: Gauge },
  { id: 'effects', label: 'Reverse & Echo FX', desc: 'Play backwards or layer studio echo repeats', icon: Wand2 },
];

const yieldFrame = () => new Promise((r) => setTimeout(r, 0));

function makeDemoAudioFile(demo) {
  const sr = 44100;
  const durSec = demo.id === 'ringtone' ? 8 : 10;
  const len = sr * durSec;
  const buf = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: sr });
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);

  const scales = {
    lofi: [220, 261.63, 329.63, 392, 293.66, 349.23, 440, 329.63],
    synth: [130.81, 196, 261.63, 311.13, 392, 311.13, 261.63, 196],
    ringtone: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 880, 1046.5],
    ambient: [174.61, 220, 261.63, 329.63, 349.23, 261.63, 220, 196],
  };
  const notes = scales[demo.id] || scales.lofi;
  const beatDur = demo.id === 'ringtone' ? 0.25 : demo.id === 'synth' ? 0.3125 : 0.5;

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const step = Math.floor(t / beatDur);
    const localT = t % beatDur;
    const freq = notes[step % notes.length];
    const env = Math.exp(-localT * (demo.id === 'ambient' ? 2.2 : 5.5));

    let sig = Math.sin(2 * Math.PI * freq * t) * 0.35 * env;
    sig += Math.sin(2 * Math.PI * freq * 2 * t) * 0.14 * env;

    if (demo.id === 'lofi' || demo.id === 'synth') {
      const kickT = t % (beatDur * 2);
      const kick = Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-kickT * 28)) * kickT) * Math.exp(-kickT * 12) * 0.42;
      sig += kick;
    }
    if (demo.id === 'ambient') {
      sig += Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.22 * (0.5 + 0.5 * Math.sin(t * 1.5));
    }

    const fade = Math.min(1, t * 4, (durSec - t) * 3);
    const pan = 0.5 + 0.2 * Math.sin(t * 1.8);
    L[i] = clamp(sig * fade * (1 - pan * 0.3), -0.95, 0.95);
    R[i] = clamp(sig * fade * (0.7 + pan * 0.3), -0.95, 0.95);
  }

  const blob = encodeWav(buf);
  return new File([blob], demo.file, { type: 'audio/wav' });
}

// ---------- audio processing helpers ----------

function copySegment(buf, s, e) {
  const sr = buf.sampleRate;
  const a = Math.floor(s * sr);
  const b = Math.min(buf.length, Math.floor(e * sr));
  const chans = [];
  for (let c = 0; c < buf.numberOfChannels; c++) {
    chans.push(buf.getChannelData(c).slice(a, Math.max(a + 1, b)));
  }
  return chans;
}

function changeSpeed(chans, speed) {
  if (speed === 1) return chans;
  return chans.map((x) => {
    const outLen = Math.max(1, Math.floor(x.length / speed));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * speed;
      const i0 = Math.floor(pos);
      const i1 = Math.min(x.length - 1, i0 + 1);
      const f = pos - i0;
      out[i] = x[i0] * (1 - f) + x[i1] * f;
    }
    return out;
  });
}

function reverseChans(chans) {
  return chans.map((x) => x.slice().reverse());
}

function addEcho(chans, sr, mix) {
  if (mix <= 0) return chans;
  const d = Math.floor(ECHO_DELAY * sr);
  return chans.map((x) => {
    const out = new Float32Array(x.length + d * 3);
    out.set(x, 0);
    for (let k = 1; k <= 3; k++) {
      const g = mix * Math.pow(0.5, k - 1);
      const off = d * k;
      for (let i = 0; i < x.length; i++) out[i + off] += x[i] * g;
    }
    return out;
  });
}

function applyGainFades(chans, sr, { gain, fadeIn, fadeOut }) {
  const n = chans[0].length;
  const fi = Math.floor(fadeIn * sr);
  const fo = Math.floor(fadeOut * sr);
  return chans.map((x) => {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let g = gain;
      if (fi > 0 && i < fi) g *= i / fi;
      if (fo > 0 && n - i < fo) g *= (n - i) / fo;
      out[i] = x[i] * g;
    }
    return out;
  });
}

function normalizeChans(chans, target = 0.95) {
  let peak = 0;
  chans.forEach((x) => { for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i])); });
  if (peak === 0) return chans;
  const k = target / peak;
  return chans.map((x) => x.map((v) => v * k));
}

function joinChans(list, nCh) {
  return Array.from({ length: nCh }, (_, c) => {
    const total = list.reduce((n, p) => n + p[c].length, 0);
    const arr = new Float32Array(total);
    let off = 0;
    list.forEach((p) => { arr.set(p[c], off); off += p[c].length; });
    return arr;
  });
}

function toBuffer(chans, sr) {
  const buf = new AudioBuffer({ length: chans[0].length, numberOfChannels: chans.length, sampleRate: sr });
  chans.forEach((x, c) => buf.copyToChannel(x, c));
  return buf;
}

function DarkNum({ label, value, onChange, max }) {
  return (
    <label className="block text-xs font-semibold text-gray-300">
      {label} (sec)
      <input
        type="number"
        step="0.01"
        min={0}
        max={max}
        value={Number(value).toFixed(2)}
        onChange={(e) => onChange(clamp(Number(e.target.value) || 0, 0, max))}
        className="w-full bg-white/[0.08] border border-white/15 rounded-xl p-2 mt-1 text-white text-sm focus:outline-none focus:border-ilred"
      />
    </label>
  );
}

export default function AudioEditor() {
  const { startTask, updateTask, finishTask, failTask, cancelTask } = useTasks();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('trim');
  const [file, setFile] = useState(null);
  const [buf, setBuf] = useState(null);
  const [dur, setDur] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [cuts, setCuts] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [peakArr, setPeakArr] = useState([]);
  const [gain, setGain] = useState(100);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [reverse, setReverse] = useState(false);
  const [normalize, setNormalize] = useState(false);
  const [echo, setEcho] = useState(0);
  const [single, setSingle] = useState(true);
  const [outs, setOuts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);

  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const srcRef = useRef(null);
  const startedAtRef = useRef(0);
  const fromRef = useRef(0);
  const toRef = useRef(0);
  const rafRef = useRef(0);
  const dragRef = useRef(null);
  const restoredRef = useRef(false);
  const saveTimerRef = useRef(null);
  const exportAbortRef = useRef(null);
  const exportTaskIdRef = useRef(null);
  const outsRef = useRef([]);
  const latest = useRef({});
  latest.current = { start, end, dur };
  outsRef.current = outs;

  useEffect(() => {
    const t = params.get('tab');
    if (t && TABS.some(([k]) => k === t)) setTab(t);
  }, [params]);

  const revokeOuts = (list) => {
    list.forEach((o) => {
      if (o?.url && o.url.startsWith('blob:')) URL.revokeObjectURL(o.url);
    });
  };

  useEffect(() => () => {
    stop();
    revokeOuts(outsRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore previous audio and settings from IndexedDB cache
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await cacheGet(AUDIO_CACHE_KEY);
        if (active && saved?.file) {
          const b = await decodeAudio(saved.file);
          if (!active) return;
          setFile(saved.file);
          setBuf(b);
          setDur(b.duration);
          setStart(saved.start ?? 0);
          setEnd(saved.end ?? b.duration);
          setCursor(0);
          setCuts(saved.cuts || []);
          setRemoved(saved.removed || []);
          setGain(saved.gain ?? 100);
          setFadeIn(saved.fadeIn ?? 0);
          setFadeOut(saved.fadeOut ?? 0);
          setSpeed(saved.speed ?? 1);
          setReverse(Boolean(saved.reverse));
          setNormalize(Boolean(saved.normalize));
          setEcho(saved.echo ?? 0);
          setSingle(saved.single !== undefined ? saved.single : true);
          if (saved.tab) setTab(saved.tab);
          setPeakArr(peaks(b, 1200));
        }
      } catch { /* ignore */ }
      restoredRef.current = true;
    })();

    const onCacheCleared = () => reset(false);
    window.addEventListener('adtech-cache-cleared', onCacheCleared);
    return () => {
      active = false;
      window.removeEventListener('adtech-cache-cleared', onCacheCleared);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Save audio file and edits to IndexedDB cache
  useEffect(() => {
    if (!restoredRef.current || !file) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      cacheSet(AUDIO_CACHE_KEY, {
        file, start, end, cuts, removed, gain, fadeIn, fadeOut, speed, reverse, normalize, echo, single, tab,
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(saveTimerRef.current);
  }, [file, start, end, cuts, removed, gain, fadeIn, fadeOut, speed, reverse, normalize, echo, single, tab]);

  // Neon Dark Studio Waveform Draw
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

    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(0, H / 2 - 0.5, W, 1);

    g.fillStyle = 'rgba(229, 50, 45, 0.22)';
    g.fillRect(X(start), 0, Math.max(0, X(end) - X(start)), H);

    const pts = [0, ...cuts.filter((t) => t > 0 && t < dur).sort((a, b) => a - b), dur];
    for (let i = 0; i < pts.length - 1; i++) {
      if (removed.includes(pts[i].toFixed(2))) {
        g.fillStyle = 'rgba(0, 0, 0, 0.65)';
        g.fillRect(X(pts[i]), 0, X(pts[i + 1]) - X(pts[i]), H);
      }
    }

    const bw = Math.max(1.2, W / peakArr.length);
    peakArr.forEach((p, i) => {
      const t = (i / peakArr.length) * dur;
      const inSel = t >= start && t <= end;
      g.fillStyle = inSel ? '#ff4d4d' : 'rgba(255,255,255,0.28)';
      const bh = Math.max(2, p * H * 0.88);
      g.fillRect((i / peakArr.length) * W, (H - bh) / 2, bw * 0.72, bh);
    });

    g.fillStyle = '#facc15';
    g.fillRect(X(start), 0, 2.5, H);
    g.fillRect(X(end) - 2.5, 0, 2.5, H);

    g.fillStyle = '#ffffff';
    cuts.forEach((t) => g.fillRect(X(t) - 1, 0, 2, H));

    g.fillStyle = '#34d399';
    g.fillRect(X(cursor) - 1, 0, 2, H);
  }, [peakArr, start, end, cuts, removed, cursor, dur]);

  useEffect(() => {
    const mv = (e) => {
      const mode = dragRef.current;
      if (!mode || !canvasRef.current) return;
      const { start: s, end: en, dur: D } = latest.current;
      const r = canvasRef.current.getBoundingClientRect();
      const t = clamp((e.clientX - r.left) / r.width, 0, 1) * D;
      if (mode === 'start') setStart(clamp(t, 0, en - 0.05));
      else if (mode === 'end') setEnd(clamp(t, s + 0.05, D));
      else setCursor(t);
    };
    const up = () => { dragRef.current = null; };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const onWaveDown = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const t = clamp((e.clientX - r.left) / r.width, 0, 1) * dur;
    const nearStart = Math.abs(t - start) < dur * 0.025;
    const nearEnd = Math.abs(t - end) < dur * 0.025;
    if (e.shiftKey || nearStart) dragRef.current = 'start';
    else if (nearEnd) dragRef.current = 'end';
    else { dragRef.current = 'cursor'; setCursor(t); }
  };

  const abortActiveExport = () => {
    const oldTaskId = exportTaskIdRef.current;
    const oldController = exportAbortRef.current;
    exportTaskIdRef.current = null;
    exportAbortRef.current = null;
    if (oldTaskId) {
      cancelTask(oldTaskId);
    } else if (oldController) {
      try { oldController.abort(); } catch { /* ignore */ }
    }
    setBusy(false);
  };

  const pick = async (f, targetTab = 'trim') => {
    if (!f) return;
    try {
      abortActiveExport();
      const b = await decodeAudio(f);
      stop();
      revokeOuts(outsRef.current);
      setFile(f);
      setBuf(b);
      setDur(b.duration);
      setStart(0);
      setEnd(b.duration);
      setCursor(0);
      setCuts([]);
      setRemoved([]);
      setOuts([]);
      setHistory([]);
      setTab(targetTab);
      setPeakArr(peaks(b, 1200));
      setError('');
    } catch {
      setError('This audio could not be decoded. Please try MP3, WAV, or OGG.');
    }
  };

  const loadDemo = async (demo = DEMO_TRACKS[0], targetTab = 'trim') => {
    try {
      const f = makeDemoAudioFile(demo);
      await pick(f, targetTab);
    } catch (e) {
      setError('Could not load the demo audio: ' + e.message);
    }
  };

  const onDropFile = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('audio/')) pick(f);
  };

  const reset = (clearStorage = true) => {
    abortActiveExport();
    stop();
    revokeOuts(outsRef.current);
    if (clearStorage) cacheDel(AUDIO_CACHE_KEY).catch(() => {});
    setFile(null);
    setBuf(null);
    setDur(0);
    setPeakArr([]);
    setOuts([]);
    setError('');
  };

  // ---------- playback ----------
  function stop() {
    cancelAnimationFrame(rafRef.current);
    try { srcRef.current?.stop(); } catch { /* already stopped */ }
    srcRef.current = null;
    setPlaying(false);
  }

  const tick = () => {
    const ctx = ctxRef.current;
    if (!ctx || !srcRef.current) return;
    const t = fromRef.current + (ctx.currentTime - startedAtRef.current);
    if (t >= toRef.current) {
      setCursor(toRef.current);
      stop();
      return;
    }
    setCursor(t);
    rafRef.current = requestAnimationFrame(tick);
  };

  const play = (from, to) => {
    if (!buf) return;
    stop();
    const ctx = ctxRef.current || (ctxRef.current = new (window.AudioContext || window.webkitAudioContext)());
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(ctx.destination);
    s.start(0, from, Math.max(0.05, to - from));
    srcRef.current = s;
    fromRef.current = from;
    toRef.current = to;
    startedAtRef.current = ctx.currentTime;
    s.onended = () => { if (srcRef.current === s) stop(); };
    setPlaying(true);
    rafRef.current = requestAnimationFrame(tick);
  };

  // ---------- segments ----------
  const segments = () => {
    const pts = [
      start,
      ...cuts.filter((t) => t > start + 0.02 && t < end - 0.02).sort((a, b) => a - b),
      end,
    ];
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      out.push({ s: pts[i], e: pts[i + 1], key: pts[i].toFixed(2) });
    }
    return out;
  };
  const segs = dur ? segments() : [];
  const seg = segs.find((g) => cursor >= g.s && cursor < g.e);
  const keptCount = segs.filter((g) => !removed.includes(g.key)).length;

  // ---------- history (undo) ----------
  const snapshot = () => ({ start, end, cuts, removed, gain, fadeIn, fadeOut, speed, reverse, normalize, echo });
  const pushHistory = () => setHistory((h) => [...h.slice(-19), snapshot()]);

  const undo = () => {
    if (!history.length) return;
    const last = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setStart(last.start);
    setEnd(last.end);
    setCuts(last.cuts);
    setRemoved(last.removed);
    setGain(last.gain);
    setFadeIn(last.fadeIn);
    setFadeOut(last.fadeOut);
    setSpeed(last.speed);
    setReverse(last.reverse);
    setNormalize(last.normalize);
    setEcho(last.echo);
  };

  const split = () => {
    const t = +cursor.toFixed(2);
    if (t <= start + 0.02 || t >= end - 0.02) return setError('Keep the cursor inside the trim range (selection)');
    setError('');
    pushHistory();
    setCuts((c) => (c.some((x) => Math.abs(x - t) < 0.02) ? c : [...c, t].sort((a, b) => a - b)));
  };

  const toggleSeg = () => {
    if (!seg) return;
    pushHistory();
    setRemoved((r) => (r.includes(seg.key) ? r.filter((k) => k !== seg.key) : [...r, seg.key]));
  };

  const removeCut = (t) => {
    pushHistory();
    setCuts((c) => c.filter((x) => x !== t));
  };

  // ---------- export (with real Stop/Cancel support) ----------
  const runExport = async () => {
    if (!buf) return;
    const keep = segs.filter((g) => !removed.includes(g.key));
    if (!keep.length) return setError('Keep at least one segment (restore a removed segment)');
    if (keep.some((g) => g.e <= g.s)) return setError('Check that start and end are valid');

    abortActiveExport();
    revokeOuts(outsRef.current);
    setBusy(true);
    setError('');
    setOuts([]);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    const base = file.name.replace(/\.[^.]+$/, '');
    const taskId = startTask({
      title: `Exporting ${base} (WAV)`,
      type: 'audio',
      route: '/audio-editor',
      locationLabel: 'Audio Editor',
      detail: 'Processing audio...',
      controller,
      onCancel: () => {
        if (exportAbortRef.current === controller) {
          exportAbortRef.current = null;
          exportTaskIdRef.current = null;
          setBusy(false);
        }
      },
    });
    exportTaskIdRef.current = taskId;

    try {
      await yieldFrame();
      if (controller.signal.aborted) return;

      const sr = buf.sampleRate;
      const nCh = buf.numberOfChannels;

      updateTask(taskId, { progress: 25, detail: 'Applying edits & effects...' });

      const processSeg = (g) => {
        let chans = copySegment(buf, g.s, g.e);
        chans = changeSpeed(chans, speed);
        if (echo > 0) chans = addEcho(chans, sr, echo / 100);
        if (reverse) chans = reverseChans(chans);
        return chans;
      };

      const finish = (chans) => {
        let c = applyGainFades(chans, sr, { gain: gain / 100, fadeIn, fadeOut });
        if (normalize) c = normalizeChans(c);
        return toBuffer(c, sr);
      };

      if (single) {
        const processed = [];
        for (let i = 0; i < keep.length; i++) {
          if (controller.signal.aborted) return;
          processed.push(processSeg(keep[i]));
          updateTask(taskId, {
            progress: Math.round(25 + ((i + 1) / keep.length) * 45),
            detail: `Processing part ${i + 1}/${keep.length}...`,
          });
          await yieldFrame();
        }
        if (controller.signal.aborted) return;

        updateTask(taskId, { progress: 80, detail: 'Encoding & caching WAV...' });
        await yieldFrame();
        if (controller.signal.aborted) return;

        const merged = joinChans(processed, nCh);
        const out = finish(merged);
        const blob = encodeWav(out);
        if (controller.signal.aborted) return;

        const name = `${base}-edited.wav`;
        const cacheKey = `task_out_${taskId}_0`;
        await cacheSet(cacheKey, blob);
        if (controller.signal.aborted) {
          cacheDel(cacheKey).catch(() => {});
          return;
        }

        setOuts([{ name, url: URL.createObjectURL(blob), len: out.duration.toFixed(2) }]);
        finishTask(taskId, `${name} ready!`, [{ name, cacheKey }]);
      } else {
        const res = [];
        const widgetOuts = [];
        for (let i = 0; i < keep.length; i++) {
          if (controller.signal.aborted) return;
          updateTask(taskId, {
            progress: Math.round(20 + ((i + 1) / keep.length) * 70),
            detail: `Encoding part ${i + 1}/${keep.length}...`,
          });
          await yieldFrame();
          if (controller.signal.aborted) return;

          const out = finish(processSeg(keep[i]));
          const blob = encodeWav(out);
          const name = `${base}-part${i + 1}.wav`;
          const cacheKey = `task_out_${taskId}_${i}`;
          await cacheSet(cacheKey, blob);
          if (controller.signal.aborted) {
            cacheDel(cacheKey).catch(() => {});
            return;
          }
          res.push({ name, url: URL.createObjectURL(blob), len: out.duration.toFixed(2) });
          widgetOuts.push({ name, cacheKey });
        }
        setOuts(res);
        finishTask(taskId, `${res.length} WAV files ready!`, widgetOuts);
      }
    } catch (e) {
      if (controller.signal.aborted) return;
      const msg = 'Export fail: ' + e.message;
      setError(msg);
      failTask(taskId, msg);
    } finally {
      if (exportAbortRef.current === controller) {
        exportAbortRef.current = null;
        exportTaskIdRef.current = null;
        setBusy(false);
      }
    }
  };

  const resetEffects = () => {
    pushHistory();
    setGain(100);
    setFadeIn(0);
    setFadeOut(0);
    setSpeed(1);
    setReverse(false);
    setNormalize(false);
    setEcho(0);
  };

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow (hidden on mobile for smooth FPS) */}
      <div className="hidden md:block pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="hidden md:block pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      {/* Left: Studio Workspace / Empty State */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Glassy Dark Top Bar */}
        <div className="flex items-center gap-2.5 bg-neutral-950/70 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <span className="font-bold text-white tracking-tight">Audio Editor</span>
          {file ? (
            <>
              <span className="hidden sm:inline-block text-xs text-gray-300 bg-white/[0.07] border border-white/10 px-2.5 py-0.5 rounded-lg truncate max-w-xs">
                {file.name} · {fmtTime(dur)}
              </span>
              <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-colors">
                <Music size={14} className="text-ilred" />
                <span>Change Audio</span>
                <input
                  type="file"
                  accept="audio/*"
                  hidden
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) pick(picked, tab);
                  }}
                />
              </label>
              <button
                onClick={() => reset(true)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-colors"
                title="Close audio (cache clear)"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => loadDemo(DEMO_TRACKS[0], 'trim')}
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-ilred/90 hover:bg-ilred text-white border border-white/20 shadow-[0_0_16px_rgba(229,50,45,0.35)] transition-colors"
            >
              <Sparkles size={13} /> Open Demo Track
            </button>
          )}
        </div>

        {/* Main Studio Area */}
        <div
          className="flex-1 overflow-auto p-6 flex items-center justify-center"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {!file ? (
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
                    Drop your audio track here, or click to browse
                  </h2>
                  <p className="text-sm text-gray-300 mt-1.5">
                    Supports MP3, WAV, OGG, M4A · Instant browser Web Audio processing
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl border border-white/20 shadow-[0_0_20px_rgba(229,50,45,0.45)] transition-colors">
                    Select Audio File
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-3 text-[11px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> 100% Browser Private
                    </span>
                    <span>•</span>
                    <span>Lossless WAV Export</span>
                    <span>•</span>
                    <span>Auto-Cached Drafts</span>
                  </div>
                </div>
                <input
                  type="file"
                  accept="audio/*"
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
                    <Sparkles size={14} className="text-ilred" /> Or test with a Built-in Synth Track
                  </p>
                  <span className="text-[11px] text-gray-400">Stereo 44.1 kHz · Instant load</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DEMO_TRACKS.map((demo) => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => loadDemo(demo, 'trim')}
                      className="group text-left bg-white/[0.05] backdrop-blur-xl rounded-2xl overflow-hidden border border-white/15 shadow-lg hover:border-ilred hover:-translate-y-1 transition-transform"
                    >
                      <div className={`relative h-20 bg-gradient-to-br ${demo.grad} p-3 flex items-end justify-between`}>
                        <div className="flex items-end gap-1 h-10 w-full opacity-85">
                          {[35, 70, 50, 95, 65, 85, 45, 75, 90, 55, 40, 60].map((h, i) => (
                            <span
                              key={i}
                              style={{ height: `${h}%` }}
                              className="flex-1 rounded-full bg-white/90 group-hover:scale-y-110 transition-transform origin-bottom"
                            />
                          ))}
                        </div>
                        <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white border border-white/15">
                          {demo.tag}
                        </span>
                      </div>
                      <div className="p-2.5">
                        <span className="block text-xs font-bold text-gray-100 group-hover:text-ilred truncate">
                          {demo.name}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              {error && <p className="text-xs text-red-400 text-center">{error}</p>}
            </div>
          ) : (
            <div className="w-full max-w-4xl space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/10">
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">Selection Start</p>
                  <p className="text-sm font-mono font-bold text-amber-300 mt-0.5">{fmtTime(start)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/10 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">Playhead Cursor</p>
                  <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">{fmtTime(cursor)} / {fmtTime(dur)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/10 text-right">
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">Selection End</p>
                  <p className="text-sm font-mono font-bold text-amber-300 mt-0.5">{fmtTime(end)}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-neutral-950/75 backdrop-blur-2xl border border-white/15 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                <canvas ref={canvasRef} onMouseDown={onWaveDown} className="w-full h-48 cursor-crosshair block rounded-xl bg-black/40" />
              </div>

              <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-white/[0.05] backdrop-blur-xl border border-white/15">
                <button
                  onClick={() => (playing ? stop() : play(cursor, end))}
                  className="flex items-center gap-2 bg-ilred hover:bg-red-600 text-white rounded-xl px-4 py-2 text-xs font-bold shadow-[0_0_16px_rgba(229,50,45,0.4)] transition-colors"
                >
                  {playing ? <Square size={15} /> : <Play size={15} />}
                  {playing ? 'Stop' : 'Play from cursor'}
                </button>
                <button
                  onClick={() => play(start, end)}
                  className="bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl px-4 py-2 text-xs font-semibold transition-colors"
                >
                  Play selection ({fmtTime(Math.max(0, end - start))})
                </button>
                <button
                  onClick={undo}
                  disabled={!history.length}
                  className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/15 border border-white/15 text-gray-200 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-35 transition-colors"
                >
                  <Undo2 size={14} /> Undo
                </button>
                <span className="ml-auto text-[11px] text-gray-400">
                  Red = kept · White = cut · Green = cursor
                </span>
              </div>

              <p className="text-xs text-gray-400">
                Click the waveform to set the cursor. Drag the yellow edges (or Shift + click) to adjust the start and end.
              </p>

              {error && <p className="text-sm text-red-400">{error}</p>}
            </div>
          )}
        </div>
      </section>

      {/* Right Glassy Dark Panel */}
      <aside className="relative z-10 w-full lg:w-96 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 shadow-[inset_1px_0_0_rgba(255,255,255,0.08)] flex flex-col">
        {!file ? (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-white/15 bg-white/[0.04]">
              <p className="text-[11px] uppercase tracking-wider text-ilred font-bold">Audio Studio Toolkit</p>
              <h3 className="text-sm font-bold text-white mt-0.5">Click any tool to test with Demo</h3>
            </div>

            <div className="p-3.5 space-y-2 flex-1 overflow-y-auto">
              {AUDIO_TOOLKIT.map(({ id, label, desc, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => loadDemo(DEMO_TRACKS[0], id)}
                  className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-ilred/15 hover:border-ilred/50 transition-colors group"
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
                onClick={() => loadDemo(DEMO_TRACKS[2], 'trim')}
                className="w-full flex items-center justify-center gap-2 bg-ilred/90 hover:bg-ilred text-white text-xs font-bold py-2.5 rounded-xl border border-white/20 shadow-[0_0_18px_rgba(229,50,45,0.35)] transition-colors"
              >
                <Sparkles size={14} /> Try Ringtone Demo
              </button>
              <p className="text-[11px] text-gray-400 text-center">
                Edits auto-save in browser cache until you clear them.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-1 p-3 border-b border-white/15 bg-white/[0.03] text-[11px]">
              {TABS.map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`py-2 rounded-xl font-semibold border transition-colors ${
                    tab === k
                      ? 'bg-ilred text-white border-white/25 shadow-[0_0_14px_rgba(229,50,45,0.4)]'
                      : 'bg-white/[0.06] text-gray-300 border-white/10 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto">
              {tab === 'trim' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <DarkNum label="Start" value={start} max={dur} onChange={(v) => { pushHistory(); setStart(Math.min(v, end - 0.05)); }} />
                    <DarkNum label="End" value={end} max={dur} onChange={(v) => { pushHistory(); setEnd(Math.max(v, start + 0.05)); }} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => { pushHistory(); setStart(Math.min(cursor, end - 0.05)); }} className="bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">
                      Start = cursor
                    </button>
                    <button onClick={() => { pushHistory(); setEnd(Math.max(cursor, start + 0.05)); }} className="bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">
                      End = cursor
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => { pushHistory(); setEnd(Math.min(dur, start + 30)); }}
                      className="bg-ilred/20 border border-ilred/50 text-white rounded-xl py-2 text-xs font-semibold hover:bg-ilred/35"
                    >
                      30s Ringtone
                    </button>
                    <button onClick={() => { pushHistory(); setStart(0); setEnd(dur); }} className="bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">
                      Full track
                    </button>
                  </div>
                </div>
              )}

              {tab === 'split' && (
                <div className="space-y-3">
                  <button onClick={split}
                    className="w-full flex items-center justify-center gap-2 bg-ilred/20 border border-ilred text-white font-semibold py-2.5 rounded-xl hover:bg-ilred/35 text-xs transition-colors">
                    <Scissors size={15} /> Add cut at cursor
                  </button>
                  <button onClick={toggleSeg} disabled={!seg}
                    className="w-full flex items-center justify-center gap-2 bg-white/[0.06] border border-white/15 py-2.5 rounded-xl text-xs font-semibold hover:bg-white/15 disabled:opacity-35 transition-colors">
                    {seg && removed.includes(seg.key) ? <><Undo2 size={14} /> Restore segment</> : <><Trash2 size={14} /> Remove segment at cursor</>}
                  </button>
                  <ul className="space-y-1.5 text-xs">
                    {cuts.length === 0 && <li className="text-gray-400">No cuts yet. The full track will be exported as one file.</li>}
                    {cuts.map((t) => (
                      <li key={t} className="flex justify-between items-center bg-white/[0.05] border border-white/10 rounded-xl px-3 py-2">
                        <span className="font-mono">Cut at {fmtTime(t)}</span>
                        <button onClick={() => removeCut(t)} className="text-gray-400 hover:text-ilred"><X size={14} /></button>
                      </li>
                    ))}
                  </ul>

                  <label className="flex items-start gap-2 text-xs text-gray-200 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <input type="checkbox" className="mt-0.5 accent-red-500" checked={single} onChange={(e) => setSingle(e.target.checked)} />
                    <span>Join all kept parts into one file (removed sections are excluded)</span>
                  </label>

                  <p className="text-[11px] text-gray-400">
                    {single
                      ? `One WAV file will be created. Kept parts: ${keptCount}.`
                      : `Export will create ${keptCount} separate WAV file(s).`}
                  </p>
                </div>
              )}

              {tab === 'volume' && (
                <div className="space-y-4">
                  <label className="block text-xs space-y-1.5">
                    <span className="flex justify-between font-semibold text-gray-200">
                      <span>Volume</span>
                      <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{gain}%</span>
                    </span>
                    <input type="range" min={0} max={300} value={gain} onChange={(e) => setGain(Number(e.target.value))} className="w-full accent-red-500 cursor-pointer" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <DarkNum label="Fade in" value={fadeIn} max={dur} onChange={setFadeIn} />
                    <DarkNum label="Fade out" value={fadeOut} max={dur} onChange={setFadeOut} />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-gray-200 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <input type="checkbox" checked={normalize} onChange={(e) => setNormalize(e.target.checked)} className="accent-red-500" />
                    Normalize (raise the loudest peak to maximum)
                  </label>
                </div>
              )}

              {tab === 'speed' && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Playback Speed</p>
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
                  <p className="text-[11px] text-gray-400">Increasing speed also raises the pitch (tape-style effect).</p>
                </div>
              )}

              {tab === 'effects' && (
                <div className="space-y-4">
                  <label className="flex items-center gap-2 text-xs text-gray-200 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} className="accent-red-500" />
                    Reverse (ulta chalao)
                  </label>
                  <label className="block text-xs space-y-1.5">
                    <span className="flex justify-between font-semibold text-gray-200">
                      <span>Echo</span>
                      <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{echo}%</span>
                    </span>
                    <input type="range" min={0} max={100} value={echo} onChange={(e) => setEcho(Number(e.target.value))} className="w-full accent-red-500 cursor-pointer" />
                  </label>
                  <button onClick={resetEffects} className="w-full bg-white/[0.06] border border-white/15 rounded-xl py-2 text-xs font-semibold hover:bg-white/15">
                    Reset all effects
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-2.5">
              <div className="flex gap-2">
                <button
                  onClick={runExport}
                  disabled={busy}
                  className="flex-1 bg-ilred hover:bg-red-600 text-white font-bold py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                  {busy ? 'Processing...' : single || keptCount === 1 ? 'Export WAV' : 'Alag files download (WAV)'}
                </button>
                {busy && (
                  <button
                    type="button"
                    onClick={abortActiveExport}
                    title="Stop Export"
                    className="px-3.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/40 text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    <Square size={12} className="fill-current" />
                    Stop
                  </button>
                )}
              </div>
              {outs.map((o) => (
                <a key={o.name} href={o.url} download={o.name}
                  className="flex justify-between items-center bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition-colors">
                  <span className="truncate">{o.name}</span><span>{o.len}s</span>
                </a>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}