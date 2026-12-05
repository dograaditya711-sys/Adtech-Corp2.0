const express = require('express');
const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');
const { promisify } = require('util');
const multer = require('multer');
const ffmpegPath = require('ffmpeg-static');

const execFileAsync = promisify(execFile);
const router = express.Router();

const ROOT_DIR = path.join(__dirname, '..');
const BIN_DIR = path.join(ROOT_DIR, 'bin');
const TMP_DIR = path.join(ROOT_DIR, 'tmp_dl');
const OUT_DIR = path.join(ROOT_DIR, 'downloads');

fs.mkdirSync(BIN_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const IS_WIN = process.platform === 'win32';
const LOCAL_YTDLP = path.join(BIN_DIR, IS_WIN ? 'yt-dlp.exe' : 'yt-dlp');
let cachedYtDlp = null;
let downloadPromise = null;

const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 1024 * 1024 * 500 },
});

const jobs = new Map();

function safeSlug(str = 'media') {
  return (
    String(str)
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'media'
  );
}

function cleanMediaUrl(raw = '') {
  try {
    const u = new URL(raw.trim());
    if ((u.hostname.includes('youtube.com') || u.hostname.includes('music.youtube.com')) && u.searchParams.get('v')) {
      return `https://www.youtube.com/watch?v=${u.searchParams.get('v')}`;
    }
    return raw.trim();
  } catch {
    return raw.trim();
  }
}

function detectPlatform(url = '') {
  const u = url.toLowerCase();
  if (u.includes('spotify.com')) return 'Spotify';
  if (u.includes('music.youtube.com')) return 'YouTube Music';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'YouTube';
  if (u.includes('instagram.com')) return 'Instagram';
  if (u.includes('facebook.com') || u.includes('fb.watch')) return 'Facebook';
  if (u.includes('twitter.com') || u.includes('x.com')) return 'X (Twitter)';
  if (u.includes('linkedin.com')) return 'LinkedIn';
  if (u.includes('vimeo.com')) return 'Vimeo';
  return 'Social Media';
}

