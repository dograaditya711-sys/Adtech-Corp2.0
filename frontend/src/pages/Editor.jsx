import { useEffect, useRef, useState } from 'react';
import { notifyDownloadStart, notifyDownloadComplete, notifyDownloadFailed } from '../lib/downloadNotify';
import {
  Upload,
  Download,
  Loader2,
  X,
  Type,
  Square,
  Circle,
  Minus,
  Pen,
  Image as ImageIcon,
  Eraser,
  MousePointer2,
  Trash2,
  ChevronUp,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Layers,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Pencil,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { loadPdf, renderPage, getPageText } from '../lib/pdf';
import { useAuth } from '../context/AuthContext';

const LH = 1.25;
const CSS_FONT = {
  helvetica: 'Arial, Helvetica, sans-serif',
  times: '"Times New Roman", Times, serif',
  courier: '"Courier New", Courier, monospace',
};
const COLORS = ['#000000', '#E5322D', '#2563eb', '#16a34a', '#f59e0b', '#ffffff'];
const TOOLS = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'cover', label: 'Cover', icon: Eraser },
  { id: 'rect', label: 'Rect', icon: Square },
  { id: 'ellipse', label: 'Circle', icon: Circle },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'draw', label: 'Draw', icon: Pen },
  { id: 'image', label: 'Image', icon: ImageIcon },
];
const DEFAULT_STYLE = {
  fontFamily: 'helvetica',
  fontSize: 14,
  bold: false,
  italic: false,
  color: '#000000',
  align: 'left',
  opacity: 1,
  stroke: '#E5322D',
  fill: 'none',
  strokeW: 2,
};
const LABEL = {
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  line: 'Line',
  draw: 'Drawing',
  image: 'Image',
  cover: 'Cover',
};

const textHeight = (text, size) => Math.max(1, String(text || '').split('\n').length) * size * LH;

const textStyle = (o, s) => ({
  fontSize: o.fontSize * s,
  fontFamily: CSS_FONT[o.fontFamily] || CSS_FONT.helvetica,
  fontWeight: o.bold ? 'bold' : 'normal',
  fontStyle: o.italic ? 'italic' : 'normal',
  color: o.color,
  textAlign: o.align,
  lineHeight: LH,
  whiteSpace: 'pre',
});

const buildDownloadUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const base = String(BACKEND || '').replace(/\/+$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${base}${path}`;
};

export default function Editor() {
  const { showToast } = useAuth();

  const [file, setFile] = useState(null);
  const [doc, setDoc] = useState(null);
  const [sizes, setSizes] = useState({});
  const [texts, setTexts] = useState({});
  const [objs, setObjs] = useState([]);
  const [sel, setSel] = useState(null);
  const [editId, setEditId] = useState(null);
  const [tool, setTool] = useState('select');
  const [scale, setScale] = useState(1.15);
  const [curPage, setCurPage] = useState(1);
  const [style, setStyle] = useState(DEFAULT_STYLE);
  const [busy, setBusy] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showMobileLayers, setShowMobileLayers] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const pageRefs = useRef({});
  const canvasRefs = useRef({});
  const thumbRefs = useRef({});
  const dragRef = useRef(null);
  const imgFiles = useRef({});
  const nid = useRef(1);
  const imgInput = useRef(null);
  const textareaRef = useRef(null);
  const editOpenedAtRef = useRef(0);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const newId = () => nid.current++;
  const addObj = (o) => {
    setResult(null);
    setObjs((p) => [...p, o]);
  };
  const openTextEditor = (id) => {
    editOpenedAtRef.current = Date.now();
    setSel(id);
    setEditId(id);
  };
  const selObj = objs.find((o) => o.id === sel) || null;
  const numPages = doc?.numPages || 0;

  // Reliably focus textarea whenever a text box enters edit mode
  useEffect(() => {
    if (!editId) return;
    const focusBox = () => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    };
    const raf = requestAnimationFrame(focusBox);
    const timer = setTimeout(focusBox, 30);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [editId]);

  // Render pages and extract selectable PDF text
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      const s = {};
      const t = {};
      for (let i = 1; i <= doc.numPages; i++) {
        if (cancelled) return;
        const canvas = canvasRefs.current[i];
        if (!canvas) continue;
        try {
          s[i] = await renderPage(doc, i, canvas, scale);
        } catch {
          continue;
        }
        try {
          t[i] = await getPageText(doc, i, scale);
        } catch {
          t[i] = [];
        }
      }
      if (!cancelled) {
        setSizes(s);
        setTexts(t);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, scale]);

  // Render left thumbnails
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      for (let i = 1; i <= doc.numPages; i++) {
        if (cancelled) return;
        if (thumbRefs.current[i]) {
          try {
            await renderPage(doc, i, thumbRefs.current[i], 0.18);
          } catch {
            // ignore cancelled thumbnail render
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc]);

  // Global pointer listeners (mouse + touch) for drag, move, resize, and drawing
  useEffect(() => {
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const s = scaleRef.current;

      if (d.mode === 'create') {
        const pageEl = pageRefs.current[d.page];
        if (!pageEl) return;
        const r = pageEl.getBoundingClientRect();
        const px = (e.clientX - r.left) / s;
        const py = (e.clientY - r.top) / s;
        setObjs((p) =>
          p.map((o) => {
            if (o.id !== d.id) return o;
            if (o.type === 'draw') return { ...o, pts: [...o.pts, { x: px, y: py }] };
            return { ...o, w: px - d.sx, h: py - d.sy };
          })
        );
      } else if (d.mode === 'move') {
        const dx = (e.clientX - d.cx) / s;
        const dy = (e.clientY - d.cy) / s;
        setObjs((p) =>
          p.map((o) => {
            if (o.id !== d.id) return o;
            if (o.type === 'draw' && d.origPts) {
              return { ...o, pts: d.origPts.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })) };
            }
            return { ...o, x: d.ox + dx, y: d.oy + dy };
          })
        );
      } else if (d.mode === 'resize') {
        const dx = (e.clientX - d.cx) / s;
        const dy = (e.clientY - d.cy) / s;
        setObjs((p) =>
          p.map((o) =>
            o.id === d.id
              ? { ...o, w: Math.max(12, d.ow + dx), h: Math.max(12, d.oh + dy) }
              : o
          )
        );
      }
    };

    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      if (!d || d.mode !== 'create') return;
      setObjs((p) =>
        p.flatMap((o) => {
          if (o.id !== d.id) return [o];
          if (o.type === 'draw') return o.pts.length > 1 ? [o] : [];
          if (o.type === 'line') return Math.hypot(o.w, o.h) > 3 ? [o] : [];
          const x = Math.min(o.x, o.x + o.w);
          const y = Math.min(o.y, o.y + o.h);
          const w = Math.abs(o.w);
          const h = Math.abs(o.h);
          return w > 3 && h > 3 ? [{ ...o, x, y, w, h }] : [];
        })
      );
      if (d.tool !== 'draw') setTool('select');
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  // Keyboard shortcuts: Delete removes selection, Escape clears selection
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        setSel(null);
        setEditId(null);
        setTool('select');
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !editId) {
        e.preventDefault();
        setObjs((p) => p.filter((o) => o.id !== sel));
        setSel(null);
        setResult(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel, editId]);

  const pickFile = async (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      const msg = 'Please select a valid PDF file.';
      setError(msg);
      showToast('error', 'Invalid File', msg);
      return;
    }
    setLoadingPdf(true);
    setError('');
    try {
      const d = await loadPdf(f);
      setFile(f);
      setDoc(d);
      setObjs([]);
      setSel(null);
      setEditId(null);
      setSizes({});
      setTexts({});
      setResult(null);
      setCurPage(1);
      imgFiles.current = {};
      showToast(
        'success',
        'PDF Loaded',
        `${f.name} (${d.numPages} ${d.numPages === 1 ? 'page' : 'pages'}) ready to edit.`
      );
    } catch {
      const msg = 'This PDF could not be opened. It may be corrupted or password-protected.';
      setError(msg);
      showToast('error', 'Load Failed', msg);
    } finally {
      setLoadingPdf(false);
    }
  };

  const resetFile = () => {
    setFile(null);
    setDoc(null);
    setObjs([]);
    setSel(null);
    setEditId(null);
    setSizes({});
    setTexts({});
    setResult(null);
    setError('');
    imgFiles.current = {};
  };

  const scrollToPage = (no) => {
    setCurPage(no);
    pageRefs.current[no]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Pointer down on page: create shapes/text or clear selection
  const onPageDown = (e, no) => {
    if (!sizes[no]) return;
    setCurPage(no);
    if (tool === 'select') {
      setSel(null);
      setEditId(null);
      return;
    }
    if (tool === 'image') return;

    const r = pageRefs.current[no].getBoundingClientRect();
    const px = (e.clientX - r.left) / scale;
    const py = (e.clientY - r.top) / scale;
    const id = newId();

    if (tool === 'text') {
      // Prevent browser from stealing focus from newly mounted textarea
      e.preventDefault();
      addObj({
        ...style,
        id,
        type: 'text',
        page: no,
        x: px,
        y: py,
        w: Math.max(110, style.fontSize * 8),
        h: textHeight('', style.fontSize),
        text: '',
      });
      openTextEditor(id);
      setTool('select');
      return;
    }

    addObj({
      ...style,
      id,
      type: tool,
      page: no,
      x: px,
      y: py,
      w: 0,
      h: 0,
      pts: tool === 'draw' ? [{ x: px, y: py }] : undefined,
    });
    setSel(id);
    dragRef.current = { mode: 'create', id, page: no, sx: px, sy: py, tool };
  };

  // Clicking existing PDF text converts it into an editable object
  const editOrig = (e, it) => {
    e.stopPropagation();
    e.preventDefault();
    const x = it.left / scale;
    const y = it.top / scale;
    const fs = Math.max(6, Math.round(it.fontSize || 12));
    const id = newId();
    addObj({
      ...DEFAULT_STYLE,
      fontSize: fs,
      color: '#000000',
      fontFamily: 'helvetica',
      bold: false,
      italic: false,
      id,
      type: 'text',
      page: it.page,
      x,
      y,
      w: Math.max(it.pdfWidth || 50, 50),
      h: fs * LH,
      text: it.str,
      origRef: it.id,
      origText: it.str,
      origX: x,
      origY: y,
      origFontSize: fs,
      cover: { x: x - 0.8, y: y - 0.5, w: (it.pdfWidth || 50) + 2, h: fs * 1.15 + 1.2 },
    });
    openTextEditor(id);
  };

  const startMove = (e, o) => {
    e.stopPropagation();
    if (editId === o.id) return;
    e.preventDefault();
    setSel(o.id);
    setEditId(null);
    setResult(null);
    dragRef.current = {
      mode: 'move',
      id: o.id,
      cx: e.clientX,
      cy: e.clientY,
      ox: o.x,
      oy: o.y,
      origPts: o.type === 'draw' ? o.pts.map((pt) => ({ ...pt })) : undefined,
    };
  };

  const startResize = (e, o) => {
    e.stopPropagation();
    e.preventDefault();
    setResult(null);
    dragRef.current = { mode: 'resize', id: o.id, cx: e.clientX, cy: e.clientY, ow: o.w, oh: o.h };
  };

  const updateTextLive = (id, val) => {
    setResult(null);
    setObjs((p) =>
      p.map((x) => {
        if (x.id !== id) return x;
        const longest = Math.max(...val.split('\n').map((l) => l.length), 5);
        const estW = Math.max(x.w, longest * x.fontSize * 0.65 + 20);
        return { ...x, text: val, w: estW, h: textHeight(val, x.fontSize) };
      })
    );
  };

  const commitText = (o, val) => {
    // Guard against immediate focus loss right when the box opens from a click/tap
    if (Date.now() - editOpenedAtRef.current < 180) {
      requestAnimationFrame(() => textareaRef.current?.focus());
      return;
    }

    setEditId(null);
    if (!val.trim() && !o.origRef) {
      setObjs((p) => p.filter((x) => x.id !== o.id));
      setSel(null);
      return;
    }
    const unchangedOrig =
      o.origRef &&
      val === o.origText &&
      o.x === o.origX &&
      o.y === o.origY &&
      o.fontSize === o.origFontSize &&
      o.color === '#000000' &&
      !o.bold &&
      !o.italic &&
      o.fontFamily === 'helvetica';
    if (unchangedOrig) {
      setObjs((p) => p.filter((x) => x.id !== o.id));
      setSel(null);
      return;
    }
    updateTextLive(o.id, val);
  };

  // Properties toolbar updates both selected object and defaults
  const setProp = (p) => {
    setStyle((s) => ({ ...s, ...p }));
    if (!selObj) return;
    setResult(null);
    const next = { ...p };
    if (selObj.type === 'text') {
      next.h = textHeight(selObj.text, p.fontSize ?? selObj.fontSize);
    }
    setObjs((prev) => prev.map((o) => (o.id === sel ? { ...o, ...next } : o)));
  };

  const removeObj = (id) => {
    setObjs((p) => p.filter((o) => o.id !== id));
    setResult(null);
    if (sel === id) setSel(null);
    if (editId === id) setEditId(null);
  };

  // Move layer order up/down within current page
  const shiftLayer = (id, dir) => {
    setResult(null);
    setObjs((prev) => {
      const same = prev.map((o, i) => [o, i]).filter(([o]) => o.page === curPage);
      const k = same.findIndex(([o]) => o.id === id);
      const t = k + dir;
      if (k < 0 || t < 0 || t >= same.length) return prev;
      const a = same[k][1];
      const b = same[t][1];
      const next = [...prev];
      [next[a], next[b]] = [next[b], next[a]];
      return next;
    });
  };

  const onImagePick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const pg = curPage;
    const sz = sizes[pg];
    if (!sz) return;
    const src = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const w = Math.min(240, img.naturalWidth);
      const h = (w * img.naturalHeight) / img.naturalWidth;
      const id = newId();
      imgFiles.current[id] = f;
      addObj({
        ...style,
        id,
        type: 'image',
        page: pg,
        x: Math.max(10, (sz.width - w) / 2),
        y: Math.max(10, (sz.height - h) / 2),
        w,
        h,
        src,
        opacity: 1,
      });
      setSel(id);
      setTool('select');
    };
    img.src = src;
  };

  const save = async () => {
    setEditId(null);
    if (!file) {
      const msg = 'Please upload a PDF file first.';
      setError(msg);
      showToast('error', 'No PDF Selected', msg);
      return;
    }

    const list = objs.filter(
      (o) =>
        (o.type !== 'image' || imgFiles.current[o.id]) &&
        (o.type !== 'text' || o.origRef || String(o.text || '').trim().length > 0)
    );
    if (!list.length) {
      const msg = 'Please add or edit something on the PDF before saving.';
      setError(msg);
      showToast('info', 'Nothing to Save', msg);
      return;
    }

    setBusy(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const ops = list.map(
        ({ id, src, origRef, origText, origX, origY, origFontSize, ...rest }) => {
          if (rest.type === 'image') form.append(`img${id}`, imgFiles.current[id]);
          return { ...rest, imgField: rest.type === 'image' ? `img${id}` : undefined };
        }
      );
      form.append('ops', JSON.stringify(ops));
      const { data } = await api.post('/editor/apply', form);
      setResult(data);
      showToast('success', 'PDF Saved!', 'Your edited PDF is ready to download.');
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to save edited PDF. Please try again.';
      setError(msg);
      showToast('error', 'Save Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  // Render text, cover, shape, or image overlay
  const renderBox = (o) => {
    const L = o.x * scale;
    const T = o.y * scale;
    const W = o.w * scale;
    const H = o.h * scale;
    const isSel = sel === o.id;

    const base = {
      position: 'absolute',
      left: L,
      top: T,
      width: W,
      height: H,
      opacity: o.opacity ?? 1,
      boxSizing: 'border-box',
      zIndex: 15,
      touchAction: 'none',
    };

    const handle =
      isSel && editId !== o.id ? (
        <>
          <div className="absolute inset-0 pointer-events-none outline outline-1 outline-dashed outline-ilred" />
          <div
            onPointerDown={(e) => startResize(e, o)}
            className="absolute -right-2 -bottom-2 w-4 h-4 rounded-sm bg-ilred border-2 border-white cursor-nwse-resize shadow"
          />
        </>
      ) : null;

    if (o.type === 'text') {
      if (editId === o.id) {
        return (
          <textarea
            key={o.id}
            ref={textareaRef}
            autoFocus
            value={o.text}
            wrap="off"
            placeholder="Type here..."
            onChange={(e) => updateTextLive(o.id, e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => commitText(o, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                e.preventDefault();
                editOpenedAtRef.current = 0;
                e.target.blur();
              }
            }}
            style={{
              ...base,
              width: Math.max(W, 150),
              height: Math.max(H, o.fontSize * scale * LH) + 10,
              ...textStyle(o, scale),
              padding: '2px 5px',
              margin: 0,
              border: '1.5px solid #E5322D',
              borderRadius: '4px',
              outline: 'none',
              resize: 'none',
              overflow: 'hidden',
              background: o.color === '#ffffff' ? 'rgba(15,23,42,0.9)' : '#ffffff',
              boxShadow: '0 6px 20px rgba(0,0,0,0.22)',
              zIndex: 30,
              userSelect: 'text',
              WebkitUserSelect: 'text',
              touchAction: 'auto',
            }}
          />
        );
      }
      return (
        <div
          key={o.id}
          onPointerDown={(e) => startMove(e, o)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            openTextEditor(o.id);
          }}
          style={{
            ...base,
            ...textStyle(o, scale),
            padding: 0,
            cursor: 'move',
            background: 'transparent',
          }}
        >
          {o.text}
          {handle}
        </div>
      );
    }

    const fill =
      o.type === 'cover'
        ? '#ffffff'
        : o.fill && o.fill !== 'none'
        ? o.fill
        : 'transparent';
    const border =
      o.type === 'image'
        ? 'none'
        : o.type === 'cover'
        ? '1px dashed #9ca3af'
        : o.stroke && o.stroke !== 'none'
        ? `${Math.max(1, o.strokeW) * scale}px solid ${o.stroke}`
        : 'none';

    return (
      <div
        key={o.id}
        onPointerDown={(e) => startMove(e, o)}
        style={{
          ...base,
          background: o.type === 'image' ? 'transparent' : fill,
          border,
          borderRadius: o.type === 'ellipse' ? '50%' : 0,
          cursor: 'move',
        }}
      >
        {o.type === 'image' && (
          <img
            src={o.src}
            alt="Inserted"
            draggable={false}
            style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
          />
        )}
        {handle}
      </div>
    );
  };

  const P = selObj || style;
  const target = selObj ? selObj.type : tool;
  const showText = target === 'text';
  const showShape = ['rect', 'ellipse', 'line', 'draw'].includes(target);
  const colorKey = showText ? 'color' : 'stroke';
  const pageList = objs.filter((o) => o.page === curPage);
  const downloadHref = result?.url ? buildDownloadUrl(result.url) : '';

  // Prevent toolbar buttons from blurring active textarea while editing text
  const keepFocus = (e) => e.preventDefault();

  return (
    <div className="relative flex h-[calc(100vh-4rem)] bg-[#0a0b10] text-white text-sm overflow-hidden">
      {/* Architectural Dot Grid + Desktop Ambient Glows */}
      <div
        className="pointer-events-none fixed inset-0 opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="hidden md:block pointer-events-none absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-ilred/15 blur-[140px]" />
      <div className="hidden md:block pointer-events-none absolute -bottom-24 right-1/4 w-[420px] h-[420px] rounded-full bg-emerald-500/12 blur-[140px]" />

      {/* Left: Page Thumbnails */}
      <aside className="relative z-10 hidden md:flex w-40 flex-col bg-neutral-950/80 backdrop-blur-xl border-r border-white/10 overflow-y-auto p-3 gap-3 shrink-0">
        <div className="flex items-center justify-between px-1 pb-2 border-b border-white/10">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Pages</span>
          {numPages > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-gray-300 font-semibold">
              {numPages}
            </span>
          )}
        </div>

        {!doc && (
          <p className="text-[11px] text-gray-500 text-center mt-6 px-2 leading-relaxed">
            Page thumbnails will appear here once you open a PDF.
          </p>
        )}

        {Array.from({ length: numPages }, (_, i) => i + 1).map((no) => (
          <button
            key={no}
            type="button"
            onClick={() => scrollToPage(no)}
            className={`group p-1.5 rounded-xl border transition-all ${
              curPage === no
                ? 'border-ilred bg-ilred/10 shadow-[0_0_18px_rgba(229,50,45,0.25)]'
                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
            }`}
          >
            <canvas ref={(el) => (thumbRefs.current[no] = el)} className="w-full block rounded-md bg-white" />
            <span
              className={`block text-center text-[11px] font-semibold mt-1.5 ${
                curPage === no ? 'text-ilred' : 'text-gray-400 group-hover:text-white'
              }`}
            >
              Page {no}
            </span>
          </button>
        ))}
      </aside>

      {/* Center Studio Workspace */}
      <section className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Smoked-Glass Toolbar */}
        <div className="bg-neutral-950/85 backdrop-blur-xl border-b border-white/10 px-3 sm:px-4 py-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {TOOLS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onMouseDown={keepFocus}
                onClick={() => (id === 'image' ? imgInput.current?.click() : setTool(id))}
                disabled={!doc}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-35 ${
                  tool === id
                    ? 'bg-ilred/15 text-ilred border-ilred/50 shadow-[0_0_16px_rgba(229,50,45,0.2)]'
                    : 'bg-white/[0.04] text-gray-300 border-white/10 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                <Icon size={15} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}

            <input ref={imgInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onImagePick} />

            {/* Mobile/Tablet Quick Actions */}
            {doc && (
              <div className="ml-auto flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setShowMobileLayers(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-semibold text-gray-200 hover:bg-white/[0.12]"
                >
                  <Layers size={14} />
                  <span>Layers ({pageList.length})</span>
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ilred hover:bg-red-600 text-white text-xs font-bold border border-white/20 disabled:opacity-50"
                >
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  <span>{busy ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Contextual Properties Bar */}
          {doc && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
              {showText && (
                <>
                  <select
                    value={P.fontFamily}
                    onChange={(e) => setProp({ fontFamily: e.target.value })}
                    className="bg-white/[0.06] border border-white/15 focus:border-ilred rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  >
                    <option value="helvetica" className="bg-neutral-900 text-white">Arial / Helvetica</option>
                    <option value="times" className="bg-neutral-900 text-white">Times New Roman</option>
                    <option value="courier" className="bg-neutral-900 text-white">Courier New</option>
                  </select>

                  <input
                    type="number"
                    min={6}
                    max={144}
                    value={P.fontSize}
                    onChange={(e) => setProp({ fontSize: Number(e.target.value) || 12 })}
                    className="w-16 bg-white/[0.06] border border-white/15 focus:border-ilred rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />

                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => setProp({ bold: !P.bold })}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      P.bold
                        ? 'bg-ilred/20 border-ilred text-ilred'
                        : 'bg-white/[0.04] border-white/15 text-gray-300 hover:text-white'
                    }`}
                    title="Bold"
                  >
                    <Bold size={15} />
                  </button>

                  <button
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => setProp({ italic: !P.italic })}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      P.italic
                        ? 'bg-ilred/20 border-ilred text-ilred'
                        : 'bg-white/[0.04] border-white/15 text-gray-300 hover:text-white'
                    }`}
                    title="Italic"
                  >
                    <Italic size={15} />
                  </button>

                  {[['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]].map(([a, Icon]) => (
                    <button
                      key={a}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => setProp({ align: a })}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        P.align === a
                          ? 'bg-ilred/20 border-ilred text-ilred'
                          : 'bg-white/[0.04] border-white/15 text-gray-300 hover:text-white'
                      }`}
                      title={`Align ${a}`}
                    >
                      <Icon size={15} />
                    </button>
                  ))}

                  {selObj?.type === 'text' && editId !== selObj.id && (
                    <button
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => openTextEditor(selObj.id)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs font-semibold text-white hover:bg-white/[0.15]"
                    >
                      <Pencil size={13} />
                      <span>Edit Text</span>
                    </button>
                  )}
                </>
              )}

              {showShape && (
                <>
                  <select
                    value={P.fill}
                    onChange={(e) => setProp({ fill: e.target.value })}
                    className="bg-white/[0.06] border border-white/15 focus:border-ilred rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  >
                    <option value="none" className="bg-neutral-900 text-white">No Fill</option>
                    <option value="#ffffff" className="bg-neutral-900 text-white">White Fill</option>
                    <option value="#fde68a" className="bg-neutral-900 text-white">Yellow Fill</option>
                    <option value="#bfdbfe" className="bg-neutral-900 text-white">Blue Fill</option>
                  </select>

                  <label className="flex items-center gap-1.5 text-xs text-gray-300">
                    <span>Stroke</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={P.strokeW}
                      onChange={(e) => setProp({ strokeW: Number(e.target.value) || 1 })}
                      className="w-14 bg-white/[0.06] border border-white/15 focus:border-ilred rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                    />
                  </label>
                </>
              )}

              {(showText || showShape) && (
                <div className="flex items-center gap-1.5">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => setProp({ [colorKey]: c })}
                      style={{ background: c }}
                      title={c}
                      className={`w-5 h-5 rounded-full border transition-transform ${
                        P[colorKey] === c
                          ? 'ring-2 ring-ilred ring-offset-2 ring-offset-neutral-950 scale-110 border-white'
                          : 'border-white/30 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-gray-300">
                <span>Opacity</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={P.opacity}
                  onChange={(e) => setProp({ opacity: Number(e.target.value) })}
                  className="w-20 accent-ilred"
                />
                <span className="text-[11px] text-gray-400 w-8">{Math.round(P.opacity * 100)}%</span>
              </label>

              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => sel && removeObj(sel)}
                disabled={!selObj}
                className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-xs font-semibold disabled:opacity-30 transition-colors"
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            </div>
          )}

          {/* Mobile Download Banner */}
          {downloadHref && (
            <div className="lg:hidden flex items-center justify-between gap-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40">
              <span className="text-xs font-semibold text-emerald-200">Edited PDF is ready!</span>
              <a
                href={downloadHref}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-neutral-950 text-xs font-bold"
              >
                <Download size={14} /> Download
              </a>
            </div>
          )}
        </div>

        {/* Document Canvas Area */}
        <div className="flex-1 overflow-auto">
          {!doc ? (
            <div className="min-h-full flex items-center justify-center p-6">
              <div className="relative w-full max-w-xl rounded-3xl overflow-hidden bg-neutral-950/80 backdrop-blur-2xl border border-white/15 p-8 sm:p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_30px_80px_rgba(0,0,0,0.6)]">
                <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-ilred/90 to-transparent" />

                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ilred mb-2">
                    <span className="font-serif border border-ilred/40 bg-ilred/10 px-2 py-0.5 rounded">V</span>
                    <span>PDF Studio</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Edit PDF</h1>
                  <p className="text-xs sm:text-sm text-gray-400 mt-1.5">
                    Click existing text to modify it directly, or add new text, shapes, whiteouts, drawings, and images.
                  </p>
                </div>

                {error && (
                  <div className="mb-5 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs text-center">
                    {error}
                  </div>
                )}

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`block rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all ${
                    dragOver
                      ? 'border-ilred bg-ilred/15 scale-[1.01]'
                      : 'border-white/20 bg-white/[0.03] hover:border-ilred/70 hover:bg-ilred/[0.06]'
                  }`}
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-ilred/15 border border-ilred/40 flex items-center justify-center mb-4">
                    {loadingPdf ? (
                      <Loader2 className="text-ilred animate-spin" size={28} />
                    ) : (
                      <Upload className="text-ilred" size={28} />
                    )}
                  </div>
                  <p className="text-sm font-bold text-white">
                    {loadingPdf ? 'Opening PDF...' : 'Select PDF file or drop it here'}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Supports multi-page documents &amp; direct text editing</p>
                  <input
                    type="file"
                    accept="application/pdf"
                    hidden
                    disabled={loadingPdf}
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                </label>

                <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400">
                  <span className="inline-flex items-center gap-1.5 text-gray-300">
                    <ShieldCheck size={14} className="text-emerald-400" /> Direct text &amp; layer editing
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-gray-300">
                    <CheckCircle2 size={14} className="text-emerald-400" /> Preserves layout quality
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-10 p-6 sm:p-8">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((no) => {
                const sz = sizes[no];
                const W = sz ? sz.width * scale : 0;
                const H = sz ? sz.height * scale : 0;
                const pageObjs = objs.filter((o) => o.page === no);

                return (
                  <div
                    key={no}
                    ref={(el) => (pageRefs.current[no] = el)}
                    onPointerDown={(e) => onPageDown(e, no)}
                    className="relative bg-white shadow-[0_24px_70px_rgba(0,0,0,0.7)] ring-1 ring-white/15 select-none"
                    style={{
                      cursor: tool === 'select' ? 'default' : 'crosshair',
                      touchAction: tool === 'select' ? 'auto' : 'none',
                    }}
                  >
                    <canvas ref={(el) => (canvasRefs.current[no] = el)} className="block" />

                    {/* White covers stay anchored over original replaced text even if user drags edited text */}
                    {pageObjs
                      .filter((o) => o.cover)
                      .map((o) => (
                        <div
                          key={`cover-${o.id}`}
                          className="absolute pointer-events-none bg-white"
                          style={{
                            left: o.cover.x * scale,
                            top: o.cover.y * scale,
                            width: o.cover.w * scale,
                            height: o.cover.h * scale,
                            zIndex: 5,
                          }}
                        />
                      ))}

                    {/* Existing PDF text hit-targets */}
                    {tool === 'select' &&
                      (texts[no] || [])
                        .filter((it) => !objs.some((o) => o.origRef === it.id))
                        .map((it) => (
                          <div
                            key={it.id}
                            title="Click to edit text"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                            onClick={(e) => editOrig(e, it)}
                            className="absolute cursor-text hover:outline hover:outline-1 hover:outline-ilred hover:bg-ilred/10 transition-colors"
                            style={{
                              left: it.left,
                              top: it.top,
                              width: it.width,
                              height: it.height,
                              zIndex: 6,
                            }}
                          />
                        ))}

                    {/* SVG Layer for Lines & Freehand Drawings */}
                    <svg
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: W,
                        height: H,
                        overflow: 'visible',
                        pointerEvents: 'none',
                        zIndex: 12,
                      }}
                    >
                      {pageObjs
                        .filter((o) => o.type === 'line')
                        .map((o) => (
                          <line
                            key={o.id}
                            x1={o.x * scale}
                            y1={o.y * scale}
                            x2={(o.x + o.w) * scale}
                            y2={(o.y + o.h) * scale}
                            stroke={o.stroke}
                            strokeWidth={o.strokeW * scale}
                            strokeLinecap="round"
                            opacity={o.opacity}
                            style={{ pointerEvents: 'stroke', cursor: 'move' }}
                            onPointerDown={(e) => startMove(e, o)}
                          />
                        ))}
                      {pageObjs
                        .filter((o) => o.type === 'draw')
                        .map((o) => (
                          <polyline
                            key={o.id}
                            points={o.pts.map((p) => `${p.x * scale},${p.y * scale}`).join(' ')}
                            fill="none"
                            stroke={o.stroke}
                            strokeWidth={o.strokeW * scale}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={o.opacity}
                            style={{ pointerEvents: 'stroke', cursor: 'move' }}
                            onPointerDown={(e) => startMove(e, o)}
                          />
                        ))}
                    </svg>

                    {/* Boxes (Text, Cover, Shapes, Images) */}
                    {pageObjs.filter((o) => o.type !== 'line' && o.type !== 'draw').map((o) => renderBox(o))}

                    <div className="absolute -bottom-7 left-0 flex items-center gap-2 text-[11px] font-medium text-gray-400">
                      <span>Page {no} of {numPages}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Navigation & Zoom Bar */}
        {doc && (
          <div className="flex items-center justify-center gap-2 sm:gap-3 bg-neutral-950/85 backdrop-blur-xl border-t border-white/10 py-2 px-3">
            <button
              type="button"
              onClick={() => scrollToPage(Math.max(1, curPage - 1))}
              disabled={curPage <= 1}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-gray-200 disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-semibold text-gray-300 min-w-[54px] text-center">
              {curPage} / {numPages}
            </span>
            <button
              type="button"
              onClick={() => scrollToPage(Math.min(numPages, curPage + 1))}
              disabled={curPage >= numPages}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-gray-200 disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>

            <span className="mx-2 w-px h-5 bg-white/15" />

            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.5, +(s - 0.15).toFixed(2)))}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-gray-200"
              aria-label="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <span className="text-xs font-semibold text-gray-300 w-12 text-center">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.5, +(s + 0.15).toFixed(2)))}
              className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-gray-200"
              aria-label="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
          </div>
        )}
      </section>

      {/* Right Sidebar: Layers & Export */}
      <aside
        className={`${
          showMobileLayers ? 'fixed inset-y-0 right-0 z-50 flex w-80 max-w-[90vw]' : 'hidden lg:flex w-72'
        } relative z-10 flex-col bg-neutral-950/95 lg:bg-neutral-950/80 backdrop-blur-2xl border-l border-white/10 shrink-0`}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ilred">
              <FileText size={12} />
              <span>PDF Editor</span>
            </div>
            <h2 className="font-bold text-base text-white truncate mt-0.5">
              {file ? file.name : 'Workspace'}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {file && (
              <button
                type="button"
                onClick={resetFile}
                title="Close PDF"
                className="p-1.5 rounded-lg text-gray-400 hover:text-ilred hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            )}
            {showMobileLayers && (
              <button
                type="button"
                onClick={() => setShowMobileLayers(false)}
                className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Page {curPage} Layers ({pageList.length})
            </p>
            {objs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setObjs([]);
                  setSel(null);
                  setEditId(null);
                  setResult(null);
                }}
                className="text-[11px] font-semibold text-ilred hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          {pageList.length === 0 ? (
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-xs text-gray-400 leading-relaxed">
              No edits on this page yet. Click any existing text on the PDF to edit it, or choose a tool from the top bar.
            </div>
          ) : (
            <ul className="space-y-1.5">
              {[...pageList].reverse().map((o) => (
                <li
                  key={o.id}
                  onClick={() => setSel(o.id)}
                  onDoubleClick={() => o.type === 'text' && openTextEditor(o.id)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                    sel === o.id
                      ? 'border-ilred/60 bg-ilred/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex flex-col shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        shiftLayer(o.id, 1);
                      }}
                      className="text-gray-400 hover:text-white"
                      title="Move up"
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        shiftLayer(o.id, -1);
                      }}
                      className="text-gray-400 hover:text-white"
                      title="Move down"
                    >
                      <ChevronDown size={13} />
                    </button>
                  </div>

                  <span className="flex-1 truncate text-xs font-medium">
                    {o.type === 'text' ? o.text.slice(0, 24) || 'Text' : LABEL[o.type]}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeObj(o.id);
                    }}
                    className="text-gray-400 hover:text-ilred p-1"
                    title="Delete layer"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
              {error}
            </div>
          )}

          {downloadHref && (
            <a
              href={downloadHref}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold text-xs py-3 rounded-xl transition-colors"
            >
              <Download size={16} />
              <span>Download Edited PDF</span>
            </a>
          )}
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={save}
            disabled={busy || !file}
            className="w-full bg-ilred hover:bg-red-600 text-white font-bold text-sm py-3 rounded-xl border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_rgba(229,50,45,0.45)] disabled:opacity-40 flex items-center justify-center gap-2 transition-colors"
          >
            {busy ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
            <span>{busy ? 'Saving PDF...' : 'Save Changes'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}