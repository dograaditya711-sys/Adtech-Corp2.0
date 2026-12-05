import { useEffect, useRef, useState } from 'react';
import { Upload, Download, Loader2, X, Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { BACKEND } from '../lib/api';
import { loadPdf, renderPage } from '../lib/pdf';

export default function Split() {
  const [file, setFile] = useState(null);
  const [doc, setDoc] = useState(null);
  const [total, setTotal] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  const [ranges, setRanges] = useState([]);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    if (doc && canvasRef.current) renderPage(doc, previewPage, canvasRef.current, 0.9);
  }, [doc, previewPage]);

  const pickFile = async (f) => {
    if (!f) return;
    try {
      const d = await loadPdf(f);
      setFile(f);
      setDoc(d);
      setTotal(d.numPages);
      setPreviewPage(1);
      setRanges([{ from: 1, to: d.numPages }]);
      setResults([]);
      setError('');
    } catch {
      setError('This PDF could not be opened');
    }
  };

  const reset = () => {
    setFile(null);
    setDoc(null);
    setTotal(0);
    setRanges([]);
    setResults([]);
    setError('');
  };

  const updateRange = (i, key, val) =>
    setRanges(ranges.map((r, j) => (j === i ? { ...r, [key]: Number(val) } : r)));

  const addRange = () => setRanges([...ranges, { from: 1, to: total }]);
  const removeRange = (i) => setRanges(ranges.filter((_, j) => j !== i));

  const valid = ranges.length > 0 && ranges.every((r) => r.from >= 1 && r.to <= total && r.from <= r.to);

  const split = async () => {
    if (!valid) return setError(`Each range must be between 1 and ${total}, and "from" must be less than "to"`);
    setBusy(true);
    setError('');
    setResults([]);
    try {
      const out = await Promise.all(
        ranges.map(async (r) => {
          const form = new FormData();
          form.append('file', file);
          form.append('pages', `${r.from}-${r.to}`);
          const { data } = await api.post('/tools/extract', form);
          return { ...r, url: BACKEND + data.url };
        })
      );
      setResults(out);
    } catch (e) {
      setError(e.response?.data?.error || 'Split failed. Is the backend running?');
    } finally {
      setBusy(false);
    }
  };

  const inputClass = 'w-20 border rounded-lg p-2 text-center focus:outline-none focus:ring-2 focus:ring-ilred';

  if (!file) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-ilgray flex items-start justify-center p-6">
        <label className="w-full max-w-xl mt-16 block bg-white rounded-2xl shadow p-12 text-center border-2 border-dashed border-ilred cursor-pointer hover:bg-red-50">
          <Upload className="mx-auto text-ilred mb-3" size={44} />
          <p className="text-2xl font-bold">Split PDF</p>
          <p className="text-gray-600 mt-2">Select file</p>
          <input type="file" accept="application/pdf" hidden onChange={(e) => pickFile(e.target.files[0])} />
        </label>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-ilgray flex flex-col lg:flex-row gap-6 p-6">
      {/* Preview */}
      <section className="flex-1 flex flex-col items-center">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => setPreviewPage((p) => Math.max(1, p - 1))} className="p-2 bg-white rounded shadow hover:bg-gray-100">
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-semibold">Page {previewPage} / {total}</span>
          <button onClick={() => setPreviewPage((p) => Math.min(total, p + 1))} className="p-2 bg-white rounded shadow hover:bg-gray-100">
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="bg-white shadow-lg rounded-lg p-2">
          <canvas ref={canvasRef} className="max-w-full h-auto" />
        </div>
      </section>

      {/* Ranges panel */}
      <aside className="w-full lg:w-96 bg-white rounded-2xl shadow p-6 h-fit">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Split PDF</h1>
          <button onClick={reset} className="text-gray-400 hover:text-ilred" title="Remove file"><X size={20} /></button>
        </div>
        <p className="text-sm text-gray-600 mb-4 truncate">{file.name}</p>

        <p className="text-sm font-semibold mb-2">Range mode: Custom</p>
        <div className="space-y-3">
          {ranges.map((r, i) => (
            <div key={i} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
              <span className="text-sm font-semibold w-16">Range {i + 1}</span>
              <label className="text-xs text-gray-500">from
                <input type="number" min={1} max={total} value={r.from} onChange={(e) => updateRange(i, 'from', e.target.value)} className={`${inputClass} ml-1`} />
              </label>
              <label className="text-xs text-gray-500">to
                <input type="number" min={1} max={total} value={r.to} onChange={(e) => updateRange(i, 'to', e.target.value)} className={`${inputClass} ml-1`} />
              </label>
              {ranges.length > 1 && (
                <button onClick={() => removeRange(i)} className="ml-auto text-gray-400 hover:text-ilred"><Trash2 size={16} /></button>
              )}
            </div>
          ))}
        </div>

        <button onClick={addRange} className="mt-3 w-full flex items-center justify-center gap-2 border-2 border-ilred text-ilred font-semibold py-2 rounded-lg hover:bg-red-50">
          <Plus size={16} /> Add Range
        </button>

        <button onClick={split} disabled={busy}
          className="mt-6 w-full bg-ilred text-white font-bold py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2">
          {busy && <Loader2 className="animate-spin" size={18} />}
          {busy ? 'Splitting...' : 'Split PDF'}
        </button>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        {results.length > 0 && (
          <div className="mt-6 space-y-2">
            {results.map((r, i) => (
              <a key={i} href={r.url} download
                className="flex items-center justify-center gap-2 bg-green-500 text-white font-semibold py-2.5 rounded-lg hover:bg-green-600">
                <Download size={16} /> Range {i + 1} (pages {r.from}-{r.to}) download
              </a>
            ))}
          </div>
        )}
      </aside>
    </main>
  );
}