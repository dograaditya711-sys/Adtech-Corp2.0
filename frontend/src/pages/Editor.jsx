import { useEffect, useRef, useState } from 'react';
import {
  Upload, Download, Loader2, X, Type, Square, Circle, Minus, Pen, Image as ImageIcon,
  Eraser, MousePointer2, Trash2, ChevronUp, ChevronDown, ZoomIn, ZoomOut,
  ChevronLeft, ChevronRight, Bold, Italic, AlignLeft, AlignCenter, AlignRight,
} from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { loadPdf, renderPage, getPageText } from '../lib/pdf';

const LH = 1.2;
const CSS_FONT = {
  helvetica: 'Arial, Helvetica, sans-serif',
  times: '"Times New Roman", Times, serif',
  courier: '"Courier New", Courier, monospace',
};
const COLORS = ['#000000', '#E5322D', '#1d4ed8', '#16a34a', '#f59e0b', '#ffffff'];
const TOOLS = [
  { id: 'select', label: 'Select', icon: MousePointer2 },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'cover', label: 'Cover', icon: Eraser },
  { id: 'rect', label: 'Rectangle', icon: Square },
  { id: 'ellipse', label: 'Ellipse', icon: Circle },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'draw', label: 'Draw', icon: Pen },
  { id: 'image', label: 'Image', icon: ImageIcon },
];
const DEFAULT_STYLE = {
  fontFamily: 'helvetica', fontSize: 14, bold: false, italic: false, color: '#000000',
  align: 'left', opacity: 1, stroke: '#E5322D', fill: 'none', strokeW: 2,
};
const LABEL = { rect: 'Rectangle', ellipse: 'Ellipse', line: 'Line', draw: 'Drawing', image: 'Image', cover: 'Cover' };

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