async function ensureYtDlp() {
  if (cachedYtDlp) return cachedYtDlp;

  if (fs.existsSync(LOCAL_YTDLP) && fs.statSync(LOCAL_YTDLP).size > 100000) {
    cachedYtDlp = LOCAL_YTDLP;
    return cachedYtDlp;
  }

  try {
    await execFileAsync('yt-dlp', ['--version'], { timeout: 5000 });
    cachedYtDlp = 'yt-dlp';
    return cachedYtDlp;
  } catch {
    // Auto-download fallback
  }

  if (!downloadPromise) {
    downloadPromise = (async () => {
      const binName = IS_WIN ? 'yt-dlp.exe' : 'yt-dlp';
      const dlUrl = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${binName}`;
      console.log(`Downloading ${binName} to ${LOCAL_YTDLP}...`);

      const resp = await fetch(dlUrl, { redirect: 'follow' });
      if (!resp.ok) throw new Error(`yt-dlp auto-download failed (HTTP ${resp.status})`);

      const arrBuf = await resp.arrayBuffer();
      const partPath = `${LOCAL_YTDLP}.part`;
      fs.writeFileSync(partPath, Buffer.from(arrBuf));
      fs.renameSync(partPath, LOCAL_YTDLP);

      if (!IS_WIN) fs.chmodSync(LOCAL_YTDLP, 0o755);
      cachedYtDlp = LOCAL_YTDLP;
      return cachedYtDlp;
    })().finally(() => {
      downloadPromise = null;
    });
  }

  return downloadPromise;
}

async function resolveSpotifyQuery(url) {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.title) {
      return {
        title: data.title,
        thumbnail: data.thumbnail_url || '',
        searchQuery: `ytsearch1:${data.title} official audio`,
      };
    }
  } catch { /* ignore */ }
  return null;
}

async function runYtDlpJson(target) {
  const bin = await ensureYtDlp();
  const { stdout } = await execFileAsync(
    bin,
    ['--dump-single-json', '--no-warnings', '--no-playlist', target],
    { maxBuffer: 15 * 1024 * 1024, timeout: 60000 }
  );
  return JSON.parse(stdout);
}

// Health check
router.get('/health', async (req, res) => {
  let ytdlpReady = fs.existsSync(LOCAL_YTDLP);
  if (!ytdlpReady) {
    try {
      await execFileAsync('yt-dlp', ['--version'], { timeout: 4000 });
      ytdlpReady = true;
    } catch {
      ytdlpReady = false;
    }
  }
  res.json({ ok: true, ytdlpReady, autoDownload: true, ffmpegReady: Boolean(ffmpegPath) });
});

// Force-save file to Laptop / Phone Downloads folder (sets Content-Disposition: attachment)
router.get('/file/:fileName', (req, res) => {
  const safeName = path.basename(req.params.fileName || '');
  const fullPath = path.join(OUT_DIR, safeName);
  if (!safeName || !fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File expired ya nahi mili.' });
  }
  res.download(fullPath, safeName);
});

// 1. Inspect Link Metadata
router.post('/info', async (req, res, next) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) return res.status(400).json({ error: 'Link required hai.' });

    const platform = detectPlatform(rawUrl);
    let target = cleanMediaUrl(rawUrl);
    let spotifyMeta = null;

    if (platform === 'Spotify') {
      spotifyMeta = await resolveSpotifyQuery(rawUrl);
      if (spotifyMeta?.searchQuery) target = spotifyMeta.searchQuery;
    }

    try {
      const info = await runYtDlpJson(target);
      const heights = Array.from(
        new Set(
          (info.formats || [])
            .map((f) => Number(f.height))
            .filter((h) => h >= 144 && h <= 2160)
        )
      ).sort((a, b) => a - b);

      return res.json({
        platform,
        title: info.title || spotifyMeta?.title || 'Media Track',
        uploader: info.uploader || info.channel || platform,
        duration: Number(info.duration) || 0,
        thumbnail: info.thumbnail || spotifyMeta?.thumbnail || '',
        qualities: heights.length ? heights : [240, 360, 480, 720, 1080],
        resolvedUrl: target,
        spotifyNote:
          platform === 'Spotify'
            ? 'Spotify track info se matching audio stream resolve kiya gaya hai.'
            : '',
      });
    } catch (err) {
      if (spotifyMeta) {
        return res.json({
          platform: 'Spotify',
          title: spotifyMeta.title,
          uploader: 'Spotify Track',
          duration: 0,
          thumbnail: spotifyMeta.thumbnail,
          qualities: [320],
          resolvedUrl: spotifyMeta.searchQuery,
          spotifyNote: 'Track title mil gaya — Download button dabayein.',
        });
      }
      return res.status(400).json({
        error: err.message || 'Is link se media info nahi mil paayi. Link public aur valid hona chahiye.',
      });
    }
  } catch (e) {
    next(e);
  }
});

// 2. Start Download Job (Video 240p-4K MP4 or Audio MP3/M4R/WAV)
router.post('/fetch', async (req, res, next) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) return res.status(400).json({ error: 'Link required hai.' });

    const type = req.body?.type === 'audio' ? 'audio' : 'video';
    const quality = String(req.body?.quality || '1080').replace(/\D/g, '') || '1080';
    const bitrate = ['128', '192', '320'].includes(String(req.body?.bitrate))
      ? String(req.body?.bitrate)
      : '320';
    const audioFormat = ['mp3', 'm4r', 'wav'].includes(String(req.body?.audioFormat))
      ? String(req.body?.audioFormat)
      : 'mp3';
    const titleHint = safeSlug(req.body?.title || 'media');

    const jobId = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    jobs.set(jobId, {
      status: 'running',
      progress: 12,
      detail: 'Preparing downloader engine...',
      type,
      url: '',
      downloadUrl: '',
      fileName: '',
      sizeKB: 0,
      error: '',
    });

    res.json({ jobId });

    (async () => {
      try {
        const bin = await ensureYtDlp();
        const platform = detectPlatform(rawUrl);
        let target = cleanMediaUrl(rawUrl);

        if (platform === 'Spotify') {
          const sp = await resolveSpotifyQuery(rawUrl);
          if (sp?.searchQuery) target = sp.searchQuery;
        }

        const outStem = `${titleHint}-${type === 'audio' ? `${bitrate}k` : `${quality}p`}-${Date.now()}`;
        const rawTemplate = path.join(TMP_DIR, `${jobId}_raw.%(ext)s`);

        const args = ['--no-warnings', '--no-playlist'];
        if (ffmpegPath) args.push('--ffmpeg-location', path.dirname(ffmpegPath));

        if (type === 'audio') {
          const ytAudioFmt = audioFormat === 'm4r' ? 'm4a' : audioFormat;
          args.push(
            '-x',
            '--audio-format',
            ytAudioFmt,
            '--audio-quality',
            `${bitrate}K`,
            '-o',
            rawTemplate,
            target
          );
        } else {
          args.push(
            '-f',
            `bestvideo[height<=${quality}]+bestaudio/best[height<=${quality}]/best`,
            '--merge-output-format',
            'mp4',
            '-o',
            rawTemplate,
            target
          );
        }

        jobs.set(jobId, { ...jobs.get(jobId), progress: 25, detail: 'Downloading stream...' });

        await new Promise((resolve, reject) => {
          const child = spawn(bin, args);
          let stderr = '';
          child.stdout.on('data', (chunk) => {
            const m = chunk.toString().match(/(\d{1,3}(?:\.\d)?)%/);
            if (m) {
              const pct = Math.min(86, Math.max(28, Math.round(Number(m[1]) * 0.85)));
              jobs.set(jobId, { ...jobs.get(jobId), progress: pct, detail: `Downloading ${pct}%...` });
            }
          });
          child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
          child.on('error', (err) => reject(err));
          child.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(stderr.trim().split('\n').pop() || 'Download fail ho gaya.'));
          });
        });

        const filesInTmp = fs.readdirSync(TMP_DIR).filter((f) => f.startsWith(`${jobId}_raw`));
        if (!filesInTmp.length) throw new Error('Downloaded file nahi mili.');

        const srcFile = path.join(TMP_DIR, filesInTmp[0]);
        const ext = type === 'audio' ? audioFormat : 'mp4';
        const finalName = `${outStem}.${ext}`;
        const finalPath = path.join(OUT_DIR, finalName);

        if (type === 'audio' && audioFormat === 'm4r' && ffmpegPath) {
          jobs.set(jobId, { ...jobs.get(jobId), progress: 92, detail: 'Converting to iPhone M4R...' });
          await execFileAsync(
            ffmpegPath,
            ['-y', '-i', srcFile, '-vn', '-c:a', 'aac', '-b:a', '192k', '-f', 'ipod', finalPath],
            { timeout: 120000 }
          );
        } else {
          fs.copyFileSync(srcFile, finalPath);
        }
        try { fs.unlinkSync(srcFile); } catch { /* ignore */ }

        const stat = fs.statSync(finalPath);
        const enc = encodeURIComponent(finalName);
        jobs.set(jobId, {
          status: 'done',
          progress: 100,
          detail: 'Ready!',
          type,
          url: `/downloads/${enc}`,
          downloadUrl: `/api/downloader/file/${enc}`,
          fileName: finalName,
          sizeKB: Math.max(1, Math.round(stat.size / 1024)),
          error: '',
        });
      } catch (err) {
        jobs.set(jobId, {
          ...jobs.get(jobId),
          status: 'error',
          progress: 100,
          detail: 'Failed',
          error: err.message || 'Download error',
        });
      }
    })();
  } catch (e) {
    next(e);
  }
});

// 3. Poll Job Status
router.get('/jobs/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job nahi mila.' });
  res.json(job);
});

// 4. Local Audio / Video Format Converter
router.post('/convert', upload.single('file'), async (req, res, next) => {
  const inPath = req.file?.path;
  try {
    if (!req.file) return res.status(400).json({ error: 'File required hai.' });
    if (!ffmpegPath) return res.status(500).json({ error: 'ffmpeg-static available nahi hai.' });

    const allowed = ['mp3', 'm4r', 'wav', 'mp4', 'webm', 'mkv', 'gif'];
    const fmt = allowed.includes(String(req.body?.format).toLowerCase())
      ? String(req.body?.format).toLowerCase()
      : 'mp3';
    const bitrate = ['128', '192', '320'].includes(String(req.body?.bitrate))
      ? String(req.body?.bitrate)
      : '320';
    const quality = String(req.body?.quality || 'original');

    const stem = safeSlug(path.parse(req.file.originalname).name || 'converted');
    const outName = `${stem}-${Date.now()}.${fmt}`;
    const outPath = path.join(OUT_DIR, outName);

    const ffArgs = ['-y', '-i', inPath];

    if (fmt === 'mp3') {
      ffArgs.push('-vn', '-acodec', 'libmp3lame', '-b:a', `${bitrate}k`);
    } else if (fmt === 'm4r') {
      ffArgs.push('-vn', '-c:a', 'aac', '-b:a', '192k', '-f', 'ipod');
    } else if (fmt === 'wav') {
      ffArgs.push('-vn', '-acodec', 'pcm_s16le', '-ar', '44100');
    } else if (fmt === 'gif') {
      ffArgs.push('-vf', 'fps=12,scale=640:-1:flags=lanczos');
    } else {
      if (/^\d+$/.test(quality)) {
        ffArgs.push('-vf', `scale=-2:${Number(quality)}`);
      }
      if (fmt === 'webm') {
        ffArgs.push('-c:v', 'libvpx', '-b:v', '1.5M', '-c:a', 'libvorbis');
      } else {
        ffArgs.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-c:a', 'aac');
      }
    }

    ffArgs.push(outPath);

    await execFileAsync(ffmpegPath, ffArgs, { timeout: 180000 });
    const stat = fs.statSync(outPath);
    const enc = encodeURIComponent(outName);

    res.json({
      name: outName,
      url: `/downloads/${enc}`,
      downloadUrl: `/api/downloader/file/${enc}`,
      sizeKB: Math.max(1, Math.round(stat.size / 1024)),
    });
  } catch (e) {
    next(e);
  } finally {
    if (inPath && fs.existsSync(inPath)) {
      try { fs.unlinkSync(inPath); } catch { /* ignore */ }
    }
  }
});

module.exports = router;