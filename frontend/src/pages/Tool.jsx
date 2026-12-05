import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Upload, Download, Loader2, X, Sparkles, ShieldCheck, FileText,
  ArrowUp, ArrowDown, Plus, CheckCircle2, RotateCw, Eye, Layers,
  Trash2, ArrowUpRight, Image as ImageIcon,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { TOOLS, TOOL_CONFIG } from '../lib/tools';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toRoman(num) {
  const map = [
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = Math.max(1, Number(num) || 1);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

// Offline valid multi-page PDF 1.4 generator for 1-click Demo testing
function makeSamplePdfFile(title, fileName, pages = 3) {
  const enc = new TextEncoder();
  const parts = [];
  let len = 0;
  const offsets = [0];

  const write = (s) => {
    const b = enc.encode(s);
    parts.push(b);
    len += b.length;
  };
  const beginObj = (id) => {
    offsets[id] = len;
    write(`${id} 0 obj\n`);
  };
  const endObj = () => write('\nendobj\n');

  write('%PDF-1.4\n');
  const pageIds = [];
  let nextId = 4;
  const entries = Array.from({ length: pages }, (_, i) => {
    const contentId = nextId++;
    const pageId = nextId++;
    pageIds.push(pageId);
    return { idx: i + 1, contentId, pageId };
  });

  beginObj(1);
  write('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  beginObj(2);
  write(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages} >>`);
  endObj();

  beginObj(3);
  write('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  endObj();

  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  for (const { idx, contentId, pageId } of entries) {
    const lines = [
      `${title} - Sample Page ${idx} of ${pages}`,
      'Prepared by Adtech Corp for instant tool testing.',
      `Record ${idx}01, Engineering Suite, Qty ${idx * 4}, Cost $${idx * 120}`,
      `Record ${idx}02, Media Pipeline, Qty ${idx * 2}, Cost $${idx * 85}`,
      `Record ${idx}03, Export Module, Qty ${idx * 6}, Cost $${idx * 45}`,
    ];
    let y = 760;
    const cmds = lines.map((ln, li) => {
      const sz = li === 0 ? 18 : 11.5;
      const cmd = `BT /F1 ${sz} Tf 52 ${y} Td (${esc(ln)}) Tj ET`;
      y -= li === 0 ? 36 : 24;
      return cmd;
    });
    const streamBytes = enc.encode(cmds.join('\n'));

    beginObj(contentId);
    write(`<< /Length ${streamBytes.length} >>\nstream\n`);
    parts.push(streamBytes);
    len += streamBytes.length;
    write('\nendstream');
    endObj();

    beginObj(pageId);
    write(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`);
    endObj();
  }

  const totalObjs = nextId - 1;
  const xrefPos = len;
  write(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= totalObjs; i++) {
    write(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  write(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const out = new Uint8Array(len);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return new File([out], fileName, { type: 'application/pdf' });
}

// Offline sample studio JPEG images for JPG to PDF demo
function makeSampleImageFile(title, accentHex, fileName) {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 680;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(1, '#18181b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    const glow = ctx.createRadialGradient(c.width * 0.5, c.height * 0.45, 20, c.width * 0.5, c.height * 0.45, 360);
    glow.addColorStop(0, accentHex);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 140, 760, 400);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, c.width / 2, c.height / 2 - 20);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '500 24px system-ui, sans-serif';
    ctx.fillText('ADTECH CORP STUDIO SAMPLE IMAGE', c.width / 2, c.height / 2 + 45);

    c.toBlob((blob) => {
      resolve(new File([blob], fileName, { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.92);
  });
}

export default function Tool() {
  const { tool } = useParams();
  const cfg = TOOL_CONFIG[tool];
  const { startTask, updateTask, finishTask, failTask } = useTasks();
  const { showToast } = useAuth();

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [params, setParams] = useState({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(true);
  const [error, setError] = useState('');

  // Reset state cleanly whenever user switches to another /:tool route
  useEffect(() => {
    setFiles([]);
    setParams({});
    setResult(null);
    setError('');
    setBusy(false);
    setProgress(0);
  }, [tool]);

  // Manage local object URLs cleanly without memory leaks
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  const relatedTools = useMemo(
    () => TOOLS.filter((t) => t.to !== `/${tool}`).slice(0, 6),
    [tool]
  );

  if (!cfg) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#0d0e13] text-white flex flex-col items-center justify-center p-10 text-center">
        <p className="text-lg font-bold">Tool not found</p>
        <p className="text-xs text-gray-400 mt-1">The requested utility does not exist.</p>
        <Link to="/" className="mt-4 px-5 py-2 rounded-xl bg-ilred text-white text-xs font-bold">
          Back to Home
        </Link>
      </div>
    );
  }

  const isImageTool = tool === 'jpg-to-pdf';
  const value = (p) => params[p.name] ?? p.default;

  const totalSize = files.reduce((sum, f) => sum + (f.size || 0), 0);

  const addFiles = (incomingList) => {
    const arr = Array.from(incomingList || []);
    if (!arr.length) return;
    setResult(null);
    setError('');
    if (cfg.multi) {
      setFiles((prev) => [...prev, ...arr]);
    } else {
      setFiles([arr[0]]);
    }
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setResult(null);
    setError('');
  };

  const moveFile = (idx, dir) => {
    setFiles((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = prev.slice();
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const loadSample = async () => {
    setResult(null);
    setError('');
    if (isImageTool) {
      const [img1, img2, img3] = await Promise.all([
        makeSampleImageFile('Slide I · Overview', 'rgba(229,50,45,0.65)', 'sample-slide-1.jpg'),
        makeSampleImageFile('Slide II · Architecture', 'rgba(16,185,129,0.55)', 'sample-slide-2.jpg'),
        makeSampleImageFile('Slide III · Delivery', 'rgba(59,130,246,0.6)', 'sample-slide-3.jpg'),
      ]);
      setFiles([img1, img2, img3]);
      showToast('info', 'Sample Images Loaded', '3 demo slides ready to compile into a PDF.');
      return;
    }

    if (tool === 'merge') {
      const f1 = makeSamplePdfFile('Document Part A', 'sample-report-part1.pdf', 2);
      const f2 = makeSamplePdfFile('Document Part B', 'sample-report-part2.pdf', 2);
      setFiles([f1, f2]);
      showToast('info', 'Sample PDFs Loaded', '2 demo PDFs loaded — click Merge PDFs to test.');
      return;
    }

    const sample = makeSamplePdfFile(cfg.title, `sample-${tool}.pdf`, 4);
    setFiles([sample]);
    showToast('info', 'Sample PDF Loaded', '4-page demo PDF loaded for instant testing.');
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer?.files;
    if (dropped?.length) addFiles(dropped);
  };

  const run = async () => {
    if (!files.length) {
      const msg = `Please select ${cfg.multi ? 'files' : 'a file'} first.`;
      setError(msg);
      return;
    }
    if (cfg.multi && cfg.endpoint.includes('merge') && files.length < 2) {
      setError('Merge requires at least 2 PDF files.');
      return;
    }

    setBusy(true);
    setProgress(15);
    setError('');
    setResult(null);

    const taskId = startTask({
      title: `${cfg.title} (${files.length} file${files.length > 1 ? 's' : ''})`,
      type: 'pdf',
      route: `/${tool}`,
      locationLabel: cfg.title,
      detail: 'Uploading & processing...',
    });

    try {
      const form = new FormData();
      files.forEach((f) => form.append(cfg.field, f));
      (cfg.params || []).forEach((p) => form.append(p.name, value(p)));

      const { data } = await api.post(cfg.endpoint, form, {
        onUploadProgress: (e) => {
          if (e.total) {
            const pct = Math.min(85, Math.round((e.loaded / e.total) * 80) + 10);
            setProgress(pct);
            updateTask(taskId, { progress: pct, detail: `Processing ${pct}%...` });
          }
        },
      });

      setProgress(100);
      setResult(data);
      const doneMsg = data.message || `${cfg.title} completed!`;
      finishTask(taskId, doneMsg);
      showToast('success', `${cfg.title} Ready`, doneMsg);
    } catch (e) {
      const msg = e.response?.data?.error || 'Could not reach backend server. Make sure backend is running.';
      setError(msg);
      failTask(taskId, msg);
      showToast('error', `${cfg.title} Failed`, msg);
    } finally {
      setBusy(false);
    }
  };

  const savedPct =
    result?.originalKB && result?.newKB !== undefined
      ? Math.max(0, Math.round(((result.originalKB - result.newKB) / result.originalKB) * 100))
      : null;

  const rotDeg = tool === 'rotate' ? Number(params.degrees ?? 90) : 0;

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glows */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      {/* Left: Studio Workspace */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Smoked-Glass Top Bar */}
        <div className="flex flex-wrap items-center gap-2.5 bg-neutral-950/75 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <span className="font-serif text-xs tracking-[0.22em] text-ilred bg-ilred/15 border border-ilred/40 px-2 py-0.5 rounded">
            {cfg.roman || 'I'}
          </span>
          <span className="font-bold text-white tracking-tight">{cfg.title}</span>

          {files.length > 0 ? (
            <>
              <span className="hidden sm:inline-block text-xs text-gray-300 bg-white/[0.07] border border-white/10 px-2.5 py-0.5 rounded-lg font-mono">
                {files.length} file{files.length > 1 ? 's' : ''} · {formatBytes(totalSize)}
              </span>

              <label className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-all">
                <Plus size={14} className="text-ilred" />
                <span>{cfg.multi ? 'Add Files' : 'Change File'}</span>
                <input
                  type="file"
                  accept={cfg.accept}
                  multiple={!!cfg.multi}
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setResult(null);
                  setError('');
                }}
                title="Clear files"
                className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-all"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={loadSample}
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-ilred/90 hover:bg-ilred text-white border border-white/20 shadow-[0_0_16px_rgba(229,50,45,0.35)] transition-all"
            >
              <Sparkles size={13} />
              <span>{isImageTool ? 'Load Sample Images' : 'Load Sample PDF'}</span>
            </button>
          )}
        </div>

        {/* Dot-Grid Canvas Area */}
        <div
          className="flex-1 overflow-auto p-5 sm:p-8 flex items-center justify-center"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        >
          {files.length === 0 ? (
            /* ==================== EMPTY STUDIO VIEW ==================== */
            <div className="w-full max-w-3xl space-y-6">
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`relative block overflow-hidden rounded-3xl p-8 sm:p-12 text-center border-2 border-dashed cursor-pointer transition-all shadow-[0_24px_65px_rgba(0,0,0,0.55)] backdrop-blur-2xl ${
                  dragOver
                    ? 'bg-neutral-950/90 border-ilred scale-[1.01]'
                    : 'bg-white/[0.04] border-white/20 hover:border-ilred hover:bg-white/[0.07]'
                }`}
              >
                <div className="pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full bg-ilred/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 -right-16 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl" />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-ilred/20 border border-ilred/50 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(229,50,45,0.35)]">
                    <Upload className="text-ilred" size={28} />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Drop {cfg.multi ? (isImageTool ? 'images' : 'PDF files') : 'your PDF file'} here, or click to browse
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-300 mt-1.5 max-w-md">
                    {cfg.subtitle}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-2 bg-ilred hover:bg-red-600 text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl border border-white/20 shadow-[0_0_22px_rgba(229,50,45,0.45)] transition-all">
                      Select {cfg.multi ? (isImageTool ? 'Images' : 'PDF Files') : 'PDF File'}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap justify-center gap-3 text-[11px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> Auto-Purged in 2h
                    </span>
                  </div>
                </div>
                <input
                  type="file"
                  accept={cfg.accept}
                  multiple={!!cfg.multi}
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              {/* Quick Switch to Other PDF Tools */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400 flex items-center gap-1.5">
                    <Layers size={13} className="text-ilred" /> Quick Switch Studio
                  </p>
                  <button
                    type="button"
                    onClick={loadSample}
                    className="text-[11px] font-semibold text-ilred hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles size={12} /> Try with sample file
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {relatedTools.map((rt, idx) => {
                    const Icon = rt.icon;
                    return (
                      <Link
                        key={rt.id}
                        to={rt.to}
                        className="group flex items-center justify-between gap-2 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-ilred/50 transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="p-2 rounded-xl bg-white/[0.07] text-ilred shrink-0">
                            <Icon size={14} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{rt.label}</p>
                            <p className="text-[10px] text-gray-400 font-serif tracking-widest">
                              {toRoman(idx + 1)} · {rt.category}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight size={13} className="text-white/30 group-hover:text-ilred shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* ==================== ACTIVE WORKSPACE VIEW ==================== */
            <div className="w-full max-w-4xl space-y-5 self-start my-auto">
              {/* Completion Banner */}
              {result && (
                <div className="p-5 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-neutral-950/90 to-emerald-500/10 border border-emerald-400/50 shadow-[0_20px_50px_rgba(16,185,129,0.18)] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 shrink-0">
                      <CheckCircle2 size={22} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{result.message || 'Processing Complete!'}</p>
                      {result.originalKB !== undefined ? (
                        <p className="text-xs text-emerald-300 mt-0.5 font-mono">
                          {result.originalKB} KB → {result.newKB} KB
                          {savedPct !== null && ` (${savedPct}% smaller)`}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-300 mt-0.5">Your output file is ready to download cleanly.</p>
                      )}
                    </div>
                  </div>
                  <a
                    href={BACKEND + result.url}
                    download
                    className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg transition-all"
                  >
                    <Download size={15} /> Download Output
                  </a>
                </div>
              )}

              {/* Mode A: Multi-Image Grid Preview (JPG to PDF) */}
              {isImageTool && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-gray-300">
                    <span className="font-semibold flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-ilred" /> Page Order ({files.length} images)
                    </span>
                    <span className="text-[11px] text-gray-400">Use arrows to reorder PDF pages</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {files.map((f, i) => (
                      <div
                        key={`${f.name}-${i}`}
                        className="group rounded-2xl overflow-hidden bg-neutral-950/80 border border-white/15 shadow-xl flex flex-col"
                      >
                        <div className="relative h-36 bg-black/50 flex items-center justify-center overflow-hidden">
                          {previews[i] && (
                            <img src={previews[i]} alt={f.name} className="w-full h-full object-cover" />
                          )}
                          <span className="absolute top-2 left-2 font-serif text-[10px] tracking-widest px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-white">
                            {toRoman(i + 1)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            className="absolute top-2 right-2 p-1 rounded-lg bg-black/75 hover:bg-ilred text-white transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <div className="p-2.5 flex items-center justify-between gap-2 border-t border-white/10">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{f.name}</p>
                            <p className="text-[10px] text-gray-400 font-mono">{formatBytes(f.size)}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => moveFile(i, -1)}
                              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
                              title="Move earlier"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={i === files.length - 1}
                              onClick={() => moveFile(i, 1)}
                              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
                              title="Move later"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mode B: Multi-PDF Ordered Queue (Merge PDF) */}
              {!isImageTool && cfg.multi && (
                <div className="rounded-3xl bg-neutral-950/75 backdrop-blur-2xl border border-white/15 p-5 space-y-3 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <p className="text-sm font-bold text-white">Merge Queue ({files.length} PDFs)</p>
                      <p className="text-[11px] text-gray-400">Files will be joined top-to-bottom in this exact sequence.</p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-ilred/20 hover:bg-ilred/35 border border-ilred/60 text-white cursor-pointer transition-all">
                      <Plus size={13} /> Add More
                      <input
                        type="file"
                        accept={cfg.accept}
                        multiple
                        hidden
                        onChange={(e) => {
                          addFiles(e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    {files.map((f, i) => (
                      <div
                        key={`${f.name}-${i}`}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/25 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-ilred/15 border border-ilred/40 font-serif text-xs text-ilred flex items-center justify-center shrink-0">
                            {toRoman(i + 1)}
                          </span>
                          <FileText size={18} className="text-white/70 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-white truncate">{f.name}</p>
                            <p className="text-[11px] text-gray-400 font-mono">{formatBytes(f.size)}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => moveFile(i, -1)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={i === files.length - 1}
                            onClick={() => moveFile(i, 1)}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/30 text-gray-400 hover:text-white"
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mode C: Single PDF Live Document Preview Deck */}
              {!isImageTool && !cfg.multi && files[0] && (
                <div className="rounded-3xl bg-neutral-950/75 backdrop-blur-2xl border border-white/15 overflow-hidden shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-white/[0.03]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-xl bg-ilred/20 text-ilred shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white truncate">{files[0].name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{formatBytes(files[0].size)} · PDF Document</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowPdfPreview((p) => !p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-all"
                    >
                      <Eye size={13} className="text-ilred" />
                      <span>{showPdfPreview ? 'Hide Preview' : 'Show Preview'}</span>
                    </button>
                  </div>

                  {showPdfPreview && previews[0] ? (
                    <div className="bg-[#11131a] p-3">
                      <iframe
                        src={`${previews[0]}#toolbar=0&navpanes=0`}
                        title="PDF Preview"
                        className="w-full h-[58vh] min-h-[360px] rounded-xl border border-white/10 bg-white"
                      />
                    </div>
                  ) : (
                    <div className="p-10 text-center space-y-2">
                      <FileText size={36} className="mx-auto text-ilred/80" />
                      <p className="text-sm font-semibold text-white">Document Ready for {cfg.title}</p>
                      <p className="text-xs text-gray-400">Adjust options on the right panel and click {cfg.btn}.</p>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Right Glassy Controls & Export Sidebar */}
      <aside className="relative z-10 w-full lg:w-80 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 shadow-[inset_1px_0_0_rgba(255,255,255,0.08)] flex flex-col">
        <div className="p-4 border-b border-white/15 bg-white/[0.04]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-[0.18em] text-ilred font-bold">{cfg.category || 'PDF Studio'}</p>
            <span className="font-serif text-xs text-white/40 tracking-widest">{cfg.roman || 'I'}</span>
          </div>
          <h2 className="text-sm font-bold text-white mt-0.5">{cfg.title} Settings</h2>
        </div>

        <div className="p-4 space-y-5 flex-1 overflow-y-auto text-xs">
          {/* Dynamic Tool Parameters (Preserving exact param names & values) */}
          {(cfg.params || []).length > 0 && (
            <div className="space-y-4">
              {cfg.params.map((p) => {
                // Visual Pill Selector for Rotate / Select params
                if (p.type === 'select') {
                  return (
                    <div key={p.name} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
                      <p className="font-semibold text-gray-200">{p.label}</p>
                      <div className="grid grid-cols-1 gap-2">
                        {p.options.map(([v, l]) => {
                          const active = String(value(p)) === String(v);
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setParams({ ...params, [p.name]: v })}
                              className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                                active
                                  ? 'bg-ilred/25 border-ilred text-white shadow-[0_0_16px_rgba(229,50,45,0.28)]'
                                  : 'bg-white/[0.05] border-white/15 text-gray-300 hover:bg-white/15'
                              }`}
                            >
                              <span>{l}</span>
                              <RotateCw size={13} className={active ? 'text-ilred' : 'text-gray-500'} />
                            </button>
                          );
                        })}
                      </div>

                      {/* Mini Orientation Preview */}
                      {tool === 'rotate' && (
                        <div className="pt-2 flex items-center justify-center">
                          <div
                            style={{ transform: `rotate(${rotDeg}deg)` }}
                            className="w-12 h-16 rounded-lg bg-white/10 border border-ilred/70 flex flex-col items-center justify-center transition-transform duration-300"
                          >
                            <span className="text-[9px] font-bold text-ilred">TOP</span>
                            <span className="text-[10px] font-mono text-white mt-0.5">{rotDeg}°</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                // Visual Opacity Slider for Watermark
                if (p.name === 'opacity') {
                  const numVal = Math.min(1, Math.max(0.05, Number(value(p)) || 0.25));
                  return (
                    <div key={p.name} className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gray-200">Watermark Opacity</span>
                        <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">
                          {Math.round(numVal * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={numVal}
                        onChange={(e) => setParams({ ...params, [p.name]: e.target.value })}
                        className="w-full accent-red-500 cursor-pointer"
                      />
                      <div className="h-14 rounded-xl bg-white flex items-center justify-center overflow-hidden">
                        <span
                          style={{ opacity: numVal }}
                          className="text-sm font-extrabold tracking-widest text-neutral-900 -rotate-12 select-none"
                        >
                          {params.text ?? 'CONFIDENTIAL'}
                        </span>
                      </div>
                    </div>
                  );
                }

                // Clean Text Input (+ Quick Range Chips for Pages)
                return (
                  <div key={p.name} className="space-y-2">
                    <label className="block font-semibold text-gray-200">
                      {p.label}
                      <input
                        type="text"
                        value={value(p)}
                        onChange={(e) => setParams({ ...params, [p.name]: e.target.value })}
                        placeholder={p.default || 'e.g. 1-3, 5'}
                        className="mt-1.5 w-full bg-white/[0.08] border border-white/15 focus:border-ilred rounded-xl px-3 py-2.5 text-white text-xs placeholder:text-gray-500 focus:outline-none transition-all"
                      />
                    </label>
                    {p.name === 'pages' && (
                      <div className="flex flex-wrap gap-1.5">
                        {['1', '1-2', '1-3', '2,4', ''].map((preset) => (
                          <button
                            key={preset || 'all'}
                            type="button"
                            onClick={() => setParams({ ...params, [p.name]: preset })}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-ilred/25 border border-white/10 text-[10px] font-mono text-gray-300 hover:text-white transition-all"
                          >
                            {preset || 'All / Clear'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Studio Specifications Card (Keeps sidebar rich even for 1-click tools) */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
              Engine Specifications
            </p>
            <ul className="space-y-2">
              {(cfg.specs || ['Browser-based processing', 'Clean output', 'Auto-deleted after 2 hours']).map((s) => (
                <li key={s} className="flex items-start gap-2 text-gray-300">
                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Live Processing Progress Bar */}
          {busy && (
            <div className="p-3.5 rounded-2xl bg-ilred/15 border border-ilred/40 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Processing...</span>
                <span className="font-mono">{progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  style={{ width: `${progress}%` }}
                  className="h-full rounded-full bg-ilred transition-all duration-300"
                />
              </div>
            </div>
          )}
        </div>

        {/* Sticky Glass Action Footer */}
        <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-2.5">
          {files.length > 0 && (
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span>Selected input</span>
              <span className="font-mono text-white">
                {files.length} file{files.length > 1 ? 's' : ''} · {formatBytes(totalSize)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={run}
            disabled={busy || !files.length}
            className="w-full bg-ilred hover:bg-red-600 text-white font-bold py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_rgba(229,50,45,0.45)] disabled:opacity-40 flex items-center justify-center gap-2 transition-all"
          >
            {busy ? <Loader2 className="animate-spin" size={17} /> : <Sparkles size={16} />}
            <span>{busy ? 'Processing...' : cfg.btn}</span>
          </button>

          {result && (
            <a
              href={BACKEND + result.url}
              download
              className="w-full flex items-center justify-center gap-2 bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl transition-all"
            >
              <Download size={15} /> Download Result
            </a>
          )}

          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1 pt-0.5">
            <ShieldCheck size={12} className="text-emerald-400" /> Secure · No Credit Card Required
          </p>
        </div>
      </aside>
    </div>
  );
}