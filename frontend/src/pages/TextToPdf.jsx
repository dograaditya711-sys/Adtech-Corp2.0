import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText, Download, Upload, Trash2, Sparkles, AlignLeft, AlignCenter,
  AlignRight, Eye, PenLine, Loader2, ShieldCheck, CheckCircle2, Table2, Wand2,
} from 'lucide-react';
import {
  PAGE_SIZES,
  FONT_STYLES,
  PAPER_THEMES,
  ACCENT_COLORS,
  smartStructureText,
  layoutDocument,
  drawPageOnCanvas,
  generateTextPdfBlob,
} from '../lib/textToPdf';
import { useTasks } from '../context/TaskContext';
import { cacheGet, cacheSet, cacheDel } from '../lib/cache';

const TEXT_PDF_CACHE_KEY = 'text_to_pdf_state';

const DEF_OPTS = {
  title: '',
  subtitle: '',
  fileName: 'document',
  pageSize: 'a4',
  orientation: 'portrait',
  font: 'sans',
  fontSize: 11.5,
  lineHeight: 1.55,
  margin: 46,
  align: 'left',
  theme: 'white',
  accent: 'crimson',
  pageNumbers: true,
  headerFooter: true,
  smartFormat: true,
};

const DEMOS = [
  {
    id: 'wall',
    label: 'Wall of Text (Auto-Split)',
    title: 'Web Performance Optimization Guide',
    subtitle: 'Auto-structured from raw unformatted text',
    fileName: 'performance-guide',
    text: `Modern web applications often slow down when bundles grow unchecked and assets are loaded without priority. Users expect pages to respond within milliseconds, and even a one-second delay noticeably drops conversion rates. Measuring real-world Core Web Vitals like LCP, INP, and CLS should always be the first engineering step before making guesses. However, many teams jump straight into micro-optimizations while ignoring oversized images and render-blocking scripts. Compressing images to WebP, lazy-loading below-the-fold media, and caching static assets immediately recover the biggest gains. Furthermore, splitting JavaScript routes dynamically keeps the initial download tiny so interactive editors open instantly. Finally, running automated Lighthouse audits in CI ensures regressions are caught before shipping to production.

Key Action Steps:
1. Audit bundle size and remove unused libraries. 2. Compress images and enable browser caching. 3. Defer non-critical scripts and monitor Core Web Vitals.

Note: Smart Auto-Format automatically broke the long paragraph above into clean readable paragraphs, numbered steps, and this highlighted callout box.`,
  },
  {
    id: 'report',
    label: 'Multi-Page Report + Table',
    title: 'Quarterly Engineering & Product Report',
    subtitle: 'Q4 2026 · Adtech Corp Platform Overview',
    fileName: 'q4-platform-report',
    text: `Prepared By: Aditya Dogra
Department: Full Stack Engineering
Status: Production Ready
Release Target: December 2026

# Executive Summary
Adtech Corp delivers a comprehensive document and media processing suite covering **PDF manipulation**, **image editing**, **video encoding**, and **browser-based audio mastering**. Every module is engineered for fast local workflows and strict privacy with automatic 2-hour temporary server cleanup.

## Module Readiness Breakdown
| Module | Processing Engine | Privacy Mode | Status |
| --- | --- | --- | --- |
| Merge & Split PDF | Node.js + pdf-lib | 2h Auto-Delete | Live |
| Text to PDF Pro | Pure JS Vector Engine | 100% Browser | Live |
| Image Editor | HTML5 Canvas Pipeline | 100% Browser | Live |
| Video Editor | Native FFmpeg + Proxy | Background Job | Live |
| Audio Editor | Web Audio API | 100% Browser | Live |
| Local Draft Cache | IndexedDB + LocalStorage | User Controlled | Live |

## Core Architecture Highlights
- **Unlimited Exports:** Export documents without usage caps.
- **Background Task Tracking:** Draggable floating task widget persists video exports across route switches.
- **Multi-Page Smart Tables:** Tables automatically calculate column widths and repeat headers cleanly across page breaks.
- **Unicode Ready:** Automatically switches to 2.2x HD rendering for non-Latin scripts.

> Important: Always review exported files before clearing your local browser cache.

## Extended Milestone Schedule (Multi-Page Test)
| Phase | Feature Deliverable | Target Stack | Priority | Notes |
| --- | --- | --- | --- | --- |
| Phase 1 | Mobile Responsive Frosted Navbar | React + Tailwind | High | Completed with glass mega menu |
| Phase 2 | Floating Draggable Task Widget | Context + IndexedDB | High | Includes toastr & tab close guard |
| Phase 3 | Smart Text to PDF Engine | Pure JS PDF 1.4 | High | Vector tables, auto paragraphs |
| Phase 4 | Protect PDF Encryption | Windows qpdf CLI | Medium | Password lock & permissions |
| Phase 5 | Scanned PDF OCR | Tesseract Engine | Medium | Extract selectable text |
| Phase 6 | Video Text Overlay | FFmpeg drawtext | Medium | Custom font embedding |
| Phase 7 | Social Media Video Fetcher | yt-dlp + FFmpeg | Medium | Quality selector & converter |
| Phase 8 | Ringtone & Audio Converter | Web Audio + FFmpeg | Medium | MP3/WAV quick export |
| Phase 9 | Security Hardening | Rate Limit + Helmet | High | File validation & size caps |
| Phase 10 | Production Deployment | Render + Vercel | High | Cron cleanup & env secrets |

## Next Steps
1. Verify multi-page table header repetition on Page 2 of this preview.
2. Switch Paper Theme to **Warm Paper** or **Dark Mode** and test Accent Colors.
3. Click **Convert & Download PDF** to verify selectable text and crisp vector tables.`,
  },
  {
    id: 'invoice',
    label: 'Invoice + Table',
    title: 'Invoice INV-2026-0412',
    subtitle: 'Adtech Corp · Billing Summary',
    fileName: 'invoice-inv-2026-0412',
    text: `Invoice Date: 3 December 2026
Billed To: Northwind Traders
Payment Terms: Net 15

# Services Rendered
Web development and design services for the December 2026 billing cycle.

| Item | Description | Amount |
| --- | --- | --- |
| Website redesign | Responsive layout and UI components | $1,800.00 |
| API integration | Payment gateway and webhook setup | $950.00 |
| Support retainer | Monthly maintenance (December) | $300.00 |

- All amounts are shown in USD.
- Please make payment within 15 days of the invoice date.

Note: Use the Accent Color or Paper Theme controls above to preview changes live before exporting.`,
  },
];

