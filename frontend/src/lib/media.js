export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const loadImage = (src) =>
  new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Image failed to load'));
    img.src = src;
  });

export const FILTER_PRESETS = {
  none: '',
  warm: 'sepia(0.25) saturate(1.3) hue-rotate(-10deg)',
  cool: 'saturate(1.1) hue-rotate(15deg) brightness(1.02)',
  vintage: 'sepia(0.5) contrast(0.9) brightness(1.05)',
  bw: 'grayscale(1)',
  vivid: 'saturate(1.6) contrast(1.1)',
  fade: 'contrast(0.85) brightness(1.1) saturate(0.8)',
  drama: 'contrast(1.35) saturate(1.2) brightness(0.95)',
};

// Draws the image on canvas with rotation, flip, and filters
export function drawWorking(canvas, img, o) {
  const swap = o.rotation === 90 || o.rotation === 270;
  const W = swap ? img.naturalHeight : img.naturalWidth;
  const H = swap ? img.naturalWidth : img.naturalHeight;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.filter = `brightness(${o.brightness}%) contrast(${o.contrast}%) saturate(${o.saturation}%) hue-rotate(${o.hue}deg) ${FILTER_PRESETS[o.preset] || ''}`;
  ctx.translate(W / 2, H / 2);
  ctx.rotate((o.rotation * Math.PI) / 180);
  ctx.scale(o.flipH ? -1 : 1, o.flipV ? -1 : 1);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
  return { W, H };
}

// Final image blob with crop, resize, and text
export async function exportImage(img, o, crop, outW, outH, txt, format, quality) {
  const work = document.createElement('canvas');
  const { W, H } = drawWorking(work, img, o);
  const sx = Math.round(crop.x * W);
  const sy = Math.round(crop.y * H);
  const sw = Math.max(1, Math.round(crop.w * W));
  const sh = Math.max(1, Math.round(crop.h * H));

  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(outW));
  out.height = Math.max(1, Math.round(outH));
  const ctx = out.getContext('2d');
  ctx.drawImage(work, sx, sy, sw, sh, 0, 0, out.width, out.height);

  if (txt.value.trim()) {
    const px = (out.width * txt.size) / 100;
    ctx.font = `${txt.bold ? 'bold ' : ''}${px}px Arial, Helvetica, sans-serif`;
    ctx.fillStyle = txt.color;
    ctx.textBaseline = 'top';
    txt.value.split('\n').forEach((line, i) => {
      ctx.fillText(line, (out.width * txt.x) / 100, (out.height * txt.y) / 100 + i * px * 1.2);
    });
  }
  return new Promise((res) => out.toBlob(res, format, quality));
}

// ---------- AUDIO ----------

export async function decodeAudio(file) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    return await ctx.decodeAudioData(await file.arrayBuffer());
  } finally {
    ctx.close();
  }
}

// A segment of audio (start to end in seconds) with gain and fade
export function sliceBuffer(buf, start, end, { gain = 1, fadeIn = 0, fadeOut = 0 } = {}) {
  const sr = buf.sampleRate;
  const s = Math.floor(start * sr);
  const e = Math.min(buf.length, Math.floor(end * sr));
  const len = Math.max(1, e - s);
  const out = new AudioBuffer({ length: len, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  const fi = Math.floor(fadeIn * sr);
  const fo = Math.floor(fadeOut * sr);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < len; i++) {
      let g = gain;
      if (fi > 0 && i < fi) g *= i / fi;
      if (fo > 0 && len - i < fo) g *= (len - i) / fo;
      dst[i] = src[s + i] * g;
    }
  }
  return out;
}

export function encodeWav(buf) {
  const ch = buf.numberOfChannels;
  const sr = buf.sampleRate;
  const len = buf.length;
  const dataSize = len * ch * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const v = new DataView(ab);
  const write = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  write(0, 'RIFF');
  v.setUint32(4, 36 + dataSize, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * ch * 2, true);
  v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true);
  write(36, 'data');
  v.setUint32(40, dataSize, true);

  const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < ch; c++) {
      const s = clamp(chans[c][i], -1, 1);
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function peaks(buf, n) {
  const data = buf.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / n));
  const out = [];
  for (let i = 0; i < n; i++) {
    let max = 0;
    for (let j = 0; j < step; j++) {
      const v = Math.abs(data[i * step + j] || 0);
      if (v > max) max = v;
    }
    out.push(max);
  }
  return out;
}

export const fmtTime = (t) => {
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(2).padStart(5, '0');
  return `${m}:${s}`;
};