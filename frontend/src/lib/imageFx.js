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

export const DEF_FX = {
  rotation: 0, flipH: false, flipV: false,
  brightness: 100, contrast: 100, saturation: 100, hue: 0, temp: 0,
  preset: 'none', grayscale: false, invert: false,
  blur: 0, sharpen: 0, vignette: 0, grain: 0, pixelate: 1,
  border: 0, borderColor: '#ffffff',
};

const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function loadImageEl(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Image failed to load'));
    img.src = url;
  });
}

// Small copy for preview so sliders stay responsive
export function makeSource(img, maxSide) {
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = makeCanvas(img.naturalWidth * s, img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function filterString(o, W) {
  const blurPx = (o.blur * W) / 1000;
  return [
    `brightness(${o.brightness}%)`,
    `contrast(${o.contrast}%)`,
    `saturate(${o.saturation}%)`,
    `hue-rotate(${o.hue}deg)`,
    o.grayscale ? 'grayscale(1)' : '',
    o.invert ? 'invert(1)' : '',
    blurPx > 0 ? `blur(${blurPx.toFixed(2)}px)` : '',
    FILTER_PRESETS[o.preset] || '',
  ].filter(Boolean).join(' ');
}

// Rotate + flip + canvas filters
function drawRotated(src, o) {
  const swap = o.rotation === 90 || o.rotation === 270;
  const sw = src.width;
  const sh = src.height;
  const c = makeCanvas(swap ? sh : sw, swap ? sw : sh);
  const g = c.getContext('2d');
  g.filter = filterString(o, c.width);
  g.translate(c.width / 2, c.height / 2);
  g.rotate((o.rotation * Math.PI) / 180);
  g.scale(o.flipH ? -1 : 1, o.flipV ? -1 : 1);
  g.drawImage(src, -sw / 2, -sh / 2);
  return c;
}

// Pixel level effects: temperature, grain, sharpen, pixelate
function pixelPass(c, o) {
  const doTemp = o.temp !== 0;
  const doSharp = o.sharpen > 0;
  const doGrain = o.grain > 0;
  const doPix = o.pixelate > 1;
  if (!doTemp && !doSharp && !doGrain && !doPix) return;

  const W = c.width;
  const H = c.height;
  const g = c.getContext('2d');

  if (doPix) {
    const p = o.pixelate;
    const small = makeCanvas(W / p, H / p);
    small.getContext('2d').drawImage(c, 0, 0, small.width, small.height);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    g.drawImage(small, 0, 0, W, H);
    g.imageSmoothingEnabled = true;
  }

  const id = g.getImageData(0, 0, W, H);
  const d = id.data;

  if (doTemp) {
    const t = (o.temp / 100) * 40;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = clamp255(d[i] + t);
      d[i + 2] = clamp255(d[i + 2] - t);
    }
  }

  if (doGrain) {
    const a = (o.grain / 100) * 60;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * a;
      d[i] = clamp255(d[i] + n);
      d[i + 1] = clamp255(d[i + 1] + n);
      d[i + 2] = clamp255(d[i + 2] + n);
    }
  }

  if (doSharp) {
    const k = o.sharpen / 100;
    const src = new Uint8ClampedArray(d);
    const center = 1 + 4 * k;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = (y * W + x) * 4;
        for (let ch = 0; ch < 3; ch++) {
          const j = i + ch;
          d[j] = clamp255(
            src[j] * center - k * (src[j - 4] + src[j + 4] + src[j - W * 4] + src[j + W * 4])
          );
        }
      }
    }
  }

  g.putImageData(id, 0, 0);
}

// Poora pipeline: rotate, filter, pixel effects, crop, resize, vignette, border, text
export function renderPipeline(src, o, { crop, size, txt, extras = true, full = false, maxSide = 0 }) {
  const work = drawRotated(src, o);
  pixelPass(work, o);

  let c = crop;
  let s = size;
  let ex = extras;
  if (full) {
    c = { x: 0, y: 0, w: 1, h: 1 };
    s = { w: work.width, h: work.height };
    ex = false;
  }

  const k = maxSide ? Math.min(1, maxSide / Math.max(s.w, s.h)) : 1;
  const ow = Math.max(1, Math.round(s.w * k));
  const oh = Math.max(1, Math.round(s.h * k));
  const bw = ex && o.border > 0 ? Math.round((o.border / 100) * ow) : 0;

  const out = makeCanvas(ow + 2 * bw, oh + 2 * bw);
  const g = out.getContext('2d');
  if (bw) {
    g.fillStyle = o.borderColor;
    g.fillRect(0, 0, out.width, out.height);
  }

  const sx = Math.round(c.x * work.width);
  const sy = Math.round(c.y * work.height);
  const sw = Math.max(1, Math.round(c.w * work.width));
  const sh = Math.max(1, Math.round(c.h * work.height));
  g.drawImage(work, sx, sy, sw, sh, bw, bw, ow, oh);

  if (!ex) return out;

  if (o.vignette > 0) {
    const cx = bw + ow / 2;
    const cy = bw + oh / 2;
    const r = Math.hypot(ow, oh) / 2;
    const gr = g.createRadialGradient(cx, cy, r * 0.45, cx, cy, r);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, `rgba(0,0,0,${o.vignette / 100})`);
    g.fillStyle = gr;
    g.fillRect(bw, bw, ow, oh);
  }

  if (txt.value.trim()) {
    const px = (ow * txt.size) / 100;
    g.font = `${txt.bold ? 'bold ' : ''}${px}px Arial, Helvetica, sans-serif`;
    g.fillStyle = txt.color;
    g.textBaseline = 'top';
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = px * 0.15;
    g.shadowOffsetY = px * 0.05;
    txt.value.split('\n').forEach((line, i) => {
      g.fillText(line, bw + (ow * txt.x) / 100, bw + (oh * txt.y) / 100 + i * px * 1.2);
    });
    g.shadowColor = 'transparent';
  }

  return out;
}

export function exportBlob(img, o, st, format) {
  let c = renderPipeline(img, o, { crop: st.crop, size: st.size, txt: st.txt, extras: true });
  if (format === 'image/jpeg') {
    // JPG has no transparency, so use a white background
    const w = makeCanvas(c.width, c.height);
    const g = w.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w.width, w.height);
    g.drawImage(c, 0, 0);
    c = w;
  }
  return new Promise((res) => c.toBlob(res, format, 0.92));
}