// Single Page Exact WYSIWYG Canvas Preview Component
function PdfPageCanvas({ pageOps, layout, pageNumber, totalPages }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    drawPageOnCanvas(ref.current, pageOps, layout, 1.35);
  }, [pageOps, layout]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-gray-400 px-1">
        <span className="font-mono">Page {pageNumber} of {totalPages}</span>
        <span>{Math.round(layout.W)} × {Math.round(layout.H)} pt</span>
      </div>
      <canvas
        ref={ref}
        className="w-full max-w-[580px] mx-auto block rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.7)] border border-white/15"
      />
    </div>
  );
}

export default function TextToPdf() {
  const { startTask, updateTask, finishTask, failTask } = useTasks();
  const [text, setText] = useState('');
  const [opts, setOpts] = useState(DEF_OPTS);
  const [view, setView] = useState('split');
  const [busy, setBusy] = useState(false);
  const [lastInfo, setLastInfo] = useState('');
  const [error, setError] = useState('');

  const restoredRef = useRef(false);
  const saveTimerRef = useRef(null);

  const upd = (patch) => setOpts((prev) => ({ ...prev, ...patch }));

  // IndexedDB cache restore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await cacheGet(TEXT_PDF_CACHE_KEY);
        if (active && saved) {
          if (typeof saved.text === 'string') setText(saved.text);
          if (saved.opts) setOpts({ ...DEF_OPTS, ...saved.opts });
        }
      } catch { /* ignore */ }
      restoredRef.current = true;
    })();

    const onCacheCleared = () => {
      setText('');
      setOpts(DEF_OPTS);
      setLastInfo('');
    };
    window.addEventListener('adtech-cache-cleared', onCacheCleared);
    return () => {
      active = false;
      window.removeEventListener('adtech-cache-cleared', onCacheCleared);
    };
  }, []);

  // Auto-save draft in cache
  useEffect(() => {
    if (!restoredRef.current) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      cacheSet(TEXT_PDF_CACHE_KEY, { text, opts }).catch(() => {});
    }, 300);
    return () => clearTimeout(saveTimerRef.current);
  }, [text, opts]);

  // Live exact multi-page layout
  const layout = useMemo(() => {
    try {
      return layoutDocument(text, opts);
    } catch {
      return layoutDocument('', opts);
    }
  }, [text, opts]);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const tables = layout.blocks.filter((b) => b.type === 'table').length;
    return { words, pages: layout.pages.length, tables };
  }, [text, layout]);

  const handleImportFile = async (f) => {
    if (!f) return;
    try {
      const content = await f.text();
      setText(content);
      const cleanName = f.name.replace(/\.[^.]+$/, '');
      upd({ fileName: cleanName || 'document', title: opts.title || cleanName });
      setError('');
    } catch {
      setError('Could not read the file. Please select a .txt, .md, or .csv file.');
    }
  };

  const loadDemo = (demo) => {
    setText(demo.text);
    upd({ title: demo.title, subtitle: demo.subtitle || '', fileName: demo.fileName });
    setError('');
  };

  const applySmartFormatInEditor = () => {
    if (!text.trim()) return;
    setText((prev) => smartStructureText(prev));
  };

  const insertSampleTable = () => {
    const snippet = `\n\n| Item | Description | Qty | Price |\n| --- | --- | --- | --- |\n| Item 1 | Sample description | 1 | $25 |\n| Item 2 | Another entry | 2 | $50 |\n`;
    setText((prev) => (prev.trim() ? prev + snippet : snippet.trim()));
  };

  const clearAll = () => {
    setText('');
    setOpts(DEF_OPTS);
    setLastInfo('');
    setError('');
    cacheDel(TEXT_PDF_CACHE_KEY).catch(() => {});
  };

  const handleDownload = async () => {
    if (!text.trim() && !opts.title.trim()) {
      setError('Enter some text or select a demo template above.');
      return;
    }

    setBusy(true);
    setError('');
    const safeBase =
      (opts.fileName || 'document')
        .trim()
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'document';
    const outName = `${safeBase}.pdf`;

    const taskId = startTask({
      title: `Building ${outName}`,
      type: 'pdf',
      route: '/text-to-pdf',
      locationLabel: 'Text to PDF',
      detail: 'Structuring paragraphs, tables & pages...',
    });

    setTimeout(async () => {
      try {
        updateTask(taskId, { progress: 50, detail: 'Rendering multi-page PDF...' });
        const { blob, pageCount, tableCount, mode } = generateTextPdfBlob(text, opts);
        const cacheKey = `task_out_${taskId}_0`;
        await cacheSet(cacheKey, blob);

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        const kb = Math.max(1, Math.round(blob.size / 1024));
        const tblTxt = tableCount ? `, ${tableCount} table${tableCount > 1 ? 's' : ''}` : '';
        const info = `${outName} (${pageCount} page${pageCount > 1 ? 's' : ''}${tblTxt}, ${kb} KB · ${mode === 'vector' ? 'Vector PDF' : 'HD Unicode'})`;
        setLastInfo(info);
        finishTask(taskId, info, [{ name: outName, cacheKey }]);
      } catch (e) {
        const msg = 'Could not create PDF: ' + e.message;
        setError(msg);
        failTask(taskId, msg);
      } finally {
        setBusy(false);
      }
    }, 30);
  };

  return (
    <div className="relative flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0d0e13] text-white overflow-hidden">
      {/* Ambient Studio Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ilred/15 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 w-96 h-96 rounded-full bg-emerald-500/12 blur-[130px]" />

      {/* Left: Smart Text Editor + Exact Multi-Page Preview */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Glass Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-neutral-950/70 backdrop-blur-2xl border-b border-white/15 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <FileText className="text-ilred" size={18} />
            <span className="font-bold text-white tracking-tight">Text to PDF</span>
            <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
              PRO LAYOUT
            </span>
          </div>

          <button
            type="button"
            onClick={applySmartFormatInEditor}
            title="Clean raw text into paragraphs, lists, and headings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-ilred/20 hover:bg-ilred/35 border border-ilred/60 text-white transition-all"
          >
            <Wand2 className="text-ilred" size={13} />
            <span>Smart Format</span>
          </button>

          <button
            type="button"
            onClick={insertSampleTable}
            title="Insert table"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all"
          >
            <Table2 className="text-emerald-400" size={13} />
            <span>+ Table</span>
          </button>

          {/* View Switcher */}
          <div className="flex items-center gap-1 ml-auto bg-white/[0.06] border border-white/15 rounded-xl p-1 text-xs">
            {[
              ['edit', 'Write', PenLine],
              ['split', 'Split', FileText],
              ['preview', 'Preview', Eye],
            ].map(([k, lbl, Icon]) => (
              <button
                key={k}
                type="button"
                onClick={() => setView(k)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  view === k ? 'bg-ilred text-white' : 'text-gray-300 hover:text-white'
                }`}
              >
                <Icon size={12} /> <span className="hidden sm:inline">{lbl}</span>
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-all">
            <Upload className="text-ilred" size={13} />
            <span className="hidden sm:inline">Import .txt/.csv</span>
            <input type="file" accept=".txt,.md,.csv,.tsv,.log" hidden onChange={(e) => handleImportFile(e.target.files[0])} />
          </label>

          <button
            type="button"
            onClick={clearAll}
            title="Clear text & cache"
            className="p-1.5 rounded-xl bg-white/5 hover:bg-ilred/30 border border-white/10 text-gray-300 hover:text-white transition-all"
          >
            <Trash2 size={15} />
          </button>
        </div>

        {/* Templates & Live Stats Strip */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-white/[0.03] border-b border-white/10 text-xs">
          <span className="text-gray-400 inline-flex items-center gap-1 font-semibold">
            <Sparkles className="text-ilred" size={13} /> Demos:
          </span>
          {DEMOS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => loadDemo(d)}
              className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-ilred/25 border border-white/15 hover:border-ilred/60 text-gray-200 hover:text-white transition-all"
            >
              {d.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] font-mono text-gray-300">
            {stats.words} words · {stats.tables} table{stats.tables !== 1 ? 's' : ''} ·{' '}
            <span className="text-emerald-400 font-bold">{stats.pages} page{stats.pages > 1 ? 's' : ''}</span>
          </span>
        </div>

        {/* Workspace */}
        <div
          className="flex-1 min-h-0 overflow-auto p-4 grid gap-4"
          style={{
            gridTemplateColumns: view === 'split' ? 'repeat(auto-fit, minmax(310px, 1fr))' : '1fr',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* Editor Pane */}
          {view !== 'preview' && (
            <div className="flex flex-col rounded-2xl bg-neutral-950/75 backdrop-blur-xl border border-white/15 overflow-hidden shadow-xl min-h-[420px]">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] space-y-1.5">
                <input
                  type="text"
                  value={opts.title}
                  onChange={(e) => upd({ title: e.target.value })}
                  placeholder="Document Title (e.g., Project Report)..."
                  className="w-full bg-transparent text-sm font-bold text-white placeholder:text-gray-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={opts.subtitle}
                  onChange={(e) => upd({ subtitle: e.target.value })}
                  placeholder="Optional Subtitle / Author / Date..."
                  className="w-full bg-transparent text-xs text-gray-300 placeholder:text-gray-500 focus:outline-none"
                />
              </div>

              <textarea
                value={text}
                onChange={(e) => { setText(e.target.value); setError(''); }}
                placeholder={`Paste any text, even a long block at once.\n\nTips:\n• Smart Auto-Format splits long text into paragraphs and lists.\n• Table: paste from Excel, write CSV, or use | Col 1 | Col 2 |.\n• # Heading, **bold**, - bullet, > callout, and \`\`\`code\`\`\` are all supported.`}
                className="flex-1 w-full p-4 bg-transparent text-xs sm:text-sm text-gray-100 placeholder:text-gray-500 leading-relaxed resize-none focus:outline-none font-mono"
              />
            </div>
          )}

          {/* Exact WYSIWYG Multi-Page Canvas Preview */}
          {view !== 'edit' && (
            <div className="rounded-2xl bg-black/45 border border-white/10 p-4 overflow-y-auto space-y-6 min-h-[420px]">
              {layout.pages.map((ops, idx) => (
                <PdfPageCanvas
                  key={idx}
                  pageOps={ops}
                  layout={layout}
                  pageNumber={idx + 1}
                  totalPages={layout.pages.length}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right Glassy Settings Panel */}
      <aside className="relative z-10 w-full lg:w-80 bg-neutral-950/75 backdrop-blur-2xl backdrop-saturate-150 border-t lg:border-t-0 lg:border-l border-white/15 flex flex-col">
        <div className="p-4 border-b border-white/15 bg-white/[0.04]">
          <p className="text-[11px] uppercase tracking-wider text-ilred font-bold">Smart PDF Engine</p>
          <h3 className="text-sm font-bold text-white mt-0.5">Design, Tables &amp; Pages</h3>
        </div>

        <div className="p-4 space-y-4 flex-1 overflow-y-auto text-xs">
          {/* Smart Auto-Format Toggle */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-ilred/15 border border-ilred/40 cursor-pointer">
            <input
              type="checkbox"
              checked={opts.smartFormat}
              onChange={(e) => upd({ smartFormat: e.target.checked })}
              className="mt-0.5 accent-red-500"
            />
            <div>
              <p className="font-bold text-white">Smart Auto-Structure</p>
              <p className="text-[11px] text-gray-300 mt-0.5 leading-snug">
                Converts long raw text into paragraphs, headings, CSV/tab tables &amp; callouts.
              </p>
            </div>
          </label>

          {/* File Name */}
          <label className="block font-semibold text-gray-300">
            Output File Name
            <div className="mt-1 flex items-center bg-white/[0.08] border border-white/15 rounded-xl overflow-hidden focus-within:border-ilred">
              <input
                type="text"
                value={opts.fileName}
                onChange={(e) => upd({ fileName: e.target.value })}
                className="w-full bg-transparent px-3 py-2 text-white text-xs focus:outline-none"
                placeholder="document"
              />
              <span className="px-2.5 text-gray-400 font-mono">.pdf</span>
            </div>
          </label>

          {/* Accent Color Swatches */}
          <div>
            <p className="font-semibold text-gray-300 mb-2">Accent Color (Headers &amp; Tables)</p>
            <div className="flex items-center gap-2.5">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  onClick={() => upd({ accent: c.id })}
                  style={{ backgroundColor: c.hex }}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    opts.accent === c.id ? 'border-white scale-110 shadow-lg' : 'border-white/25 opacity-75 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Page Size & Orientation */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block font-semibold text-gray-300">
              Page Size
              <select
                value={opts.pageSize}
                onChange={(e) => upd({ pageSize: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                {Object.entries(PAGE_SIZES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>

            <label className="block font-semibold text-gray-300">
              Orientation
              <select
                value={opts.orientation}
                onChange={(e) => upd({ orientation: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
          </div>

          {/* Font & Paper Theme */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block font-semibold text-gray-300">
              Font Family
              <select
                value={opts.font}
                onChange={(e) => upd({ font: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                {Object.entries(FONT_STYLES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>

            <label className="block font-semibold text-gray-300">
              Paper Theme
              <select
                value={opts.theme}
                onChange={(e) => upd({ theme: e.target.value })}
                className="mt-1 w-full bg-[#181920] border border-white/15 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-ilred"
              >
                {Object.entries(PAPER_THEMES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Alignment */}
          <div>
            <p className="font-semibold text-gray-300 mb-1.5">Paragraph Alignment</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ['left', 'Left', AlignLeft],
                ['center', 'Center', AlignCenter],
                ['right', 'Right', AlignRight],
              ].map(([k, lbl, Icon]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => upd({ align: k })}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border font-semibold transition-all ${
                    opts.align === k
                      ? 'bg-ilred/25 border-ilred text-white'
                      : 'bg-white/[0.06] border-white/15 text-gray-300 hover:bg-white/15'
                  }`}
                >
                  <Icon size={13} /> {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <label className="block space-y-1">
            <span className="flex justify-between font-semibold text-gray-200">
              <span>Font Size</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{opts.fontSize} pt</span>
            </span>
            <input
              type="range"
              min={8.5}
              max={20}
              step={0.5}
              value={opts.fontSize}
              onChange={(e) => upd({ fontSize: Number(e.target.value) })}
              className="w-full accent-red-500 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex justify-between font-semibold text-gray-200">
              <span>Line Spacing</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{opts.lineHeight}×</span>
            </span>
            <input
              type="range"
              min={1.15}
              max={2.2}
              step={0.05}
              value={opts.lineHeight}
              onChange={(e) => upd({ lineHeight: Number(e.target.value) })}
              className="w-full accent-red-500 cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="flex justify-between font-semibold text-gray-200">
              <span>Page Margin</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white/10 text-white">{opts.margin} pt</span>
            </span>
            <input
              type="range"
              min={26}
              max={84}
              value={opts.margin}
              onChange={(e) => upd({ margin: Number(e.target.value) })}
              className="w-full accent-red-500 cursor-pointer"
            />
          </label>

          {/* Header & Page Numbers Toggles */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-gray-200 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={opts.pageNumbers}
                onChange={(e) => upd({ pageNumbers: e.target.checked })}
                className="accent-red-500"
              />
              <span>Show page numbers (Page 1 of N)</span>
            </label>
            <label className="flex items-center gap-2 text-gray-200 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 cursor-pointer">
              <input
                type="checkbox"
                checked={opts.headerFooter}
                onChange={(e) => upd({ headerFooter: e.target.checked })}
                className="accent-red-500"
              />
              <span>Running header &amp; date footer</span>
            </label>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          {lastInfo && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="shrink-0 mt-0.5 text-emerald-400" size={14} />
              <span className="text-[11px] leading-snug">{lastInfo}</span>
            </div>
          )}
        </div>

        {/* Download Footer */}
        <div className="p-4 border-t border-white/15 bg-white/[0.03] space-y-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={busy}
            className="w-full bg-ilred hover:bg-red-600 text-white font-bold py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_22px_rgba(229,50,45,0.45)] disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
          >
            {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
            {busy ? 'Generating PDF...' : `Download PDF (${stats.pages}p)`}
          </button>
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1">
            <ShieldCheck className="text-emerald-400" size={12} /> 100% Browser Private · Vector &amp; Unicode
          </p>
        </div>
      </aside>
    </div>
  );
}