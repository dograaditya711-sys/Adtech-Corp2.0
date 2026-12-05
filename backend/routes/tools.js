const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PDFDocument, StandardFonts, rgb, degrees } = require('pdf-lib');
const { optionalAuth } = require('../middleware/auth');
const { queries } = require('../database');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');
const downloadDir = path.join(__dirname, '..', 'downloads');
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(downloadDir, { recursive: true });

const upload = multer({ dest: uploadDir, limits: { fileSize: 50 * 1024 * 1024 } });

const saveOutput = (buffer, ext) => {
  const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  fs.writeFileSync(path.join(downloadDir, name), buffer);
  return { name, url: `/downloads/${name}` };
};
const removeFiles = (req) => {
  const files = [...(req.files || []), ...(req.file ? [req.file] : [])];
  files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));
};
const log = (req, name, tool) => { if (req.user?.id) queries.addHistory.run(req.user.id, name, tool); };

// "1-3,5" -> [0,1,2,4] (zero-based, valid pages only)
function parsePages(str, total) {
  const set = new Set();
  String(str || '').split(',').forEach((part) => {
    const [a, b] = part.trim().split('-').map((n) => parseInt(n, 10));
    if (!a) return;
    for (let i = a; i <= (b || a); i++) if (i >= 1 && i <= total) set.add(i - 1);
  });
  return [...set].sort((x, y) => x - y);
}

// Wraps a handler: runs it, cleans uploaded temp files, returns 500 on error
const route = (tool, handler) => async (req, res) => {
  try {
    await handler(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: `${tool} fail: ${err.message}` });
  } finally {
    removeFiles(req);
  }
};
const read = (f) => fs.readFileSync(f.path);
const needFile = (req, res) => {
  if (!req.file) { res.status(400).json({ error: 'PDF file bhejo' }); return false; }
  return true;
};

// POST /api/tools/rotate  (file, degrees: 90|180|270, pages optional)
router.post('/rotate', optionalAuth, upload.single('file'), route('Rotate', async (req, res) => {
  if (!needFile(req, res)) return;
  const pdf = await PDFDocument.load(read(req.file));
  const angle = Number(req.body.degrees) || 90;
  const pages = pdf.getPages();
  const targets = req.body.pages ? parsePages(req.body.pages, pages.length) : pages.map((_, i) => i);
  targets.forEach((i) => pages[i].setRotation(degrees((pages[i].getRotation().angle + angle) % 360)));
  const out = saveOutput(Buffer.from(await pdf.save()), 'pdf');
  log(req, req.file.originalname, 'rotate');
  res.json({ message: 'Rotation completed', ...out });
}));

// POST /api/tools/extract  (file, pages e.g. "1-3,6") -> new PDF with only those pages
router.post('/extract', optionalAuth, upload.single('file'), route('Extract', async (req, res) => {
  if (!needFile(req, res)) return;
  const src = await PDFDocument.load(read(req.file));
  const idx = parsePages(req.body.pages, src.getPageCount());
  if (!idx.length) return res.status(400).json({ error: 'Enter a valid page range, for example 1-3,5' });
  const out = await PDFDocument.create();
  (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
  const saved = saveOutput(Buffer.from(await out.save()), 'pdf');
  log(req, req.file.originalname, 'extract');
  res.json({ message: `${idx.length} page(s) extract ho gaye`, ...saved });
}));

// POST /api/tools/delete  (file, pages to remove)
router.post('/delete', optionalAuth, upload.single('file'), route('Delete', async (req, res) => {
  if (!needFile(req, res)) return;
  const src = await PDFDocument.load(read(req.file));
  const remove = new Set(parsePages(req.body.pages, src.getPageCount()));
  const keep = src.getPageIndices().filter((i) => !remove.has(i));
  if (!keep.length) return res.status(400).json({ error: 'You cannot delete all pages' });
  const out = await PDFDocument.create();
  (await out.copyPages(src, keep)).forEach((p) => out.addPage(p));
  const saved = saveOutput(Buffer.from(await out.save()), 'pdf');
  log(req, req.file.originalname, 'delete');
  res.json({ message: `${remove.size} page(s) delete ho gaye`, ...saved });
}));

// POST /api/tools/watermark  (file, text, opacity 0-1)
router.post('/watermark', optionalAuth, upload.single('file'), route('Watermark', async (req, res) => {
  if (!needFile(req, res)) return;
  const text = req.body.text || 'Adtech Corp';
  const opacity = Math.min(Math.max(Number(req.body.opacity) || 0.25, 0.05), 1);
  const pdf = await PDFDocument.load(read(req.file));
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.min(width, height) / 9;
    const tw = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: width / 2 - tw / 2, y: height / 2 - size / 2, size, font,
      color: rgb(0.9, 0.2, 0.18), opacity, rotate: degrees(45),
    });
  }
  const out = saveOutput(Buffer.from(await pdf.save()), 'pdf');
  log(req, req.file.originalname, 'watermark');
  res.json({ message: 'Watermark laga diya', ...out });
}));

// POST /api/tools/page-numbers  (file)
router.post('/page-numbers', optionalAuth, upload.single('file'), route('Page numbers', async (req, res) => {
  if (!needFile(req, res)) return;
  const pdf = await PDFDocument.load(read(req.file));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  pages.forEach((page, i) => {
    const { width } = page.getSize();
    const label = `${i + 1} / ${pages.length}`;
    const size = 11;
    page.drawText(label, { x: width / 2 - font.widthOfTextAtSize(label, size) / 2, y: 18, size, font, color: rgb(0.3, 0.3, 0.3) });
  });
  const out = saveOutput(Buffer.from(await pdf.save()), 'pdf');
  log(req, req.file.originalname, 'page-numbers');
  res.json({ message: 'Page numbers add ho gaye', ...out });
}));

// POST /api/tools/compress  (file) - removes unused structure and uses object streams
router.post('/compress', optionalAuth, upload.single('file'), route('Compress', async (req, res) => {
  if (!needFile(req, res)) return;
  const original = read(req.file);
  const pdf = await PDFDocument.load(original, { updateMetadata: false });
  const compressed = Buffer.from(await pdf.save({ useObjectStreams: true }));
  const best = compressed.length < original.length ? compressed : original;
  const out = saveOutput(best, 'pdf');
  const saved = Math.max(0, Math.round((1 - best.length / original.length) * 100));
  log(req, req.file.originalname, 'compress');
  res.json({
    message: saved ? `Size reduced by ${saved}%` : 'File was already optimized',
    originalKB: Math.round(original.length / 1024), newKB: Math.round(best.length / 1024), ...out,
  });
}));

// POST /api/tools/jpg-to-pdf  (files: images, one page per image)
router.post('/jpg-to-pdf', optionalAuth, upload.array('files', 30), route('JPG to PDF', async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'Images bhejo (JPG/PNG)' });
  const pdf = await PDFDocument.create();
  for (const f of req.files) {
    const bytes = read(f);
    const isPng = f.mimetype === 'image/png';
    const isJpg = f.mimetype === 'image/jpeg' || f.mimetype === 'image/jpg';
    if (!isPng && !isJpg) return res.status(400).json({ error: 'Only JPG or PNG files are allowed' });
    const img = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const page = pdf.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
  }
  const out = saveOutput(Buffer.from(await pdf.save()), 'pdf');
  log(req, 'images.pdf', 'jpg-to-pdf');
  res.json({ message: `PDF created from ${req.files.length} image(s)`, ...out });
}));

module.exports = router;
