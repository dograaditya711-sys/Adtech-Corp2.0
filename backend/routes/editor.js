const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PDFDocument, StandardFonts, rgb, LineCapStyle } = require('pdf-lib');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads');
const downloadDir = path.join(__dirname, '..', 'downloads');
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(downloadDir, { recursive: true });

const upload = multer({ dest: uploadDir, limits: { fileSize: 50 * 1024 * 1024, files: 80 } });

const FONT_SETS = {
  helvetica: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'],
  times: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'],
  courier: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'],
};
const VARIANTS = ['', 'B', 'I', 'BI'];

const toRgb = (h) => {
  const n = parseInt(String(h || '#000000').replace('#', ''), 16) || 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const colorOrNone = (h) => (!h || h === 'none' ? undefined : toRgb(h));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp01 = (v) => Math.min(1, Math.max(0, num(v, 1)));

async function embedFonts(pdf) {
  const fonts = {};
  for (const fam of Object.keys(FONT_SETS)) {
    for (let i = 0; i < 4; i++) {
      fonts[fam + VARIANTS[i]] = await pdf.embedFont(StandardFonts[FONT_SETS[fam][i]]);
    }
  }
  return fonts;
}

// POST /api/editor/apply
// field "file" = PDF, field "ops" = JSON array, field "img<id>" = image files
router.post('/apply', optionalAuth, upload.any(), async (req, res) => {
  const files = req.files || [];
  try {
    const pdfFile = files.find((f) => f.fieldname === 'file');
    if (!pdfFile) return res.status(400).json({ error: 'PDF file bhejo' });

    let ops;
    try {
      ops = JSON.parse(req.body.ops || '[]');
    } catch {
      return res.status(400).json({ error: 'The edits format is invalid' });
    }

    const pdf = await PDFDocument.load(fs.readFileSync(pdfFile.path));
    const fonts = await embedFonts(pdf);
    const pages = pdf.getPages();

    for (const op of ops) {
      const page = pages[num(op.page, 1) - 1];
      if (!page) continue;

      const H = page.getSize().height;
      const x = num(op.x);
      const y = num(op.y);
      const w = num(op.w);
      const h = num(op.h);
      const opacity = clamp01(op.opacity);
      const strokeW = num(op.strokeW, 1);

      try {
        // Cover old text or any area with white
        if (op.cover) {
          page.drawRectangle({
            x: num(op.cover.x),
            y: H - num(op.cover.y) - num(op.cover.h),
            width: num(op.cover.w),
            height: num(op.cover.h),
            color: rgb(1, 1, 1),
          });
        }

        switch (op.type) {
          case 'text': {
            const font = fonts[(op.fontFamily || 'helvetica') + (op.bold ? 'B' : '') + (op.italic ? 'I' : '')] || fonts.helvetica;
            const size = num(op.fontSize, 12);
            String(op.text || '').split('\n').forEach((line, i) => {
              if (!line) return;
              const tw = font.widthOfTextAtSize(line, size);
              const boxW = w || tw;
              const dx = op.align === 'center' ? (boxW - tw) / 2 : op.align === 'right' ? boxW - tw : 0;
              page.drawText(line, {
                x: x + dx,
                y: H - (y + size * 0.8 + i * size * 1.2),
                size,
                font,
                color: toRgb(op.color),
                opacity,
              });
            });
            break;
          }
          case 'cover':
            page.drawRectangle({ x, y: H - y - h, width: w, height: h, color: rgb(1, 1, 1) });
            break;
          case 'rect':
            page.drawRectangle({
              x, y: H - y - h, width: w, height: h,
              color: colorOrNone(op.fill),
              borderColor: colorOrNone(op.stroke),
              borderWidth: strokeW,
              opacity: colorOrNone(op.fill) ? opacity : undefined,
              borderOpacity: opacity,
            });
            break;
          case 'ellipse':
            page.drawEllipse({
              x: x + w / 2, y: H - y - h / 2, xScale: w / 2, yScale: h / 2,
              color: colorOrNone(op.fill),
              borderColor: colorOrNone(op.stroke),
              borderWidth: strokeW,
              opacity: colorOrNone(op.fill) ? opacity : undefined,
              borderOpacity: opacity,
            });
            break;
          case 'line':
            page.drawLine({
              start: { x, y: H - y },
              end: { x: x + w, y: H - y - h },
              thickness: strokeW,
              color: toRgb(op.stroke),
              opacity,
              lineCap: LineCapStyle.Round,
            });
            break;
          case 'draw': {
            const pts = Array.isArray(op.pts) ? op.pts : [];
            for (let i = 1; i < pts.length; i++) {
              page.drawLine({
                start: { x: num(pts[i - 1].x), y: H - num(pts[i - 1].y) },
                end: { x: num(pts[i].x), y: H - num(pts[i].y) },
                thickness: strokeW,
                color: toRgb(op.stroke),
                opacity,
                lineCap: LineCapStyle.Round,
              });
            }
            break;
          }
          case 'image': {
            const f = files.find((file) => file.fieldname === op.imgField);
            if (!f) break;
            const bytes = fs.readFileSync(f.path);
            const img = f.mimetype === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
            page.drawImage(img, { x, y: H - y - h, width: w, height: h, opacity });
            break;
          }
        }
      } catch (err) {
        if (/WinAnsi|encod|character/i.test(err.message)) {
          return res.status(400).json({
            error: 'This character is not supported. Please use English (Latin) letters only.',
          });
        }
        throw err;
      }
    }

    const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}.pdf`;
    fs.writeFileSync(path.join(downloadDir, name), Buffer.from(await pdf.save()));
    res.json({ message: 'PDF saved successfully', name, url: `/downloads/${name}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: `Edit fail: ${err.message}` });
  } finally {
    files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));
  }
});

module.exports = router;