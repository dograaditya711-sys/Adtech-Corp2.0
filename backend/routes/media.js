const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');
const ffprobePath = require('ffprobe-static').path;

const router = express.Router();
const DIR = path.join(__dirname, '..', 'media-tmp');
const OUT = path.join(__dirname, '..', 'downloads');
fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const MAX_AGE = 2 * 60 * 60 * 1000;
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const GRADE_FF = {
  warm: 'colorchannelmixer=rr=1.08:bb=0.92',
  cool: 'colorchannelmixer=rr=0.92:bb=1.08',
  vintage: 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131:0,eq=contrast=0.9:brightness=0.05',
  bw: 'hue=s=0',
  vivid: 'eq=saturation=1.6:contrast=1.1',
  fade: 'eq=contrast=0.85:brightness=0.1:saturation=0.8',
  drama: 'eq=contrast=1.35:saturation=1.2:brightness=-0.05',
  invert: 'negate',
};

const sources = new Map(); // id -> source info
const jobs = new Map();    // jobId -> job status

const storage = multer.diskStorage({
  destination: DIR,
  filename: (req, file, cb) =>
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 ** 3 } }); // 10 GB tak

const safeDel = (p) => {
  try { if (p && fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ }
};
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clampN = (v, a, b, d) => Math.min(b, Math.max(a, num(v, d)));

// Runs ffmpeg / ffprobe. onLine runs on every stderr chunk (for progress)
function run(bin, args, onLine) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { windowsHide: true });
    let err = '';
    p.stderr.on('data', (d) => {
      const s = d.toString();
      err = (err + s).slice(-4000);
      if (onLine) onLine(s);
    });
    p.on('error', reject);
    p.on('close', (code) => {
      if (code === 0) return resolve();
      const last = err.split(/\r?\n/).filter(Boolean).slice(-2).join(' ');
      reject(new Error(last || `ffmpeg exit code ${code}`));
    });
  });
}

// Extracts a percentage from "time=00:01:23.45"
function progressParser(total, cb) {
  return (line) => {
    if (!(total > 0)) return;
    const all = [...line.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
    if (!all.length) return;
    const m = all[all.length - 1];
    const t = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    cb(Math.max(0, Math.min(99, Math.round((t / total) * 100))));
  };
}

function probe(file) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffprobePath, [
      '-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', file,
    ], { windowsHide: true });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.on('error', () => reject(new Error('ffprobe not found')));
    p.on('close', (code) => {
      if (code !== 0) return reject(new Error('This file does not appear to be a video or audio file'));
      try {
        const j = JSON.parse(out);
        resolve({
          duration: Number(j.format?.duration) || 0,
          hasVideo: (j.streams || []).some((s) => s.codec_type === 'video'),
          hasAudio: (j.streams || []).some((s) => s.codec_type === 'audio'),
        });
      } catch {
        reject(new Error('Could not read file information'));
      }
    });
  });
}

const publicSource = (s) => ({
  id: s.id, name: s.name, duration: s.duration, hasAudio: s.hasAudio,
  proxyReady: s.proxyReady, proxyPct: s.proxyPct, proxyError: s.proxyError,
});

