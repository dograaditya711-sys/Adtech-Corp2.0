const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const pdfParse = require('pdf-parse');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const { optionalAuth } = require('../middleware/auth');
const { queries } = require('../database');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');
const downloadDir = path.join(__dirname, '..', 'downloads');
[uploadDir, downloadDir].forEach((d) => fs.mkdirSync(d, { recursive: true }));

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    file.mimetype === 'application/pdf' ? cb(null, true) : cb(new Error('Only PDF files are allowed')),
});

const saveOutput = (buffer, ext) => {
  const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  fs.writeFileSync(path.join(downloadDir, name), buffer);
  return { name, url: `/downloads/${name}` };
};
const cleanup = (files) => files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));
const logHistory = (req, fileName, tool) => {
  if (req.user?.id) queries.addHistory.run(req.user.id, fileName, tool);
};
const fail = (res, msg, err) => {
  console.error(err);
  res.status(500).json({ error: `${msg}: ${err.message}` });
};

// POST /api/pdf/merge  (field: files, 2+ PDFs)
router.post('/merge', optionalAuth, upload.array('files', 20), async (req, res) => {
  try {
    if (!req.files || req.files.length < 2)
      return res.status(400).json({ error: 'Merge requires at least 2 PDFs' });
    const merged = await PDFDocument.create();
    for (const f of req.files) {
      const src = await PDFDocument.load(fs.readFileSync(f.path));
      const pages = await merged.copyPages(src, src.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }
    cleanup(req.files);
    const out = saveOutput(Buffer.from(await merged.save()), 'pdf');
    logHistory(req, 'merged.pdf', 'merge');
    res.json({ message: 'Merge completed', ...out });
  } catch (err) { cleanup(req.files || []); fail(res, 'Merge fail', err); }
});

// POST /api/pdf/split  (field: file) -> ZIP with one PDF per page
router.post('/split', optionalAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'PDF file bhejo' });
    const src = await PDFDocument.load(fs.readFileSync(req.file.path));
    const total = src.getPageCount();

    const zipName = `split-${Date.now()}.zip`;
    const output = fs.createWriteStream(path.join(downloadDir, zipName));
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(output);
    for (let i = 0; i < total; i++) {
      const single = await PDFDocument.create();
      const [page] = await single.copyPages(src, [i]);
      single.addPage(page);
      archive.append(Buffer.from(await single.save()), { name: `page-${i + 1}.pdf` });
    }
    await archive.finalize();
    output.on('close', () => {
      cleanup([req.file]);
      logHistory(req, req.file.originalname, 'split');
      res.json({ message: `${total} pages split ho gaye`, name: zipName, url: `/downloads/${zipName}` });
    });
  } catch (err) { cleanup(req.file ? [req.file] : []); fail(res, 'Split fail', err); }
});

// POST /api/pdf/edit  (field: file, text, page, x, y, size, color)
router.post('/edit', optionalAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'PDF file bhejo' });
    const { text = '', page = 1, x = 50, y = 50, size = 16, color = '#E5322D' } = req.body;
    const pdf = await PDFDocument.load(fs.readFileSync(req.file.path));
    cleanup([req.file]);

    const pages = pdf.getPages();
    const idx = Math.min(Math.max(Number(page) - 1, 0), pages.length - 1);
    const hex = color.replace('#', '');
    const c = rgb(...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
    if (text) {
      pages[idx].drawText(text, {
        x: Number(x), y: Number(y), size: Number(size),
        font: await pdf.embedFont(StandardFonts.Helvetica), color: c,
      });
    }
    const out = saveOutput(Buffer.from(await pdf.save()), 'pdf');
    logHistory(req, req.file.originalname, 'edit');
    res.json({ message: 'PDF edited successfully', ...out });
  } catch (err) { cleanup(req.file ? [req.file] : []); fail(res, 'Edit fail', err); }
});

// POST /api/pdf/convert-to-word  (PDF -> DOCX, text extraction)
router.post('/convert-to-word', optionalAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'PDF file bhejo' });
    const { text } = await pdfParse(fs.readFileSync(req.file.path));
    cleanup([req.file]);
    const paragraphs = text.split(/\n+/).filter(Boolean).map((line) => new Paragraph({ children: [new TextRun(line)] }));
    const buffer = await Packer.toBuffer(new Document({ sections: [{ children: paragraphs }] }));
    const out = saveOutput(buffer, 'docx');
    logHistory(req, req.file.originalname, 'pdf-to-word');
    res.json({ message: 'Word file ready', ...out });
  } catch (err) { cleanup(req.file ? [req.file] : []); fail(res, 'Convert fail', err); }
});

// POST /api/pdf/convert-to-excel  (PDF text lines -> CSV, opens in Excel)
router.post('/convert-to-excel', optionalAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'PDF file bhejo' });
    const { text } = await pdfParse(fs.readFileSync(req.file.path));
    cleanup([req.file]);
    const csv = text.split(/\n+/).filter(Boolean)
      .map((l) => `"${l.trim().replace(/"/g, '""')}"`).join('\n');
    const out = saveOutput(Buffer.from(csv, 'utf8'), 'csv');
    logHistory(req, req.file.originalname, 'pdf-to-excel');
    res.json({ message: 'Excel-compatible CSV ready', ...out });
  } catch (err) { cleanup(req.file ? [req.file] : []); fail(res, 'Convert fail', err); }
});

module.exports = router;
