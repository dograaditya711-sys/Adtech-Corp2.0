import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export async function loadPdf(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  return pdfjsLib.getDocument({ data }).promise;
}

// Renders a page to canvas. Returns the size in PDF points.
export async function renderPage(doc, pageNo, canvas, scale = 1) {
  const page = await doc.getPage(pageNo);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale });
  canvas.width = vp.width;
  canvas.height = vp.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  return { width: base.width, height: base.height };
}

// All text items on the page, with their position in screen pixels and PDF points
export async function getPageText(doc, pageNo, scale = 1) {
  const page = await doc.getPage(pageNo);
  const vp = page.getViewport({ scale });
  const content = await page.getTextContent();
  const out = [];

  content.items.forEach((item, idx) => {
    if (!item.str || !item.str.trim()) return;
    const t = pdfjsLib.Util.transform(vp.transform, item.transform);
    const fs = Math.hypot(item.transform[2], item.transform[3]); // font size in points
    out.push({
      id: `${pageNo}-${idx}`,
      page: pageNo,
      str: item.str,
      pdfX: item.transform[4],
      pdfY: item.transform[5], // baseline (bottom-left origin)
      pdfWidth: item.width,
      fontSize: fs,
      left: t[4],
      top: t[5] - fs * scale * 0.8,
      width: Math.max(item.width * scale, 8),
      height: fs * scale,
    });
  });
  return out;
}