// Small 480p mp4 for preview (plays in any browser)
async function makeProxy(s) {
  const out = path.join(DIR, `${s.id}-proxy.mp4`);
  const args = ['-y', '-i', s.path, '-vf', 'scale=-2:480',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p'];
  if (s.hasAudio) args.push('-c:a', 'aac', '-b:a', '96k');
  else args.push('-an');
  args.push('-movflags', '+faststart', out);
  await run(ffmpegPath, args, progressParser(s.duration, (p) => { s.proxyPct = p; }));
  s.proxy = out;
  s.proxyPct = 100;
  s.proxyReady = true;
}

// ffmpeg filter graph for trim segments and effects
function buildGraph(segs, o, hasAudio) {
  const useA = hasAudio && !o.mute;
  const parts = [];

  segs.forEach(([s, e], i) => {
    parts.push(`[0:v]trim=start=${s}:end=${e},setpts=PTS-STARTPTS[v${i}]`);
    if (useA) parts.push(`[0:a]atrim=start=${s}:end=${e},asetpts=PTS-STARTPTS[a${i}]`);
  });

  const ins = segs.map((_, i) => `[v${i}]${useA ? `[a${i}]` : ''}`).join('');
  parts.push(useA
    ? `${ins}concat=n=${segs.length}:v=1:a=1[cv][ca]`
    : `${ins}concat=n=${segs.length}:v=1:a=0[cv]`);

  const vf = [];
  if (o.rot === 'cw') vf.push('transpose=1');
  if (o.rot === 'ccw') vf.push('transpose=2');
  if (o.rot === '180') vf.push('hflip', 'vflip');
  if (o.flipH) vf.push('hflip');
  if (o.flipV) vf.push('vflip');
  if (GRADE_FF[o.grade]) vf.push(GRADE_FF[o.grade]);
  if (o.adj.b !== 0 || o.adj.c !== 1 || o.adj.s !== 1) {
    vf.push(`eq=brightness=${o.adj.b}:contrast=${o.adj.c}:saturation=${o.adj.s}`);
  }
  if (o.speed !== 1) vf.push(`setpts=PTS/${o.speed}`);
  parts.push(`[cv]${vf.length ? vf.join(',') : 'null'}[outv]`);

  if (useA) parts.push(`[ca]${o.speed !== 1 ? `atempo=${o.speed}` : 'anull'}[outa]`);
  return { graph: parts.join(';'), useA };
}

async function runJob(job, src, o, base) {
  const groups = o.single ? [o.segments] : o.segments.map((s) => [s]);
  const outputs = [];

  for (let i = 0; i < groups.length; i++) {
    const { graph, useA } = buildGraph(groups[i], o, src.hasAudio);
    const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.mp4`;
    const outPath = path.join(OUT, name);
    const segTotal = groups[i].reduce((n, [s, e]) => n + (e - s), 0) / o.speed;

    const args = ['-y', '-i', src.path, '-filter_complex', graph, '-map', '[outv]'];
    if (useA) args.push('-map', '[outa]', '-c:a', 'aac', '-b:a', '128k');
    else args.push('-an');
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath);

    await run(ffmpegPath, args, progressParser(segTotal, (p) => {
      job.pct = Math.round(((i + p / 100) / groups.length) * 100);
    }));

    outputs.push({
      name: `${base}${groups.length > 1 ? `-part${i + 1}` : '-edited'}.mp4`,
      url: `/downloads/${name}`,
    });
  }

  job.outputs = outputs;
  job.pct = 100;
  job.status = 'done';
}

// POST /api/media/upload  (field: file) -> { id, name, duration, hasAudio, ... }
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Video file bhejo' });
  try {
    const info = await probe(req.file.path);
    if (!info.hasVideo) throw new Error('This file does not contain a video track');
    const s = {
      id: crypto.randomUUID(),
      path: req.file.path,
      name: req.file.originalname,
      createdAt: Date.now(),
      proxyReady: false,
      proxyPct: 0,
      proxyError: '',
      ...info,
    };
    sources.set(s.id, s);
    makeProxy(s).catch((e) => { s.proxyError = e.message; });
    res.json(publicSource(s));
  } catch (e) {
    safeDel(req.file.path);
    res.status(400).json({ error: e.message });
  }
});

// GET /api/media/sources/:id  -> proxy status
router.get('/sources/:id', (req, res) => {
  const s = sources.get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Video not found. Please upload it again.' });
  res.json(publicSource(s));
});

// GET /api/media/sources/:id/proxy  (Range support enables fast seeking)
router.get('/sources/:id/proxy', (req, res) => {
  const s = sources.get(req.params.id);
  if (!s || !s.proxyReady) return res.status(404).end();
  const size = fs.statSync(s.proxy).size;
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', 'video/mp4');

  const range = req.headers.range;
  if (!range) {
    res.setHeader('Content-Length', size);
    return fs.createReadStream(s.proxy).pipe(res);
  }
  const [a, b] = range.replace(/bytes=/, '').split('-');
  const start = parseInt(a, 10) || 0;
  const end = b ? Math.min(parseInt(b, 10), size - 1) : size - 1;
  res.status(206);
  res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  res.setHeader('Content-Length', end - start + 1);
  fs.createReadStream(s.proxy, { start, end }).pipe(res);
});

// GET /api/media/sources/:id/peaks?n=1200  -> waveform peaks (read in chunks)
router.get('/sources/:id/peaks', (req, res) => {
  const s = sources.get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Video not found' });
  if (!s.hasAudio) return res.json([]);

  const n = clampN(req.query.n, 100, 3000, 1200);
  const RATE = 8000;
  const total = Math.max(1, Math.round(s.duration * RATE));
  const bucket = Math.max(1, Math.ceil(total / n));
  const peaks = new Float32Array(n);

  const p = spawn(ffmpegPath, ['-v', 'error', '-i', s.path, '-vn', '-ac', '1',
    '-ar', String(RATE), '-f', 's16le', 'pipe:1'], { windowsHide: true });
  let idx = 0;
  let leftover = null;

  p.stdout.on('data', (chunk) => {
    const buf = leftover ? Buffer.concat([leftover, chunk]) : chunk;
    const usable = buf.length - (buf.length % 2);
    leftover = usable < buf.length ? Buffer.from(buf.subarray(usable)) : null;
    for (let i = 0; i < usable; i += 2) {
      const v = Math.abs(buf.readInt16LE(i)) / 32768;
      const b = Math.floor(idx / bucket);
      if (b < n && v > peaks[b]) peaks[b] = v;
      idx++;
    }
  });
  p.on('close', () => res.json(Array.from(peaks)));
  p.on('error', () => res.json([]));
});

// POST /api/media/process  body: { id, base, segments: [[s,e],...], single, rot, flipH, flipV, grade, adj, speed, mute }
router.post('/process', (req, res) => {
  const b = req.body || {};
  const src = sources.get(b.id);
  if (!src) return res.status(404).json({ error: 'Video not found. Please upload it again.' });

  const segments = (Array.isArray(b.segments) ? b.segments : [])
    .map(([s, e]) => [Number(s), Number(e)])
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e > s)
    .slice(0, 200);
  if (!segments.length) return res.status(400).json({ error: 'Provide at least one segment' });

  const adj = b.adj || {};
  const opts = {
    segments,
    single: b.single !== false,
    rot: ['cw', 'ccw', '180'].includes(b.rot) ? b.rot : 'none',
    flipH: !!b.flipH,
    flipV: !!b.flipV,
    grade: GRADE_FF[b.grade] ? b.grade : 'none',
    adj: {
      b: clampN(adj.b, -0.5, 0.5, 0),
      c: clampN(adj.c, 0.5, 2, 1),
      s: clampN(adj.s, 0, 2, 1),
    },
    speed: SPEEDS.includes(Number(b.speed)) ? Number(b.speed) : 1,
    mute: !!b.mute,
  };
  const base = String(b.base || 'video').replace(/[^\w.-]+/g, '_').slice(0, 80);

  const jobId = crypto.randomUUID();
  const job = { status: 'running', pct: 0, outputs: [], error: '', createdAt: Date.now() };
  jobs.set(jobId, job);

  runJob(job, src, opts, base).catch((e) => {
    job.status = 'error';
    job.error = e.message;
  });

  res.json({ jobId });
});

// GET /api/media/jobs/:jobId
router.get('/jobs/:jobId', (req, res) => {
  const j = jobs.get(req.params.jobId);
  if (!j) return res.status(404).json({ error: 'Job not found' });
  res.json({ status: j.status, pct: j.pct, outputs: j.outputs, error: j.error });
});

// Delete old files (older than 2 hours)
setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sources) {
    if (now - s.createdAt > MAX_AGE) {
      safeDel(s.path);
      safeDel(s.proxy);
      sources.delete(id);
    }
  }
  for (const [id, j] of jobs) {
    if (now - j.createdAt > MAX_AGE) jobs.delete(id);
  }
  for (const f of fs.readdirSync(OUT)) {
    if (!/^\d+-[0-9a-f]{8}\.mp4$/.test(f)) continue;
    const p = path.join(OUT, f);
    try {
      if (now - fs.statSync(p).mtimeMs > MAX_AGE) fs.unlinkSync(p);
    } catch { /* ignore */ }
  }
}, 10 * 60 * 1000).unref();

module.exports = router;