import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload, Download, Loader2, RotateCw, FlipHorizontal, FlipVertical, X,
  Sparkles, Crop, Maximize2, SlidersHorizontal, Palette, Wand2, Frame, Type,
  ShieldCheck, ImagePlus,
} from 'lucide-react';
import { DEF_FX, loadImageEl, makeSource, renderPipeline, exportBlob } from '../lib/imageFx';
import { clamp } from '../lib/media';
import Swatch, { COLOR_DOTS } from '../components/Swatch';
import { useTasks } from '../context/TaskContext';
import { cacheGet, cacheSet, cacheDel } from '../lib/cache';

const IMAGE_CACHE_KEY = 'image_editor_state';

const TABS = [
  ['crop', 'Crop'],
  ['resize', 'Resize'],
  ['adjust', 'Adjust'],
  ['color', 'Color'],
  ['effects', 'Effects'],
  ['frame', 'Frame'],
  ['text', 'Text'],
];
const FULL = { x: 0, y: 0, w: 1, h: 1 };
const TXT = { value: '', size: 6, x: 5, y: 5, color: '#ffffff', bold: true };
const RATIOS = [['Free', null], ['1:1', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['3:4', 3 / 4]];
const MIN = 0.02;

const PRESETS = [
  ['none', 'Original'], ['warm', 'Warm'], ['cool', 'Cool'], ['vintage', 'Vintage'],
  ['bw', 'B&W'], ['vivid', 'Vivid'], ['fade', 'Faded'], ['drama', 'Dramatic'], ['invert', 'Invert'],
];

const HANDLES = [
  ['nw', '-left-1.5 -top-1.5 cursor-nwse-resize'],
  ['n', 'left-1/2 -translate-x-1/2 -top-1.5 cursor-ns-resize'],
  ['ne', '-right-1.5 -top-1.5 cursor-nesw-resize'],
  ['e', '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize'],
  ['se', '-right-1.5 -bottom-1.5 cursor-nwse-resize'],
  ['s', 'left-1/2 -translate-x-1/2 -bottom-1.5 cursor-ns-resize'],
  ['sw', '-left-1.5 -bottom-1.5 cursor-nesw-resize'],
  ['w', '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize'],
];

const DEMO_ITEMS = [
  { id: 'sunset', name: 'Himalayan Sunset', tag: 'Landscape', file: 'demo-himalayan-sunset.png' },
  { id: 'neon', name: 'Neon Cyber Studio', tag: 'Dark Neon', file: 'demo-neon-studio.png' },
  { id: 'prism', name: 'Abstract Prism', tag: 'Vibrant', file: 'demo-abstract-prism.png' },
  { id: 'product', name: 'Studio Spotlight', tag: 'Minimal', file: 'demo-studio-spotlight.png' },
];

const TOOL_PREVIEW = [
  { id: 'crop', label: 'Crop & Rotate', desc: 'Aspect ratios, 8 handles, flip & 90° rotate', icon: Crop },
  { id: 'resize', label: 'Smart Resize', desc: 'Custom px dimensions & aspect ratio lock', icon: Maximize2 },
  { id: 'adjust', label: 'Light & Tone', desc: 'Brightness, contrast, saturation, hue & temp', icon: SlidersHorizontal },
  { id: 'color', label: 'Color Presets', desc: '9 cinematic filters, grayscale & invert', icon: Palette },
  { id: 'effects', label: 'Pro Effects', desc: 'Blur, sharpen, vignette, film grain & pixelate', icon: Wand2 },
  { id: 'frame', label: 'Frames', desc: 'Clean borders with custom width & color', icon: Frame },
  { id: 'text', label: 'Text Overlay', desc: 'Add bold headings anywhere on your photo', icon: Type },
];

function drawDemoArtwork(ctx, w, h, id) {
  ctx.save();
  if (id === 'sunset') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.4, '#581c87');
    sky.addColorStop(0.75, '#ea580c');
    sky.addColorStop(1, '#fde047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.64, h * 0.44, w * 0.02, w * 0.64, h * 0.44, w * 0.28);
    glow.addColorStop(0, 'rgba(254,240,138,0.95)');
    glow.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(w * 0.64, h * 0.44, w * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fill();

    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w * 0.2, h * 0.48);
    ctx.lineTo(w * 0.42, h * 0.64);
    ctx.lineTo(w * 0.62, h * 0.44);
    ctx.lineTo(w * 0.84, h * 0.6);
    ctx.lineTo(w, h * 0.5);
    ctx.lineTo(w, h * 0.74);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.fillStyle = 'rgba(253,224,71,0.35)';
    for (let i = 0; i < 6; i++) {
      const rw = w * (0.14 - i * 0.018);
      ctx.fillRect(w * 0.64 - rw / 2, h * (0.77 + i * 0.032), rw, Math.max(1.5, h * 0.007));
    }
  } else if (id === 'neon') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(0.5, '#17122b');
    bg.addColorStop(1, '#050816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const g1 = ctx.createRadialGradient(w * 0.34, h * 0.5, 0, w * 0.34, h * 0.5, w * 0.34);
    g1.addColorStop(0, 'rgba(229,50,45,0.75)');
    g1.addColorStop(1, 'rgba(229,50,45,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.68, h * 0.52, 0, w * 0.68, h * 0.52, w * 0.32);
    g2.addColorStop(0, 'rgba(16,185,129,0.65)');
    g2.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = Math.max(2, w * 0.008);
    ctx.strokeStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(w * 0.44, h * 0.5, h * 0.27, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(w * 0.57, h * 0.5, h * 0.23, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = Math.max(1, w * 0.002);
    ctx.fillRect(w * 0.27, h * 0.35, w * 0.46, h * 0.3);
    ctx.strokeRect(w * 0.27, h * 0.35, w * 0.46, h * 0.3);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ADTECH CORP STUDIO', w * 0.5, h * 0.47);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = `500 ${Math.round(h * 0.038)}px system-ui, sans-serif`;
    ctx.fillText('EDIT · COLOR · EXPORT', w * 0.5, h * 0.57);
  } else if (id === 'prism') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(0.45, '#be123c');
    bg.addColorStop(0.8, '#f59e0b');
    bg.addColorStop(1, '#0d9488');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    [
      [w * 0.22, h * 0.3, w * 0.24, 'rgba(255,255,255,0.22)'],
      [w * 0.78, h * 0.26, w * 0.28, 'rgba(56,189,248,0.35)'],
      [w * 0.5, h * 0.76, w * 0.3, 'rgba(251,191,36,0.35)'],
    ].forEach(([cx, cy, r, col]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(w * 0.16, 0);
    ctx.lineTo(w * 0.56, 0);
    ctx.lineTo(w * 0.84, h);
    ctx.lineTo(w * 0.44, h);
    ctx.closePath();
    ctx.fill();
  } else {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.04, w * 0.5, h * 0.5, w * 0.7);
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(0.55, '#94a3b8');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#334155';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);

    ctx.fillStyle = 'rgba(15,23,42,0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.74, w * 0.17, h * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();

    const spR = h * 0.2;
    const sph = ctx.createRadialGradient(w * 0.5 - spR * 0.35, h * 0.46 - spR * 0.35, spR * 0.08, w * 0.5, h * 0.46, spR);
    sph.addColorStop(0, '#fca5a5');
    sph.addColorStop(0.35, '#e5322d');
    sph.addColorStop(1, '#450a0a');
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.46, spR, 0, Math.PI * 2);
    ctx.fillStyle = sph;
    ctx.fill();
  }
  ctx.restore();
}

function makeDemoFile(demo) {
  return new Promise((resolve, reject) => {
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    drawDemoArtwork(c.getContext('2d'), c.width, c.height, demo.id);
    c.toBlob((blob) => {
      if (!blob) return reject(new Error('Could not generate the demo image'));
      resolve(new File([blob], demo.file, { type: 'image/png' }));
    }, 'image/png');
  });
}

function DemoThumb({ id }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = 320;
    c.height = 200;
    drawDemoArtwork(c.getContext('2d'), c.width, c.height, id);
  }, [id]);
  return <canvas ref={ref} className="w-full h-24 object-cover block" />;
}