export default function Editor() {
  const [file, setFile] = useState(null);
  const [doc, setDoc] = useState(null);
  const [sizes, setSizes] = useState({});
  const [texts, setTexts] = useState({});
  const [objs, setObjs] = useState([]);
  const [sel, setSel] = useState(null);
  const [editId, setEditId] = useState(null);
  const [tool, setTool] = useState('select');
  const [scale, setScale] = useState(1.2);
  const [curPage, setCurPage] = useState(1);
  const [style, setStyle] = useState(DEFAULT_STYLE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const pageRefs = useRef({});
  const canvasRefs = useRef({});
  const thumbRefs = useRef({});
  const dragRef = useRef(null);
  const imgFiles = useRef({});
  const nid = useRef(1);
  const imgInput = useRef(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const newId = () => nid.current++;
  const addObj = (o) => setObjs((p) => [...p, o]);
  const selObj = objs.find((o) => o.id === sel) || null;
  const numPages = doc?.numPages || 0;

  // Render pages and extract PDF text (again when the zoom changes)
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    (async () => {
      const s = {};
      const t = {};
      for (let i = 1; i <= doc.numPages; i++) {
        if (!canvasRefs.current[i]) continue;
        s[i] = await renderPage(doc, i, canvasRefs.current[i], scale);
        t[i] = await getPageText(doc, i, scale);
      }
      if (!cancelled) { setSizes(s); setTexts(t); }
    })();
    return () => { cancelled = true; };
  }, [doc, scale]);

  // Left thumbnails
  useEffect(() => {
    if (!doc) return;
    (async () => {
      for (let i = 1; i <= doc.numPages; i++) {
        if (thumbRefs.current[i]) await renderPage(doc, i, thumbRefs.current[i], 0.18);
      }
    })();
  }, [doc]);

  // Global listeners for mouse drag, resize, and shape drawing
  useEffect(() => {
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const s = scaleRef.current;
      if (d.mode === 'create') {
        const r = pageRefs.current[d.page].getBoundingClientRect();
        const px = (e.clientX - r.left) / s;
        const py = (e.clientY - r.top) / s;
        setObjs((p) => p.map((o) => {
          if (o.id !== d.id) return o;
          if (o.type === 'draw') return { ...o, pts: [...o.pts, { x: px, y: py }] };
          return { ...o, w: px - d.sx, h: py - d.sy };
        }));
      } else if (d.mode === 'move') {
        const dx = (e.clientX - d.cx) / s;
        const dy = (e.clientY - d.cy) / s;
        setObjs((p) => p.map((o) => (o.id === d.id ? { ...o, x: d.ox + dx, y: d.oy + dy } : o)));
      } else if (d.mode === 'resize') {
        const dx = (e.clientX - d.cx) / s;
        const dy = (e.clientY - d.cy) / s;
        setObjs((p) => p.map((o) => (o.id === d.id ? { ...o, w: Math.max(10, d.ow + dx), h: Math.max(10, d.oh + dy) } : o)));
      }
    };

    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      if (!d || d.mode !== 'create') return;
      setObjs((p) => p.flatMap((o) => {
        if (o.id !== d.id) return [o];
        if (o.type === 'draw') return o.pts.length > 1 ? [o] : [];
        if (o.type === 'line') return Math.hypot(o.w, o.h) > 3 ? [o] : [];
        const x = Math.min(o.x, o.x + o.w);
        const y = Math.min(o.y, o.y + o.h);
        const w = Math.abs(o.w);
        const h = Math.abs(o.h);
        return w > 3 && h > 3 ? [{ ...o, x, y, w, h }] : [];
      }));
      if (d.tool !== 'draw') setTool('select');
    };

    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  // Keyboard: Delete removes the selection, Escape clears it
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') { setSel(null); setEditId(null); setTool('select'); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !editId) {
        setObjs((p) => p.filter((o) => o.id !== sel));
        setSel(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel, editId]);

  const pickFile = async (f) => {
    if (!f) return;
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
      setError('');
      setCurPage(1);
      imgFiles.current = {};
    } catch {
      setError('This PDF could not be opened');
    }
  };

  const scrollToPage = (no) => {
    setCurPage(no);
    pageRefs.current[no]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Mouse down on the page: create a new object or clear the selection
  const onPageDown = (e, no) => {
    if (!sizes[no]) return;
    setCurPage(no);
    if (tool === 'select') { setSel(null); setEditId(null); return; }
    if (tool === 'image') return;

    const r = pageRefs.current[no].getBoundingClientRect();
    const px = (e.clientX - r.left) / scale;
    const py = (e.clientY - r.top) / scale;
    const id = newId();

    if (tool === 'text') {
      addObj({ ...style, id, type: 'text', page: no, x: px, y: py, w: Math.max(60, style.fontSize * 6), h: textHeight('', style.fontSize), text: '' });
      setSel(id);
      setEditId(id);
      setTool('select');
      return;
    }

    addObj({
      ...style, id, type: tool, page: no, x: px, y: py, w: 0, h: 0,
      pts: tool === 'draw' ? [{ x: px, y: py }] : undefined,
    });
    setSel(id);
    dragRef.current = { mode: 'create', id, page: no, sx: px, sy: py, tool };
  };

  // Clicking existing PDF text turns it into an editable object
  const editOrig = (e, it) => {
    e.stopPropagation();
    e.preventDefault();
    if (editId) return;
    const x = it.left / scale;
    const y = it.top / scale;
    const fs = it.fontSize;
    const id = newId();
    addObj({
      ...DEFAULT_STYLE, fontSize: fs, color: '#000000', fontFamily: 'helvetica', bold: false, italic: false,
      id, type: 'text', page: it.page, x, y, w: it.pdfWidth, h: fs * LH, text: it.str,
      origRef: it.id, origText: it.str, origX: x, origY: y,
      cover: { x: x - 0.5, y: y - 0.3, w: it.pdfWidth + 1, h: fs * 1.1 + 0.6 },
    });
    setSel(id);
    setEditId(id);
  };

  const startMove = (e, o) => {
    e.stopPropagation();
    e.preventDefault();
    if (editId === o.id) return;
    setSel(o.id);
    dragRef.current = { mode: 'move', id: o.id, cx: e.clientX, cy: e.clientY, ox: o.x, oy: o.y };
  };

  const startResize = (e, o) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = { mode: 'resize', id: o.id, cx: e.clientX, cy: e.clientY, ow: o.w, oh: o.h };
  };

  const commitText = (o, val) => {
    setEditId(null);
    if (o.origRef && val === o.origText && o.x === o.origX && o.y === o.origY) {
      setObjs((p) => p.filter((x) => x.id !== o.id));
      setSel(null);
      return;
    }
    if (!val.trim() && !o.origRef) {
      setObjs((p) => p.filter((x) => x.id !== o.id));
      setSel(null);
      return;
    }
    setObjs((p) => p.map((x) => (x.id === o.id ? { ...x, text: val, h: textHeight(val, x.fontSize) } : x)));
  };

  // Properties panel: update the selected object and the default
  const setProp = (p) => {
    setStyle((s) => ({ ...s, ...p }));
    if (!selObj) return;
    const next = { ...p };
    if (selObj.type === 'text') next.h = textHeight(selObj.text, p.fontSize ?? selObj.fontSize);
    setObjs((prev) => prev.map((o) => (o.id === sel ? { ...o, ...next } : o)));
  };

  const removeObj = (id) => {
    setObjs((p) => p.filter((o) => o.id !== id));
    if (sel === id) setSel(null);
  };

  // Layer order: move objects up or down within the same page
  const shiftLayer = (id, dir) => setObjs((prev) => {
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

  const onImagePick = (e) => {
    const f = e.target.files[0];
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
      addObj({ ...style, id, type: 'image', page: pg, x: (sz.width - w) / 2, y: (sz.height - h) / 2, w, h, src, opacity: 1 });
      setSel(id);
      setTool('select');
    };
    img.src = src;
  };

  const save = async () => {
    if (!file) return setError('Please upload a PDF first');
    const list = objs.filter((o) => o.type !== 'image' || imgFiles.current[o.id]);
    if (!list.length) return setError('Please add or edit something first');

    setBusy(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const ops = list.map(({ id, src, origRef, origText, origX, origY, ...rest }) => {
        if (rest.type === 'image') form.append(`img${id}`, imgFiles.current[id]);
        return { ...rest, imgField: rest.type === 'image' ? `img${id}` : undefined };
      });
      form.append('ops', JSON.stringify(ops));
      const { data } = await api.post('/editor/apply', form);
      setResult(data);
    } catch (e) {
      setError(e.response?.data?.error || 'Save failed. Is the backend running?');
    } finally {
      setBusy(false);
    }
  };

  // Render one box (text, shape, or image)
  const renderBox = (o) => {
    const L = o.x * scale;
    const T = o.y * scale;
    const W = o.w * scale;
    const H = o.h * scale;
    const isSel = sel === o.id;
    const base = {
      position: 'absolute', left: L, top: T, width: W, height: H,
      opacity: o.opacity ?? 1, boxSizing: 'border-box', zIndex: 10,
    };
    const handle = isSel && editId !== o.id ? (
      <>
        <div className="absolute inset-0 pointer-events-none outline outline-1 outline-dashed outline-blue-500" />
        <div onMouseDown={(e) => startResize(e, o)}
          className="absolute -right-1.5 -bottom-1.5 w-3 h-3 bg-blue-500 border border-white cursor-nwse-resize" />
      </>
    ) : null;

    if (o.type === 'text') {
      if (editId === o.id) {
        return (
          <textarea key={o.id} autoFocus defaultValue={o.text} wrap="off"
            onMouseDown={(e) => e.stopPropagation()}
            onBlur={(e) => commitText(o, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); } }}
            style={{
              ...base, width: Math.max(W, 120), height: Math.max(H, o.fontSize * scale * LH) + 4,
              ...textStyle(o, scale), padding: 0, margin: 0, border: '1px solid #3b82f6',
              outline: 'none', resize: 'none', overflow: 'hidden', background: '#fff',
            }} />
        );
      }
      return (
        <div key={o.id}
          onMouseDown={(e) => startMove(e, o)}
          onDoubleClick={(e) => { e.stopPropagation(); setSel(o.id); setEditId(o.id); }}
          style={{
            ...base, ...textStyle(o, scale), padding: 0, cursor: 'move',
            background: o.cover ? '#fff' : 'transparent',
          }}>
          {o.text}
          {handle}
        </div>
      );
    }

    const fill = o.type === 'cover' ? '#ffffff' : o.fill && o.fill !== 'none' ? o.fill : 'transparent';
    const border = o.type === 'image'
      ? 'none'
      : o.type === 'cover'
        ? '1px dashed #9ca3af'
        : o.stroke && o.stroke !== 'none'
          ? `${Math.max(1, o.strokeW) * scale}px solid ${o.stroke}`
          : 'none';

    return (
      <div key={o.id} onMouseDown={(e) => startMove(e, o)}
        style={{ ...base, background: o.type === 'image' ? 'transparent' : fill, border, borderRadius: o.type === 'ellipse' ? '50%' : 0, cursor: 'move' }}>
        {o.type === 'image' && <img src={o.src} alt="" draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />}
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

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-[#e9ebef] text-sm">
      {/* Left: page thumbnails */}
      <aside className="hidden md:flex w-36 flex-col bg-white border-r overflow-y-auto p-3 gap-3">
        {!doc && <p className="text-xs text-gray-400 text-center mt-4">Thumbnails yahan dikhenge</p>}
        {Array.from({ length: numPages }, (_, i) => i + 1).map((no) => (
          <button key={no} onClick={() => scrollToPage(no)}
            className={`p-1 rounded border-2 ${curPage === no ? 'border-ilred' : 'border-transparent hover:border-gray-300'}`}>
            <canvas ref={(el) => (thumbRefs.current[no] = el)} className="w-full block bg-white" />
            <span className="block text-center text-xs text-gray-500 mt-1">{no}</span>
          </button>
        ))}
      </aside>

      {/* Center */}
      <section className="flex-1 flex flex-col min-w-0">
        {/* Top toolbar */}
        <div className="bg-white border-b px-3 py-2 space-y-2">
          <div className="flex flex-wrap items-center gap-1">
            {TOOLS.map(({ id, label, icon: Icon }) => (
              <button key={id} title={label}
                onClick={() => (id === 'image' ? imgInput.current?.click() : setTool(id))}
                disabled={!doc}
                className={`flex flex-col items-center px-3 py-1 rounded min-w-[60px] text-xs disabled:opacity-40 ${tool === id ? 'bg-red-50 text-ilred' : 'text-gray-600 hover:bg-gray-100'}`}>
                <Icon size={18} />
                {label}
              </button>
            ))}
            <input ref={imgInput} type="file" accept="image/png,image/jpeg" hidden onChange={onImagePick} />
          </div>

          {doc && (
            <div className="flex flex-wrap items-center gap-3 border-t pt-2">
              {showText && (
                <>
                  <select value={P.fontFamily} onChange={(e) => setProp({ fontFamily: e.target.value })} className="border rounded px-2 py-1">
                    <option value="helvetica">Arial / Helvetica</option>
                    <option value="times">Times New Roman</option>
                    <option value="courier">Courier New</option>
                  </select>
                  <input type="number" min={6} max={144} value={P.fontSize}
                    onChange={(e) => setProp({ fontSize: Number(e.target.value) || 12 })}
                    className="w-16 border rounded px-2 py-1" />
                  <button onClick={() => setProp({ bold: !P.bold })} className={`p-1.5 rounded border ${P.bold ? 'bg-red-50 border-ilred text-ilred' : ''}`}><Bold size={16} /></button>
                  <button onClick={() => setProp({ italic: !P.italic })} className={`p-1.5 rounded border ${P.italic ? 'bg-red-50 border-ilred text-ilred' : ''}`}><Italic size={16} /></button>
                  {[['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]].map(([a, Icon]) => (
                    <button key={a} onClick={() => setProp({ align: a })} className={`p-1.5 rounded border ${P.align === a ? 'bg-red-50 border-ilred text-ilred' : ''}`}><Icon size={16} /></button>
                  ))}
                </>
              )}

              {showShape && (
                <>
                  <select value={P.fill} onChange={(e) => setProp({ fill: e.target.value })} className="border rounded px-2 py-1">
                    <option value="none">No fill</option>
                    <option value="#ffffff">White fill</option>
                    <option value="#fde68a">Yellow fill</option>
                    <option value="#bfdbfe">Blue fill</option>
                  </select>
                  <label className="flex items-center gap-1 text-xs">Border
                    <input type="number" min={1} max={20} value={P.strokeW}
                      onChange={(e) => setProp({ strokeW: Number(e.target.value) || 1 })}
                      className="w-14 border rounded px-2 py-1" />
                  </label>
                </>
              )}

              {(showText || showShape) && (
                <div className="flex items-center gap-1">
                  {COLORS.map((c) => (
                    <button key={c} onClick={() => setProp({ [colorKey]: c })} style={{ background: c }}
                      className={`w-6 h-6 rounded-full border ${P[colorKey] === c ? 'ring-2 ring-gray-700' : 'border-gray-300'}`} />
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs">Opacity
                <input type="range" min={0.1} max={1} step={0.05} value={P.opacity}
                  onChange={(e) => setProp({ opacity: Number(e.target.value) })} />
              </label>

              <button onClick={() => setSel(null) || setObjs((p) => p.filter((o) => o.id !== sel))} disabled={!selObj}
                className="ml-auto flex items-center gap-1 border px-3 py-1.5 rounded text-xs hover:bg-gray-50 disabled:opacity-40">
                <Trash2 size={14} /> Delete
              </button>
            </div>
          )}
        </div>

        {/* Pages */}
        <div className="flex-1 overflow-auto">
          {!doc ? (
            <label className="mx-auto mt-20 block w-full max-w-md bg-white rounded-2xl shadow p-12 text-center border-2 border-dashed border-ilred cursor-pointer hover:bg-red-50">
              <Upload className="mx-auto text-ilred mb-3" size={40} />
              <p className="font-semibold">Select PDF file</p>
              <input type="file" accept="application/pdf" hidden onChange={(e) => pickFile(e.target.files[0])} />
            </label>
          ) : (
            <div className="flex flex-col items-center gap-8 p-8">
              {Array.from({ length: numPages }, (_, i) => i + 1).map((no) => {
                const sz = sizes[no];
                const W = sz ? sz.width * scale : 0;
                const H = sz ? sz.height * scale : 0;
                const pageObjs = objs.filter((o) => o.page === no);
                return (
                  <div key={no} ref={(el) => (pageRefs.current[no] = el)}
                    onMouseDown={(e) => onPageDown(e, no)}
                    className="relative bg-white shadow-lg select-none"
                    style={{ cursor: tool === 'select' ? 'default' : 'crosshair' }}>
                    <canvas ref={(el) => (canvasRefs.current[no] = el)} className="block" />

                    {tool === 'select' && (texts[no] || [])
                      .filter((it) => !objs.some((o) => o.origRef === it.id))
                      .map((it) => (
                        <div key={it.id} title="Click to edit"
                          onMouseDown={(e) => editOrig(e, it)}
                          className="absolute cursor-text hover:outline hover:outline-1 hover:outline-blue-500 hover:bg-blue-100/30"
                          style={{ left: it.left, top: it.top, width: it.width, height: it.height }} />
                      ))}

                    <svg style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'visible', pointerEvents: 'none' }}>
                      {pageObjs.filter((o) => o.type === 'line').map((o) => (
                        <line key={o.id}
                          x1={o.x * scale} y1={o.y * scale}
                          x2={(o.x + o.w) * scale} y2={(o.y + o.h) * scale}
                          stroke={o.stroke} strokeWidth={o.strokeW * scale} strokeLinecap="round"
                          opacity={o.opacity} style={{ pointerEvents: 'stroke', cursor: 'move' }}
                          onMouseDown={(e) => startMove(e, o)} />
                      ))}
                      {pageObjs.filter((o) => o.type === 'draw').map((o) => (
                        <polyline key={o.id}
                          points={o.pts.map((p) => `${p.x * scale},${p.y * scale}`).join(' ')}
                          fill="none" stroke={o.stroke} strokeWidth={o.strokeW * scale}
                          strokeLinecap="round" strokeLinejoin="round" opacity={o.opacity}
                          style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                          onMouseDown={(e) => { e.stopPropagation(); setSel(o.id); }} />
                      ))}
                    </svg>

                    {pageObjs.filter((o) => o.type !== 'line' && o.type !== 'draw').map((o) => renderBox(o))}

                    <div className="absolute -bottom-6 left-0 text-xs text-gray-500">Page {no}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom bar */}
        {doc && (
          <div className="flex items-center justify-center gap-3 bg-white border-t py-2">
            <button onClick={() => scrollToPage(Math.max(1, curPage - 1))} className="p-2 hover:bg-gray-100 rounded"><ChevronLeft size={18} /></button>
            <span className="text-sm">{curPage} / {numPages}</span>
            <button onClick={() => scrollToPage(Math.min(numPages, curPage + 1))} className="p-2 hover:bg-gray-100 rounded"><ChevronRight size={18} /></button>
            <span className="mx-3 w-px h-5 bg-gray-300" />
            <button onClick={() => setScale((s) => Math.max(0.4, +(s - 0.2).toFixed(2)))} className="p-2 hover:bg-gray-100 rounded"><ZoomOut size={18} /></button>
            <span className="text-sm w-14 text-center">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale((s) => Math.min(3, +(s + 0.2).toFixed(2)))} className="p-2 hover:bg-gray-100 rounded"><ZoomIn size={18} /></button>
          </div>
        )}
      </section>

      {/* Right: layers + save */}
      <aside className="hidden lg:flex w-72 flex-col bg-white border-l">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-bold text-lg">Edit PDF</h2>
          {file && <button onClick={() => { setFile(null); setDoc(null); setObjs([]); }} className="text-gray-400 hover:text-ilred"><X size={18} /></button>}
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          <p className="text-xs uppercase text-gray-400 mb-2">Page {curPage} - layers</p>
          {pageList.length === 0 && <p className="text-xs text-gray-500">No items yet. Choose a tool above and start working on the page.</p>}
          <ul className="space-y-1">
            {[...pageList].reverse().map((o) => (
              <li key={o.id}
                onClick={() => setSel(o.id)}
                className={`flex items-center gap-2 p-2 rounded border cursor-pointer ${sel === o.id ? 'border-ilred bg-red-50' : 'hover:bg-gray-50'}`}>
                <div className="flex flex-col">
                  <button onClick={(e) => { e.stopPropagation(); shiftLayer(o.id, 1); }} className="hover:text-ilred"><ChevronUp size={14} /></button>
                  <button onClick={(e) => { e.stopPropagation(); shiftLayer(o.id, -1); }} className="hover:text-ilred"><ChevronDown size={14} /></button>
                </div>
                <span className="flex-1 truncate">
                  {o.type === 'text' ? (o.text.slice(0, 22) || 'Text') : LABEL[o.type]}
                </span>
                <button onClick={(e) => { e.stopPropagation(); removeObj(o.id); }} className="text-gray-400 hover:text-ilred"><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>

          {objs.length > 0 && (
            <button onClick={() => { setObjs([]); setSel(null); setEditId(null); }}
              className="mt-4 text-xs text-ilred underline">Clear all</button>
          )}

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          {result && (
            <a href={BACKEND + result.url} download
              className="mt-4 flex items-center justify-center gap-2 bg-green-500 text-white font-semibold py-2 rounded-lg hover:bg-green-600">
              <Download size={16} /> Download edited PDF
            </a>
          )}
        </div>

        <div className="p-4 border-t">
          <button onClick={save} disabled={busy || !file}
            className="w-full bg-ilred text-white font-bold py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2">
            {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />}
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </aside>
    </div>
  );
}