function Btn({ active, children, className = '', ...p }) {
  return (
    <button
      {...p}
      className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
        active
          ? 'bg-ilred/25 border-ilred text-white shadow-[0_0_16px_rgba(229,50,45,0.3)]'
          : 'bg-white/[0.06] border-white/15 text-gray-200 hover:bg-white/15 hover:border-white/30 hover:text-white'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, suffix = '' }) {
  return (
    <label className="block text-xs space-y-1.5">
      <span className="flex items-center justify-between">
        <span className="font-semibold text-gray-200">{label}</span>
        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-white border border-white/15">
          {value}{suffix}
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

export default function ImageEditor() {
  const { startTask, updateTask, finishTask, failTask } = useTasks();
  const [params] = useSearchParams();
  const [tab, setTab] = useState('crop');
  const [file, setFile] = useState(null);
  const [img, setImg] = useState(null);
  const [src, setSrc] = useState(null);
  const [fileName, setFileName] = useState('');
  const [o, setO] = useState(DEF_FX);
  const [crop, setCrop] = useState(FULL);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [lock, setLock] = useState(true);
  const [txt, setTxt] = useState(TXT);
  const [format, setFormat] = useState('image/png');
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const dragRef = useRef(null);
  const objUrlRef = useRef('');
  const restoredRef = useRef(false);
  const skipSizeSyncRef = useRef(false);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    const t = params.get('tab');
    if (t && TABS.some(([k]) => k === t)) setTab(t);
  }, [params]);

  useEffect(() => () => {
    if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
  }, []);

  const upd = (p) => setO((s) => ({ ...s, ...p }));

  const baseDims = () => {
    if (!img) return { W: 0, H: 0 };
    const swap = o.rotation === 90 || o.rotation === 270;
    return swap
      ? { W: img.naturalHeight, H: img.naturalWidth }
      : { W: img.naturalWidth, H: img.naturalHeight };
  };

  // Restore the previous image and edits from the IndexedDB cache
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await cacheGet(IMAGE_CACHE_KEY);
        if (active && saved?.file) {
          const objUrl = URL.createObjectURL(saved.file);
          const el = await loadImageEl(objUrl);
          if (!active) {
            URL.revokeObjectURL(objUrl);
            return;
          }
          if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
          objUrlRef.current = objUrl;
          skipSizeSyncRef.current = Boolean(saved.size?.w && saved.size?.h);
          setFile(saved.file);
          setImg(el);
          setSrc(makeSource(el, 1000));
          setFileName(saved.fileName || saved.file.name || 'cached-image.png');
          setO(saved.o || DEF_FX);
          setCrop(saved.crop || FULL);
          if (saved.size?.w && saved.size?.h) setSize(saved.size);
          setTxt(saved.txt || TXT);
          if (saved.format) setFormat(saved.format);
          if (saved.tab) setTab(saved.tab);
        }
      } catch { /* ignore */ }
      restoredRef.current = true;
    })();

    const onCacheCleared = () => clearImage(false);
    window.addEventListener('adtech-cache-cleared', onCacheCleared);
    return () => {
      active = false;
      window.removeEventListener('adtech-cache-cleared', onCacheCleared);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Save to the IndexedDB cache on every edit
  useEffect(() => {
    if (!restoredRef.current || !file) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      cacheSet(IMAGE_CACHE_KEY, {
        file, fileName, o, crop, size, txt, format, tab,
      }).catch(() => {});
    }, 300);
    return () => clearTimeout(saveTimerRef.current);
  }, [file, fileName, o, crop, size, txt, format, tab]);

  // Paste a clipboard image with Ctrl+V
  useEffect(() => {
    const onPaste = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
      if (item) {
        const f = item.getAsFile();
        if (f) pick(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!img) return;
    if (skipSizeSyncRef.current) {
      skipSizeSyncRef.current = false;
      return;
    }
    const { W, H } = baseDims();
    setSize({ w: Math.round(crop.w * W), h: Math.round(crop.h * H) });
  }, [img, o.rotation, crop]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!src || !canvasRef.current || !size.w) return;
    const c = renderPipeline(src, o, {
      crop, size, txt, extras: true, full: tab === 'crop', maxSide: 900,
    });
    canvasRef.current.width = c.width;
    canvasRef.current.height = c.height;
    canvasRef.current.getContext('2d').drawImage(c, 0, 0);
  }, [src, o, crop, size, txt, tab]);

  useEffect(() => {
    const mv = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (e.clientX - d.sx) / d.W;
      const dy = (e.clientY - d.sy) / d.H;
      const s = d.start;

      setCrop(() => {
        if (d.mode === 'move') {
          return {
            x: clamp(s.x + dx, 0, 1 - s.w),
            y: clamp(s.y + dy, 0, 1 - s.h),
            w: s.w,
            h: s.h,
          };
        }
        let { x, y, w, h } = s;
        if (d.mode.includes('e')) w = clamp(s.w + dx, MIN, 1 - s.x);
        if (d.mode.includes('s')) h = clamp(s.h + dy, MIN, 1 - s.y);
        if (d.mode.includes('w')) {
          const nx = clamp(s.x + dx, 0, s.x + s.w - MIN);
          w = s.x + s.w - nx;
          x = nx;
        }
        if (d.mode.includes('n')) {
          const ny = clamp(s.y + dy, 0, s.y + s.h - MIN);
          h = s.y + s.h - ny;
          y = ny;
        }
        return { x, y, w, h };
      });
    };
    const up = () => { dragRef.current = null; };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const beginDrag = (e, mode) => {
    e.preventDefault();
    e.stopPropagation();
    const r = boxRef.current.getBoundingClientRect();
    dragRef.current = { mode, sx: e.clientX, sy: e.clientY, W: r.width, H: r.height, start: crop };
  };

  const pick = async (f, targetTab = 'crop') => {
    if (!f) return;
    try {
      const objUrl = URL.createObjectURL(f);
      const el = await loadImageEl(objUrl);
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
      objUrlRef.current = objUrl;
      setFile(f);
      setImg(el);
      setSrc(makeSource(el, 1000));
      setFileName(f.name);
      setO(DEF_FX);
      setCrop(FULL);
      setTxt(TXT);
      setTab(targetTab);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  };

  const loadDemo = async (demo = DEMO_ITEMS[0], targetTab = 'crop') => {
    try {
      const f = await makeDemoFile(demo);
      await pick(f, targetTab);
    } catch (e) {
      setError(e.message);
    }
  };

  const clearImage = (clearStorage = true) => {
    if (clearStorage) cacheDel(IMAGE_CACHE_KEY).catch(() => {});
    if (objUrlRef.current) {
      URL.revokeObjectURL(objUrlRef.current);
      objUrlRef.current = '';
    }
    setFile(null);
    setImg(null);
    setSrc(null);
    setFileName('');
    setError('');
  };

  const onDropFile = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('image/')) pick(f);
  };

  const resetAll = () => {
    setO(DEF_FX);
    setCrop(FULL);
    setTxt(TXT);
  };

  const setW = (v) => setSize({ w: v, h: lock && size.w ? Math.round((v * size.h) / size.w) : size.h });
  const setH = (v) => setSize({ w: lock && size.h ? Math.round((v * size.w) / size.h) : size.w, h: v });

  const scalePct = (p) => {
    const { W, H } = baseDims();
    setSize({ w: Math.round(crop.w * W * p), h: Math.round(crop.h * H * p) });
  };

  const applyRatio = (r) => {
    if (!r) return;
    const { W, H } = baseDims();
    if (!W) return;
    let pw = W;
    let ph = H;
    if (W / H > r) pw = H * r;
    else ph = W / r;
    const w = pw / W;
    const h = ph / H;
    setCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
  };

  const download = async () => {
    if (!img) return;
    setBusy(true);
    setError('');
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const outName = `${fileName.replace(/\.[^.]+$/, '')}-edited.${ext}`;
    const taskId = startTask({
      title: `Exporting ${outName}`,
      type: 'image',
      route: '/image-editor',
      locationLabel: 'Image Editor',
      detail: 'Rendering high-res image...',
    });

    try {
      updateTask(taskId, { progress: 45, detail: `Encoding ${ext.toUpperCase()}...` });
      const blob = await exportBlob(img, o, { crop, size, txt }, format);
      const cacheKey = `task_out_${taskId}_0`;
      await cacheSet(cacheKey, blob);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      finishTask(taskId, `${outName} ready!`, [{ name: outName, cacheKey }]);
    } catch (e) {
      const msg = 'Download fail: ' + e.message;
      setError(msg);
      failTask(taskId, msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/10 blur-[130px]" />

      {/* Left: Studio Preview / Empty State */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Glassy Dark Top Bar */}
        <div className="flex items-center gap-2.5 bg-neutral-950/70 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <span className="font-bold text-white tracking-tight">Image Editor</span>
          {img ? (
            <>
              <span className="hidden sm:inline-block text-xs text-gray-300 bg-white/[0.07] border border-white/10 px-2.5 py-0.5 rounded-lg truncate max-w-xs">
                {fileName} · {img.naturalWidth} × {img.naturalHeight}
              </span>
              <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-all">
                <ImagePlus size={14} className="text-ilred" />
                <span>Change Photo</span>
                <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0], tab)} />
              </label>
              <button
                onClick={() => clearImage(true)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-all"
                title="Close image (cache clear)"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => loadDemo(DEMO_ITEMS[0], 'crop')}
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-ilred/90 hover:bg-ilred text-white border border-white/20 shadow-[0_0_16px_rgba(229,50,45,0.35)] transition-all"
            >
              <Sparkles size={13} /> Open Demo Photo
            </button>
          )}
        </div>

        {/* Dark Studio Workspace */}
        <div
          className="flex-1 overflow-auto p-6 flex items-center justify-center"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {!img ? (
            <div className="w-full max-w-3xl space-y-6">
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDropFile}
                className={`relative block overflow-hidden rounded-3xl p-8 sm:p-10 text-center border-2 border-dashed cursor-pointer transition-all shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl ${
                  dragOver
                    ? 'bg-neutral-950/90 border-ilred scale-[1.01]'
                    : 'bg-white/[0.05] border-white/20 hover:border-ilred hover:bg-white/[0.08]'
                }`}
              >
                <div className="pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full bg-ilred/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-ilred/20 border border-ilred/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(229,50,45,0.35)]">
                    <Upload className="text-ilred" size={30} />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white">
                    Drop your photo here, or click to browse
                  </h2>
                  <p className="text-sm text-gray-300 mt-1.5">
                    Supports JPG, PNG, WEBP · Paste directly with{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-white/15 text-xs font-mono border border-white/15">Ctrl + V</kbd>
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-sm font-semibold px-6 py-2.5 rounded-xl border border-white/20 shadow-[0_0_20px_rgba(229,50,45,0.45)] transition-all">
                    Select Image
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-3 text-[11px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> 100% Browser Private
                    </span>
                    <span>•</span>
                    <span>WYSIWYG Export</span>
                  </div>
                </div>
                <input type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
              </label>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-ilred" /> Or try a Demo Photo instantly
                  </p>
                  <span className="text-[11px] text-gray-400">1280 × 800 HD · Instant load</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DEMO_ITEMS.map((demo) => (
                    <button
                      key={demo.id}
                      type="button"
                      onClick={() => loadDemo(demo, 'crop')}
                      className="group text-left bg-white/[0.05] backdrop-blur-xl rounded-2xl overflow-hidden border border-white/15 shadow-lg hover:border-ilred hover:-translate-y-1 transition-all"
                    >
                      <div className="relative overflow-hidden">
                        <DemoThumb id={demo.id} />
                        <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-white border border-white/15">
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
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.75)]">
              <div ref={boxRef} className="relative inline-block max-w-full overflow-hidden select-none rounded-lg">
                <canvas ref={canvasRef} className="block max-w-full max-h-[68vh] bg-neutral-900" />

                {tab === 'crop' && (
                  <div
                    onMouseDown={(e) => beginDrag(e, 'move')}
                    className="absolute border-2 border-yellow-400 cursor-move"
                    style={{
                      left: `${crop.x * 100}%`,
                      top: `${crop.y * 100}%`,
                      width: `${crop.w * 100}%`,
                      height: `${crop.h * 100}%`,
                      boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
                    }}
                  >
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute top-1/3 left-0 right-0 h-px bg-white/45" />
                      <div className="absolute top-2/3 left-0 right-0 h-px bg-white/45" />
                      <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/45" />
                      <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/45" />
                    </div>

                    {HANDLES.map(([mode, cls]) => (
                      <div
                        key={mode}
                        onMouseDown={(e) => beginDrag(e, mode)}
                        className={`absolute w-3 h-3 bg-yellow-400 border border-gray-900 rounded-sm shadow ${cls}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {error && <p className="text-xs text-red-400 px-4 pb-2">{error}</p>}
      </section>

      {/* Right Glassy Dark Panel (Empty + Active dono same aesthetic) */}
      <aside className="relative z-10 w-full lg:w-80 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 shadow-[inset_1px_0_0_rgba(255,255,255,0.08)] flex flex-col">
        {!img ? (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-white/15 bg-white/[0.04]">
              <p className="text-[11px] uppercase tracking-wider text-ilred font-bold">Studio Toolkit</p>
              <h3 className="text-sm font-bold text-white mt-0.5">Click any tool to test with Demo</h3>
            </div>

            <div className="p-3.5 space-y-2 flex-1 overflow-y-auto">
              {TOOL_PREVIEW.map(({ id, label, desc, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => loadDemo(DEMO_ITEMS[0], id)}
                  className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-ilred/15 hover:border-ilred/50 transition-all group"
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
                onClick={() => loadDemo(DEMO_ITEMS[1], 'color')}
                className="w-full flex items-center justify-center gap-2 bg-ilred/90 hover:bg-ilred text-white text-xs font-bold py-2.5 rounded-xl border border-white/20 shadow-[0_0_18px_rgba(229,50,45,0.35)] transition-all"
              >
                <Sparkles size={14} /> Try Demo with Filters
              </button>
              <p className="text-[11px] text-gray-400 text-center">
                Edits auto-save in browser cache until you clear them.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Glassy Dark Tabs */}
            <div className="grid grid-cols-4 gap-1.5 p-3 border-b border-white/15 bg-white/[0.03] text-xs">
              {TABS.map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`py-2 rounded-xl font-semibold border transition-all ${
                    tab === k
                      ? 'bg-ilred text-white border-white/25 shadow-[0_0_16px_rgba(229,50,45,0.45)]'
                      : 'bg-white/[0.06] text-gray-300 border-white/10 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active Tool Controls */}
            <div className="p-4 space-y-5 flex-1 overflow-y-auto">
              {tab === 'crop' && (
                <>
                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Aspect ratio</p>
                    <div className="flex flex-wrap gap-2">
                      {RATIOS.map(([label, r]) => <Btn key={label} onClick={() => applyRatio(r)}>{label}</Btn>)}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Rotate &amp; flip</p>
                    <div className="flex flex-wrap gap-2">
                      <Btn onClick={() => upd({ rotation: (o.rotation + 90) % 360 })}>
                        <RotateCw size={13} className="inline mr-1" />90°
                      </Btn>
                      <Btn active={o.flipH} onClick={() => upd({ flipH: !o.flipH })}>
                        <FlipHorizontal size={13} className="inline mr-1" />Horizontal
                      </Btn>
                      <Btn active={o.flipV} onClick={() => upd({ flipV: !o.flipV })}>
                        <FlipVertical size={13} className="inline mr-1" />Vertical
                      </Btn>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Click and drag inside the yellow box to move it. Use any corner or edge handle to resize.
                  </p>
                  <Btn onClick={() => setCrop(FULL)} className="w-full">Crop reset (poori image)</Btn>
                </>
              )}

              {tab === 'resize' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs font-semibold text-gray-300">
                      Width (px)
                      <input
                        type="number"
                        min={1}
                        value={size.w}
                        onChange={(e) => setW(Number(e.target.value) || 1)}
                        className="w-full bg-white/[0.08] border border-white/15 rounded-xl p-2 mt-1 text-white text-sm focus:outline-none focus:border-ilred"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-300">
                      Height (px)
                      <input
                        type="number"
                        min={1}
                        value={size.h}
                        onChange={(e) => setH(Number(e.target.value) || 1)}
                        className="w-full bg-white/[0.08] border border-white/15 rounded-xl p-2 mt-1 text-white text-sm focus:outline-none focus:border-ilred"
                      />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-gray-200">
                    <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} className="accent-red-500" />
                    Lock aspect ratio
                  </label>
                  <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Quick size</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[0.25, 0.5, 0.75, 1, 1.5, 2].map((p) => (
                        <Btn key={p} onClick={() => scalePct(p)}>{Math.round(p * 100)}%</Btn>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {tab === 'adjust' && (
                <div className="space-y-4">
                  <Slider label="Brightness" value={o.brightness} min={0} max={200} onChange={(v) => upd({ brightness: v })} />
                  <Slider label="Contrast" value={o.contrast} min={0} max={200} onChange={(v) => upd({ contrast: v })} />
                  <Slider label="Saturation" value={o.saturation} min={0} max={200} onChange={(v) => upd({ saturation: v })} />
                  <Slider label="Hue" value={o.hue} min={-180} max={180} onChange={(v) => upd({ hue: v })} />
                  <Slider label="Temperature (cool ↔ warm)" value={o.temp} min={-100} max={100} onChange={(v) => upd({ temp: v })} />
                  <Btn onClick={() => upd({ brightness: 100, contrast: 100, saturation: 100, hue: 0, temp: 0 })} className="w-full">
                    Adjust reset
                  </Btn>
                </div>
              )}

              {tab === 'color' && (
                <>
                  <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">Color presets</p>
                  <div className="grid grid-cols-3 gap-y-4 justify-items-center p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                    {PRESETS.map(([id, label]) => (
                      <Swatch
                        key={id}
                        dark
                        color={COLOR_DOTS[id]}
                        label={label}
                        active={id === 'invert' ? o.invert : !o.invert && o.preset === id}
                        onClick={() =>
                          id === 'invert'
                            ? upd({ invert: true, preset: 'none' })
                            : upd({ preset: id, invert: false })
                        }
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Btn active={o.grayscale} onClick={() => upd({ grayscale: !o.grayscale })}>Grayscale</Btn>
                    <Btn active={o.invert} onClick={() => upd({ invert: !o.invert })}>Invert</Btn>
                  </div>
                  <Btn onClick={() => upd({ preset: 'none', invert: false, grayscale: false })} className="w-full">
                    Color reset
                  </Btn>
                </>
              )}

              {tab === 'effects' && (
                <div className="space-y-4">
                  <Slider label="Blur" value={o.blur} min={0} max={20} onChange={(v) => upd({ blur: v })} />
                  <Slider label="Sharpen" value={o.sharpen} min={0} max={100} onChange={(v) => upd({ sharpen: v })} />
                  <Slider label="Vignette" value={o.vignette} min={0} max={100} onChange={(v) => upd({ vignette: v })} />
                  <Slider label="Film grain" value={o.grain} min={0} max={100} onChange={(v) => upd({ grain: v })} />
                  <Slider label="Pixelate" value={o.pixelate} min={1} max={40} onChange={(v) => upd({ pixelate: v })} />
                  <Btn onClick={() => upd({ blur: 0, sharpen: 0, vignette: 0, grain: 0, pixelate: 1 })} className="w-full">
                    Effects reset
                  </Btn>
                </div>
              )}

              {tab === 'frame' && (
                <div className="space-y-4">
                  <Slider label="Border (% of width)" value={o.border} min={0} max={10} onChange={(v) => upd({ border: v })} />
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-semibold text-gray-200">
                    <span>Border color</span>
                    <input
                      type="color"
                      value={o.borderColor}
                      onChange={(e) => upd({ borderColor: e.target.value })}
                      className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                </div>
              )}

              {tab === 'text' && (
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-gray-300">
                    Text
                    <textarea
                      rows={3}
                      value={txt.value}
                      onChange={(e) => setTxt({ ...txt, value: e.target.value })}
                      className="w-full bg-white/[0.08] border border-white/15 rounded-xl p-2.5 mt-1 text-white text-sm placeholder:text-gray-500 focus:outline-none focus:border-ilred"
                      placeholder="Yahan text likho"
                    />
                  </label>
                  <Slider label="Size (% of width)" value={txt.size} min={2} max={20} onChange={(v) => setTxt({ ...txt, size: v })} />
                  <Slider label="Position X %" value={txt.x} min={0} max={95} onChange={(v) => setTxt({ ...txt, x: v })} />
                  <Slider label="Position Y %" value={txt.y} min={0} max={95} onChange={(v) => setTxt({ ...txt, y: v })} />
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs">
                    <label className="flex items-center gap-2 font-semibold text-gray-200">
                      Color
                      <input
                        type="color"
                        value={txt.color}
                        onChange={(e) => setTxt({ ...txt, color: e.target.value })}
                        className="w-7 h-7 rounded cursor-pointer bg-transparent border-0"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-gray-200 font-semibold">
                      <input
                        type="checkbox"
                        checked={txt.bold}
                        onChange={(e) => setTxt({ ...txt, bold: e.target.checked })}
                        className="accent-red-500"
                      />
                      Bold
                    </label>
                  </div>
                </div>
              )}

              <Btn onClick={resetAll} className="w-full">Reset everything</Btn>
            </div>

            {/* Glassy Export Footer */}
            <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-300">
                <span>Output size</span>
                <span className="font-mono px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-white">
                  {size.w} × {size.h} px
                </span>
              </div>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full bg-[#181920] border border-white/15 rounded-xl p-2.5 text-xs font-semibold text-white focus:outline-none focus:border-ilred"
              >
                <option value="image/png">PNG (best quality)</option>
                <option value="image/jpeg">JPG (chhota size)</option>
                <option value="image/webp">WEBP</option>
              </select>
              <button
                onClick={download}
                disabled={busy}
                className="w-full bg-ilred hover:bg-red-600 text-white font-bold py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
              >
                {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
                Download
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}