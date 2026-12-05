export const PAGE_SIZES = {
  a4: { w: 595.28, h: 841.89, label: 'A4 (210 × 297 mm)' },
  letter: { w: 612, h: 792, label: 'Letter (8.5 × 11 in)' },
  legal: { w: 612, h: 1008, label: 'Legal (8.5 × 14 in)' },
};

export const FONT_STYLES = {
  sans: {
    pdfReg: 'Helvetica',
    pdfBold: 'Helvetica-Bold',
    pdfMono: 'Courier',
    css: 'Helvetica, Arial, sans-serif',
    monoCss: '"Courier New", Courier, monospace',
    label: 'Sans (Helvetica)',
  },
  serif: {
    pdfReg: 'Times-Roman',
    pdfBold: 'Times-Bold',
    pdfMono: 'Courier',
    css: 'Georgia, "Times New Roman", serif',
    monoCss: '"Courier New", Courier, monospace',
    label: 'Serif (Times)',
  },
  mono: {
    pdfReg: 'Courier',
    pdfBold: 'Courier-Bold',
    pdfMono: 'Courier',
    css: '"Courier New", Courier, monospace',
    monoCss: '"Courier New", Courier, monospace',
    label: 'Monospace (Courier)',
  },
};

export const PAPER_THEMES = {
  white: {
    bg: '#ffffff',
    fg: '#0f172a',
    muted: '#64748b',
    surface: '#f8fafc',
    surfaceAlt: '#f1f5f9',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    label: 'Classic White',
  },
  cream: {
    bg: '#fdfaf3',
    fg: '#1c1917',
    muted: '#78716c',
    surface: '#f6f0e2',
    surfaceAlt: '#efe6d2',
    border: '#e5dac2',
    borderStrong: '#d2c3a4',
    label: 'Warm Paper',
  },
  dark: {
    bg: '#0f1117',
    fg: '#f1f5f9',
    muted: '#94a3b8',
    surface: '#171b26',
    surfaceAlt: '#1e2433',
    border: '#273043',
    borderStrong: '#384661',
    label: 'Dark Mode',
  },
};

export const ACCENT_COLORS = [
  { id: 'crimson', hex: '#E5322D', label: 'Crimson' },
  { id: 'blue', hex: '#2563EB', label: 'Royal Blue' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'purple', hex: '#7C3AED', label: 'Violet' },
  { id: 'slate', hex: '#1E293B', label: 'Slate' },
];

const TRANSITION_RE =
  /^(However|Furthermore|Moreover|Additionally|Meanwhile|Consequently|Therefore|Finally|In conclusion|To summarize|In summary|For example|For instance|On the other hand|Note:|Important:|Warning:|Tip:|Summary:|Conclusion:|Overview:|Introduction:|Step \d+[:.)])/i;

const DATE_LINE_RE =
  /^(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})$/i;

// Matches group/college + date headers like "RBU (26/11/2026)" or "GNDU Batch - 03/12/2026"
const SECTION_DATE_RE =
  /^([^|\t\n]{2,55}?)\s*(?:\(\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\vert{}\d{4}[/.-]\d{1,2}[/.-]\d{1,2})\s*\)|[-–—]\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2}))\s*$/;

const PHONE_RE = /^(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){9,12}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MONEY_RE = /^(?:[₹$€£]|Rs\.?\s*)\s*\d[\d,.]*$\vert{}^\d[\d,.]*\s*(?:\%\vert{}\/-\vert{}INR\vert{}USD)$/i;
const STATUS_NOTE_RE = /\b(send|details|call|callback|discount|interested|pending|done|follow|paid|joined|confirm|busy|not\s+picked|demo|batch|whatsapp|evening|morning)\b/i;

const ANCHOR_PATTERNS = [
  { kind: 'email', re: /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/ },
  { kind: 'phone', re: /(?:\+\d{1,3}[\s-]?)?\b\d{10}\b/ },
  { kind: 'money', re: /(?:(?:₹|\$|€|£)\s*\d[\d,.]*|\bRs\.?\s*\d[\d,.]*|\b\d[\d,.]*\/-|\b\d[\d,.]*\s*(?:INR|USD)\b)/i },
];

function mixHex(hexA, hexB, weightA = 0.1) {
  const parse = (h) => {
    const c = String(h || '#000000').replace('#', '');
    const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const toHex = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${toHex(r1 * w + r2 * (1 - w))}${toHex(g1 * w + g2 * (1 - w))}${toHex(b1 * w + b2 * (1 - w))}`;
}

function hexToRgb01(hex) {
  const clean = String(hex || '#111827').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// ---------- Normal-Typing Record Detectors ----------

function parseSectionDateLine(trimmed) {
  if (!trimmed || trimmed.length > 70) return null;
  if (/^\d{1,3}[.):]\s+/.test(trimmed)) return null;
  if (trimmed.includes('|') || trimmed.includes('\t')) return null;
  if (PHONE_RE.test(trimmed) || /\b\d{10}\b/.test(trimmed)) return null;
  const m = trimmed.match(SECTION_DATE_RE);
  if (!m) return null;
  const title = m[1].trim().replace(/[-–—:]+$/, '').trim();
  const date = (m[2] || m[3] || '').trim();
  if (!title || !date) return null;
  return { title, date };
}

function splitDashCells(str) {
  return str
    .split(/\s+[-–—]+\s+|\s+[-–—]+(?=\d)|(?<=\d)[-–—]+\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

function isDashDelimitedRow(trimmed) {
  if (!trimmed || trimmed.length > 160) return false;
  if (parseSectionDateLine(trimmed)) return false;
  const body = trimmed.replace(/^(?:\d{1,3}[.):]\s*|[-*•▪]\s+)/, '');
  const parts = splitDashCells(body);
  return parts.length >= 2 && parts.every((p) => p.length > 0 && p.length <= 70);
}

function isMultiSpaceRow(line) {
  const t = String(line || '').trim();
  if (!t || t.length > 160) return false;
  if (t.includes('|') || t.includes('\t')) return false;
  const parts = t.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
  return parts.length >= 2 && parts.length <= 8;
}

function parseAnchoredLine(line) {
  const t = String(line || '').trim();
  if (!t || t.length > 140) return null;
  if (/[?!]\s|\.\s+[A-Z]/.test(t)) return null;

  let index = null;
  let body = t;

  const numPunct = t.match(/^(\d{1,3})[.):]\s+(.+)$/);
  const numSpace = !numPunct ? t.match(/^(\d{1,3})\s+([A-Za-z\u0900-\u0A7F].+)$/) : null;
  const bullet = !numPunct && !numSpace ? t.match(/^[-*•▪]\s+(.+)$/) : null;

  if (numPunct) {
    index = numPunct[1];
    body = numPunct[2].trim();
  } else if (numSpace) {
    index = numSpace[1];
    body = numSpace[2].trim();
  } else if (bullet) {
    body = bullet[1].trim();
  }

  for (const { kind, re } of ANCHOR_PATTERNS) {
    const m = body.match(re);
    if (!m) continue;

    const left = body.slice(0, m.index).replace(/[-–—:|,]+$/, '').trim();
    const anchor = m[0].trim();
    const rightRaw = body.slice(m.index + m[0].length).replace(/^[-–—:|,]+/, '').trim();

    if (!left || left.split(/\s+/).length > 6) continue;

    const cells = [left, anchor];
    if (rightRaw) {
      const rightParts = rightRaw.split(/\s{2,}|\s+[-–—]\s+|\s*\|\s*/).map((x) => x.trim()).filter(Boolean);
      cells.push(...rightParts);
    }

    return { kind, index, cells };
  }

  return null;
}

function rowHasStructuredData(cells) {
  return cells.some((c) => PHONE_RE.test(c) || EMAIL_RE.test(c) || MONEY_RE.test(c));
}

function extractLeadingIndexFromCells(rawCells) {
  const cells = rawCells.slice();
  if (!cells.length) return { index: null, cells };

  const onlyNum = cells[0].match(/^(\d{1,3})[.):]?$/);
  if (onlyNum && cells.length >= 3) {
    return { index: onlyNum[1], cells: cells.slice(1) };
  }
  const leadNum = cells[0].match(/^(\d{1,3})[.):]\s+(.+)$/);
  if (leadNum) {
    return { index: leadNum[1], cells: [leadNum[2].trim(), ...cells.slice(1)] };
  }
  return { index: null, cells };
}

// ---------- 1. Smart Text Structuring (Wall-of-text -> Paragraphs, Lists, Dates, Tables) ----------

function splitLongParagraph(para) {
  const s = para.replace(/\s+/g, ' ').trim();
  if (!s) return [];

  if ((s.match(/[•▪●]/g) || []).length >= 2) {
    return s
      .split(/\s*[•▪●]\s*/)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x, idx) => (idx === 0 && x.endsWith(':') ? x : `- ${x}`));
  }

  const numMarkers = s.match(/(?:^|\s)\d+[.)]\s+/g);
  if (numMarkers && numMarkers.length >= 2) {
    const parts = s.split(/(?=(?:^|\s)\d+[.)]\s+)/).map((x) => x.trim()).filter(Boolean);
    if (parts.length >= 2) return parts;
  }

  if (s.length <= 320) return [s];

  const sentences = s.match(/[^.!?।]+[.!?।]+["']?|[^.!?।]+$/g)?.map((x) => x.trim()).filter(Boolean) || [s];
  if (sentences.length <= 2) return [s];

  const out = [];
  let group = [];
  let charCount = 0;

  for (const sent of sentences) {
    const startsTransition = group.length > 0 && TRANSITION_RE.test(sent);
    const tooLong = group.length >= 3 || (group.length >= 2 && charCount + sent.length > 380);

    if (startsTransition || tooLong) {
      out.push(group.join(' '));
      group = [sent];
      charCount = sent.length;
    } else {
      group.push(sent);
      charCount += sent.length + 1;
    }
  }
  if (group.length) out.push(group.join(' '));
  return out;
}

export function smartStructureText(raw) {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';

  const lines = text.split('\n');
  const out = [];
  let inCode = false;
  let paraBuf = [];

  const flushPara = () => {
    if (!paraBuf.length) return;
    const joined = paraBuf.join(' ').replace(/\s+/g, ' ').trim();
    const pieces = splitLongParagraph(joined);
    pieces.forEach((p, idx) => {
      out.push(p);
      if (idx < pieces.length - 1 && !/^(- |\d+[.)] )/.test(pieces[idx + 1])) {
        out.push('');
      }
    });
    paraBuf = [];
  };

  const isSpecialLine = (ln, prevLn, nextLn) => {
    const t = ln.trim();
    if (!t) return true;
    if (/^```/.test(t)) return true;
    if (/^#{1,3}\s+/.test(t)) return true;
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) return true;
    if (/^>\s*/.test(t)) return true;
    if (DATE_LINE_RE.test(t)) return true;
    if (parseSectionDateLine(t)) return true;
    if (/^([-*•▪]\s+|\d{1,3}[.):]\s+)/.test(t)) return true;
    if (t.includes('|') && t.split('|').filter((c) => c.trim()).length >= 2) return true;
    if (t.includes('\t')) return true;
    if (isDashDelimitedRow(t)) return true;

    if (isMultiSpaceRow(ln) && (isMultiSpaceRow(nextLn) || isMultiSpaceRow(prevLn))) return true;

    const curA = parseAnchoredLine(ln);
    if (curA) {
      const nextA = nextLn ? parseAnchoredLine(nextLn) : null;
      const prevA = prevLn ? parseAnchoredLine(prevLn) : null;
      if (curA.index !== null || (nextA && nextA.kind === curA.kind) || (prevA && prevA.kind === curA.kind)) {
        return true;
      }
    }

    if (/^[A-Za-z][A-Za-z0-9 /&-]{1,28}:\s+\S+/.test(t) && t.length < 95) return true;
    if (t.length <= 60 && (t.endsWith(':') || (t === t.toUpperCase() && /[A-Z]{3}/.test(t)))) return true;
    if (nextLn && (DATE_LINE_RE.test(nextLn.trim()) || parseSectionDateLine(nextLn.trim())) && t.length <= 140) return true;
    return false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      flushPara();
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    if (!trimmed) {
      flushPara();
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }

    if (isSpecialLine(line, lines[i - 1], lines[i + 1])) {
      flushPara();
      out.push(isMultiSpaceRow(line) ? line.trim() : trimmed);
      continue;
    }

    const commas = (trimmed.match(/,/g) || []).length;
    const nextTrim = (lines[i + 1] || '').trim();
    const prevTrim = (lines[i - 1] || '').trim();
    if (
      commas >= 1 &&
      commas <= 6 &&
      trimmed.length < 110 &&
      ((nextTrim.match(/,/g) || []).length === commas || (prevTrim.match(/,/g) || []).length === commas)
    ) {
      flushPara();
      out.push(trimmed);
      continue;
    }

    paraBuf.push(trimmed);
  }

  flushPara();
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------- 2. Structured Block Parser (Auto-Tables, Headings, SectionDates, Lists, Callouts) ----------

function splitPipeRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

function isPipeSeparator(line) {
  const cells = splitPipeRow(line);
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseCsvRow(line) {
  const cells = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQ = !inQ;
    else if (ch === ',' && !inQ) {
      cells.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function normalizeTable(rows, extra = {}) {
  const maxCols = Math.max(...rows.map((r) => r.length));
  const padded = rows.map((r) => {
    const copy = r.slice(0, maxCols);
    while (copy.length < maxCols) copy.push('');
    return copy;
  });
  return {
    type: 'table',
    headers: padded[0],
    rows: padded.slice(1),
    colAligns: extra.colAligns || padded[0].map(() => 'left'),
    boldCol: extra.boldCol ?? 0,
    badgeCol: extra.badgeCol ?? -1,
    monoCols: extra.monoCols || [],
    showSummary: Boolean(extra.showSummary),
  };
}

function looksLikeExplicitHeaderRow(row, nextRow) {
  if (!row || !nextRow) return false;
  if (/^\d{1,3}[.):]\s+/.test(row[0] || '')) return false;
  const rowHasData = row.some((c) => PHONE_RE.test(c) || EMAIL_RE.test(c) || MONEY_RE.test(c) || /^\d+$/.test(c));
  const nextHasData = nextRow.some((c) => PHONE_RE.test(c) || EMAIL_RE.test(c) || MONEY_RE.test(c) || /^\d/.test(c));
  if (!rowHasData && nextHasData && row.every((c) => c.length <= 28)) return true;
  const headerKeywords = /^(sr\.?|no\.?|#|id|name|student|item|course|phone|mobile|contact|email|college|institute|org|city|date|amount|price|fee|qty|status|remarks|notes|details|module|phase)$/i;
  const hits = row.filter((c) => headerKeywords.test(c.trim())).length;
  return hits >= 2;
}

function inferColumnMeta(dataRows, hasIndexCol) {
  const colCount = Math.max(...dataRows.map((r) => r.length));
  const headers = [];
  const colAligns = [];
  const monoCols = [];
  let boldCol = hasIndexCol ? 1 : 0;

  for (let ci = 0; ci < colCount; ci++) {
    if (hasIndexCol && ci === 0) {
      headers.push('#');
      colAligns.push('center');
      continue;
    }

    const vals = dataRows.map((r) => (r[ci] || '').trim()).filter(Boolean);
    const total = vals.length || 1;
    const phoneRatio = vals.filter((v) => PHONE_RE.test(v)).length / total;
    const emailRatio = vals.filter((v) => EMAIL_RE.test(v)).length / total;
    const dateRatio = vals.filter((v) => DATE_LINE_RE.test(v)).length / total;
    const moneyRatio = vals.filter((v) => MONEY_RE.test(v)).length / total;
    const numRatio = vals.filter((v) => /^\d+(\.\d+)?$/.test(v)).length / total;
    const acronymRatio = vals.filter((v) => /^[A-Z][A-Z0-9.]{1,10}$/.test(v)).length / total;
    const statusRatio = vals.filter((v) => STATUS_NOTE_RE.test(v)).length / total;

    if (phoneRatio >= 0.6) {
      headers.push('Phone');
      colAligns.push('left');
      monoCols.push(ci);
    } else if (emailRatio >= 0.6) {
      headers.push('Email');
      colAligns.push('left');
    } else if (dateRatio >= 0.6) {
      headers.push('Date');
      colAligns.push('left');
    } else if (moneyRatio >= 0.6) {
      headers.push('Amount');
      colAligns.push('right');
    } else if (numRatio >= 0.7) {
      headers.push('Value');
      colAligns.push('right');
    } else if (ci === (hasIndexCol ? 1 : 0)) {
      const avgWords = vals.reduce((s, v) => s + v.split(/\s+/).length, 0) / total;
      headers.push(avgWords <= 3.2 ? 'Name' : 'Title / Item');
      colAligns.push('left');
      boldCol = ci;
    } else if (acronymRatio >= 0.5) {
      headers.push('Institute / Org');
      colAligns.push('left');
    } else if (statusRatio >= 0.5) {
      headers.push('Status / Notes');
      colAligns.push('left');
    } else {
      headers.push(ci === colCount - 1 ? 'Details' : `Column ${ci + 1}`);
      colAligns.push('left');
    }
  }

  return { headers, colAligns, boldCol, monoCols };
}

function buildSmartTableFromParsedRows(parsed) {
  const hasIndexCol = parsed.every((p) => p.index !== null);
  const maxDataCols = Math.max(...parsed.map((p) => p.cells.length));

  // Extract trailing parenthetical remarks like "ABVGIET (Want Discount)" into Remarks column
  let hasRemarks = false;
  const rowsWithRemarks = parsed.map((p) => {
    const cells = p.cells.slice();
    while (cells.length < maxDataCols) cells.push('');
    const lastIdx = cells.length - 1;
    let remark = '';
    const m = cells[lastIdx].match(/^(.+?)\s*\(([^()]{2,50})\)\s*$/);
    if (m) {
      cells[lastIdx] = m[1].trim();
      remark = m[2].trim();
      hasRemarks = true;
    }
    return { index: p.index, cells, remark };
  });

  const baseRows = rowsWithRemarks.map((r) => (hasIndexCol ? [r.index, ...r.cells] : r.cells));

  if (baseRows.length >= 2 && !hasIndexCol && !hasRemarks && looksLikeExplicitHeaderRow(baseRows[0], baseRows[1])) {
    const dataOnly = baseRows.slice(1);
    const inferred = inferColumnMeta(dataOnly, false);
    return normalizeTable(baseRows, {
      colAligns: inferred.colAligns,
      boldCol: inferred.boldCol,
      monoCols: inferred.monoCols,
      showSummary: dataOnly.length >= 2,
    });
  }

  const { headers, colAligns, boldCol, monoCols } = inferColumnMeta(baseRows, hasIndexCol);

  let finalRows = baseRows;
  let badgeCol = -1;
  if (hasRemarks) {
    headers.push('Remarks');
    colAligns.push('left');
    badgeCol = headers.length - 1;
    finalRows = rowsWithRemarks.map((r, idx) => [...baseRows[idx], r.remark || '-']);
  } else if (headers[headers.length - 1] === 'Status / Notes') {
    badgeCol = headers.length - 1;
  }

  return normalizeTable([headers, ...finalRows], {
    colAligns,
    boldCol,
    badgeCol,
    monoCols,
    showSummary: true,
  });
}

function tryParsePipeTable(lines, startIdx) {
  const rawRows = [];
  let hasSeparator = false;
  let j = startIdx;

  while (j < lines.length && lines[j].trim().includes('|') && splitPipeRow(lines[j]).length >= 2) {
    if (isPipeSeparator(lines[j])) {
      hasSeparator = true;
    } else {
      rawRows.push(splitPipeRow(lines[j]));
    }
    j++;
  }

  if (!rawRows.length) return null;

  // Explicit Markdown table (has | --- | --- | separator or clear header row)
  if (rawRows.length >= 2 && (hasSeparator || looksLikeExplicitHeaderRow(rawRows[0], rawRows[1]))) {
    const dataOnly = rawRows.slice(1);
    const inferred = inferColumnMeta(dataOnly, false);
    return {
      nextIdx: j,
      block: normalizeTable(rawRows, {
        colAligns: inferred.colAligns,
        boldCol: 0,
        monoCols: inferred.monoCols,
        showSummary: false,
      }),
    };
  }

  // Smart Data Pipe Table (works even for 1 row like "1. Madhu | 7341160967 | Send details"!)
  const parsed = rawRows.map((r) => extractLeadingIndexFromCells(r));
  if (rawRows.length === 1) {
    const only = parsed[0];
    if (only.index === null && !rowHasStructuredData(only.cells)) return null;
  }

  return {
    nextIdx: j,
    block: buildSmartTableFromParsedRows(parsed),
  };
}

function tryParseMultiSpaceTable(lines, startIdx) {
  const raw = [];
  let j = startIdx;
  while (j < lines.length && isMultiSpaceRow(lines[j])) {
    const cells = lines[j].trim().split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
    raw.push(cells);
    j++;
  }
  if (raw.length < 2) return null;
  const counts = raw.map((r) => r.length);
  if (Math.max(...counts) - Math.min(...counts) > 1) return null;

  const parsed = raw.map((cells) => extractLeadingIndexFromCells(cells));
  return { nextIdx: j, block: buildSmartTableFromParsedRows(parsed) };
}

function tryParseDashTable(lines, startIdx) {
  const parsed = [];
  let j = startIdx;

  while (j < lines.length) {
    const t = lines[j].trim();
    if (!t || !isDashDelimitedRow(t)) break;

    const numMatch = t.match(/^(\d{1,3})[.):]\s+(.+)$/);
    const bulletMatch = !numMatch ? t.match(/^[-*•▪]\s+(.+)$/) : null;
    const body = numMatch ? numMatch[2] : bulletMatch ? bulletMatch[1] : t;
    const cells = splitDashCells(body);

    if (cells.length < 2) break;
    parsed.push({ index: numMatch ? numMatch[1] : null, cells });
    j++;
  }

  if (!parsed.length) return null;
  if (parsed.length === 1 && (parsed[0].index === null || !rowHasStructuredData(parsed[0].cells))) {
    return null;
  }

  const maxCols = Math.max(...parsed.map((p) => p.cells.length));
  const minCols = Math.min(...parsed.map((p) => p.cells.length));
  if (maxCols - minCols > 1) return null;

  return { nextIdx: j, block: buildSmartTableFromParsedRows(parsed) };
}

function tryParseAnchoredTable(lines, startIdx) {
  const first = parseAnchoredLine(lines[startIdx]);
  if (!first) return null;

  const parsed = [first];
  let j = startIdx + 1;

  while (j < lines.length) {
    const item = parseAnchoredLine(lines[j]);
    if (!item || item.kind !== first.kind) break;
    parsed.push(item);
    j++;
  }

  if (parsed.length === 1 && first.index === null) return null;

  const maxCols = Math.max(...parsed.map((p) => p.cells.length));
  const minCols = Math.min(...parsed.map((p) => p.cells.length));
  if (maxCols - minCols > 1) return null;

  return { nextIdx: j, block: buildSmartTableFromParsedRows(parsed) };
}

function looksLikeAutoHeading(trimmed, prevBlank, nextLine) {
  if (!trimmed || trimmed.length > 68) return false;
  if (DATE_LINE_RE.test(trimmed)) return false;
  if (parseSectionDateLine(trimmed)) return false;
  if (/[.,;?!]$/.test(trimmed)) return false;
  if (/^([-*•▪]|\d{1,3}[.):]|>)/.test(trimmed)) return false;
  if (trimmed.includes('|') || trimmed.includes('\t')) return false;
  if (isDashDelimitedRow(trimmed)) return false;
  if (parseAnchoredLine(trimmed)) return false;
  if (trimmed.endsWith(':') && trimmed.length <= 54 && !trimmed.slice(0, -1).includes(':')) return true;
  if (trimmed === trimmed.toUpperCase() && /[A-Z]{3}/.test(trimmed) && trimmed.split(/\s+/).length <= 8) return true;
  if (prevBlank && nextLine && nextLine.trim() && trimmed.split(/\s+/).length <= 7 && /^[A-Z0-9]/.test(trimmed)) {
    const words = trimmed.split(/\s+/);
    const capWords = words.filter((w) => /^[A-Z0-9]/.test(w)).length;
    if (capWords / words.length >= 0.7 && !trimmed.includes(':')) return true;
  }
  return false;
}

export function parseDocumentBlocks(rawText, smartFormat = true) {
  const source = smartFormat ? smartStructureText(rawText) : String(rawText || '').replace(/\r\n/g, '\n');
  const lines = source.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Horizontal Rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 2. Standalone Date Line
    if (smartFormat && DATE_LINE_RE.test(trimmed)) {
      blocks.push({ type: 'date', text: trimmed });
      i++;
      continue;
    }

    // 3. Section / Batch Header with Inline Date (e.g. "RBU (26/11/2026)")
    if (smartFormat) {
      const sd = parseSectionDateLine(trimmed);
      if (sd) {
        blocks.push({ type: 'sectionDate', title: sd.title, date: sd.date });
        i++;
        continue;
      }
    }

    // 4. Fenced Code Block
    if (/^```/.test(trimmed)) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lines: codeLines.length ? codeLines : [''] });
      continue;
    }

    // 5. Pipe Table (Markdown or Data Pipe rows, even 1 structured row!)
    if (trimmed.includes('|') && splitPipeRow(trimmed).length >= 2) {
      const pipeTbl = tryParsePipeTable(lines, i);
      if (pipeTbl) {
        blocks.push(pipeTbl.block);
        i = pipeTbl.nextIdx;
        continue;
      }
    }

    // 6. Tab-Separated Table (Excel / Google Sheets copy-paste)
    if (line.includes('\t')) {
      const rawRows = [];
      let j = i;
      while (j < lines.length && lines[j].includes('\t')) {
        rawRows.push(lines[j].split('\t').map((c) => c.trim()));
        j++;
      }
      if (rawRows.length >= 2 && rawRows[0].length >= 2) {
        blocks.push(normalizeTable(rawRows, { boldCol: 0, showSummary: rawRows.length >= 4 }));
        i = j;
        continue;
      }
    }

    // 7. Multi-Space Aligned Table
    if (smartFormat && isMultiSpaceRow(line)) {
      const msTbl = tryParseMultiSpaceTable(lines, i);
      if (msTbl) {
        blocks.push(msTbl.block);
        i = msTbl.nextIdx;
        continue;
      }
    }

    // 8. Dash-Separated Table ("1. Ashu Dubey - 8647662725 - SBBSU")
    if (smartFormat && isDashDelimitedRow(trimmed)) {
      const dashTbl = tryParseDashTable(lines, i);
      if (dashTbl) {
        blocks.push(dashTbl.block);
        i = dashTbl.nextIdx;
        continue;
      }
    }

    // 9. Normal Space-Typed Table with Phone / Email / Price Anchor
    if (smartFormat && parseAnchoredLine(line)) {
      const anchTbl = tryParseAnchoredTable(lines, i);
      if (anchTbl) {
        blocks.push(anchTbl.block);
        i = anchTbl.nextIdx;
        continue;
      }
    }

    // 10. CSV Table (3+ rows with identical column count 2..7)
    if (smartFormat && trimmed.includes(',') && trimmed.length < 115) {
      const firstCells = parseCsvRow(trimmed);
      if (firstCells.length >= 2 && firstCells.length <= 7 && firstCells.every((c) => c.length <= 40)) {
        const rawRows = [firstCells];
        let j = i + 1;
        while (j < lines.length && lines[j].trim() && lines[j].trim().length < 115) {
          const cells = parseCsvRow(lines[j].trim());
          if (cells.length === firstCells.length && cells.every((c) => c.length <= 45)) {
            rawRows.push(cells);
            j++;
          } else break;
        }
        if (rawRows.length >= 3) {
          blocks.push(normalizeTable(rawRows, { boldCol: 0, showSummary: true }));
          i = j;
          continue;
        }
      }
    }

    // 11. Markdown Heading (#, ##, ###)
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      blocks.push({ type: 'heading', level: hMatch[1].length, text: hMatch[2].trim() });
      i++;
      continue;
    }

    // 12. Callout / Blockquote
    if (/^>\s*/.test(trimmed)) {
      const qLines = [];
      while (i < lines.length && /^>\s*/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      blocks.push({ type: 'quote', text: qLines.join(' ') });
      continue;
    }
    if (smartFormat && /^(Note|Tip|Important|Warning|Pro Tip|Summary):\s+/i.test(trimmed)) {
      const colonIdx = trimmed.indexOf(':');
      const label = trimmed.slice(0, colonIdx + 1);
      const rest = trimmed.slice(colonIdx + 1).trim();
      blocks.push({ type: 'quote', text: `**${label}** ${rest}` });
      i++;
      continue;
    }

    // 13. Bullet List
    if (/^[-*•▪]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*•▪]\s+/.test(lines[i].trim())) {
        items.push({ marker: '•', text: lines[i].trim().replace(/^[-*•▪]\s+/, '') });
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // 14. Numbered List
    if (/^\d{1,3}[.):]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d{1,3}[.):]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d{1,3})[.):]\s+(.+)$/);
        if (m) items.push({ marker: m[1], text: m[2] });
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // 15. Smart Auto-Detected Heading
    const prevBlank = i === 0 || !lines[i - 1].trim();
    if (smartFormat && looksLikeAutoHeading(trimmed, prevBlank, lines[i + 1])) {
      blocks.push({
        type: 'heading',
        level: trimmed === trimmed.toUpperCase() ? 1 : 2,
        text: trimmed.replace(/:$/, ''),
      });
      i++;
      continue;
    }

    // 16. Consecutive Key: Value Metadata Rows
    if (smartFormat && /^[A-Za-z][A-Za-z0-9 /&-]{1,24}:\s+\S+/.test(trimmed) && trimmed.length < 95) {
      const pairs = [];
      let j = i;
      while (
        j < lines.length &&
        /^[A-Za-z][A-Za-z0-9 /&-]{1,24}:\s+\S+/.test(lines[j].trim()) &&
        lines[j].trim().length < 95
      ) {
        const ln = lines[j].trim();
        const idx = ln.indexOf(':');
        pairs.push([ln.slice(0, idx).trim(), ln.slice(idx + 1).trim()]);
        j++;
      }
      if (pairs.length >= 2) {
        blocks.push({ type: 'kv', pairs });
        i = j;
        continue;
      }
    }

    // 17. Paragraph
    const pLines = [trimmed];
    i++;
    while (i < lines.length) {
      const nxt = lines[i].trim();
      if (!nxt) break;
      if (
        DATE_LINE_RE.test(nxt) ||
        (smartFormat && parseSectionDateLine(nxt)) ||
        /^#{1,3}\s+/.test(nxt) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(nxt) ||
        /^```/.test(nxt) ||
        /^>\s*/.test(nxt) ||
        /^([-*•▪]\s+|\d{1,3}[.):]\s+)/.test(nxt) ||
        (nxt.includes('|') && splitPipeRow(nxt).length >= 2) ||
        lines[i].includes('\t') ||
        (smartFormat && (isDashDelimitedRow(nxt) || isMultiSpaceRow(lines[i]) || parseAnchoredLine(lines[i])))
      ) {
        break;
      }
      pLines.push(nxt);
      i++;
    }
    blocks.push({ type: 'paragraph', text: pLines.join(' ') });
  }

  return blocks;
}

// ---------- 3. Inline Bold Parser & Styled Text Wrapper ----------

function parseInlineRuns(text) {
  const str = String(text || '');
  const runs = [];
  const regex = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m;
  while ((m = regex.exec(str)) !== null) {
    if (m.index > last) runs.push({ text: str.slice(last, m.index), bold: false });
    runs.push({ text: m[1], bold: true });
    last = regex.lastIndex;
  }
  if (last < str.length) runs.push({ text: str.slice(last), bold: false });
  return runs.length ? runs : [{ text: '', bold: false }];
}

function createTextMeasurer(fontObj) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  return (str, size, bold = false, mono = false) => {
    const fam = mono ? fontObj.monoCss : fontObj.css;
    ctx.font = `${bold ? '700 ' : ''}${size}px ${fam}`;
    return ctx.measureText(str).width;
  };
}

function wrapStyledText(text, maxW, size, measure, forceBold = false, mono = false) {
  const runs = forceBold ? [{ text: String(text || ''), bold: true }] : parseInlineRuns(text);
  const tokens = [];
  for (const r of runs) {
    const parts = r.text.split(/(\s+)/);
    for (const p of parts) {
      if (p) tokens.push({ text: p, bold: r.bold });
    }
  }

  const lines = [];
  let curSegs = [];
  let curW = 0;

  const commitLine = () => {
    while (curSegs.length && !curSegs[curSegs.length - 1].text.trim()) {
      curW -= curSegs.pop().w;
    }
    lines.push({ segs: curSegs, width: curW });
    curSegs = [];
    curW = 0;
  };

  const pushToken = (tok) => {
    const isSpace = !tok.text.trim();
    if (isSpace && curSegs.length === 0) return;

    const w = measure(tok.text, size, tok.bold, mono);
    if (curW + w <= maxW) {
      const prev = curSegs[curSegs.length - 1];
      if (prev && prev.bold === tok.bold) {
        prev.text += tok.text;
        prev.w += w;
      } else {
        curSegs.push({ text: tok.text, bold: tok.bold, w });
      }
      curW += w;
      return;
    }

    if (curSegs.length > 0) {
      commitLine();
      if (isSpace) return;
    }

    if (w > maxW) {
      let chunk = '';
      let cw = 0;
      for (const ch of tok.text) {
        const chW = measure(ch, size, tok.bold, mono);
        if (cw + chW > maxW && chunk) {
          curSegs.push({ text: chunk, bold: tok.bold, w: cw });
          curW = cw;
          commitLine();
          chunk = ch;
          cw = chW;
        } else {
          chunk += ch;
          cw += chW;
        }
      }
      if (chunk) {
        curSegs.push({ text: chunk, bold: tok.bold, w: cw });
        curW = cw;
      }
    } else {
      curSegs.push({ text: tok.text, bold: tok.bold, w });
      curW = w;
    }
  };

  tokens.forEach(pushToken);
  if (curSegs.length || lines.length === 0) commitLine();
  return lines;
}

// ---------- 4. Executive Multi-Page Layout Engine ----------

function getDimensions(opts) {
  const base = PAGE_SIZES[opts.pageSize] || PAGE_SIZES.a4;
  return opts.orientation === 'landscape'
    ? { W: base.h, H: base.w }
    : { W: base.w, H: base.h };
}

export function layoutDocument(rawText, opts) {
  const { W, H } = getDimensions(opts);
  const fontObj = FONT_STYLES[opts.font] || FONT_STYLES.sans;
  const theme = PAPER_THEMES[opts.theme] || PAPER_THEMES.white;
  const accent = ACCENT_COLORS.find((a) => a.id === opts.accent)?.hex || '#E5322D';
  const isDark = opts.theme === 'dark';

  const accentSoft = mixHex(accent, theme.bg, isDark ? 0.18 : 0.08);
  const accentBadgeBg = mixHex(accent, theme.bg, isDark ? 0.28 : 0.13);
  const accentRowAlt = mixHex(accent, theme.bg, isDark ? 0.08 : 0.032);
  const accentHeaderText = isDark ? '#f8fafc' : mixHex(accent, '#0f172a', 0.65);

  const measure = createTextMeasurer(fontObj);
  const fontSize = Number(opts.fontSize) || 11.5;
  const lineH = fontSize * (Number(opts.lineHeight) || 1.55);
  const margin = Number(opts.margin) || 46;
  const maxW = Math.max(120, W - margin * 2);

  const allBlocks = parseDocumentBlocks(rawText, opts.smartFormat !== false);
  const blocks = [...allBlocks];

  // Auto-promote opening Title + Subtitle + Date into an Executive Banner when Title box is blank
  let bannerTitle = (opts.title || '').trim();
  let bannerSubtitle = (opts.subtitle || '').trim();
  let bannerDate = '';

  const isCompactDesc = (blk) =>
    blk &&
    (blk.type === 'paragraph' || blk.type === 'heading') &&
    blk.text.length <= 145 &&
    !/[.!?]\s+[A-Z]/.test(blk.text);

  const hasStructuredFollowing = blocks
    .slice(1)
    .some((b) => ['date', 'sectionDate', 'table', 'list', 'kv'].includes(b.type));

  if (opts.smartFormat !== false && !bannerTitle && blocks.length >= 2) {
    const first = blocks[0];
    if (isCompactDesc(first) && (first.type === 'heading' || hasStructuredFollowing)) {
      bannerTitle = first.text;
      blocks.shift();

      // If next block is a compact courses/subtitle line (e.g. "Python (AIML), FSD, DevOps...") before a section/table/date
      if (
        !bannerSubtitle &&
        blocks.length >= 2 &&
        blocks[0].type === 'paragraph' &&
        isCompactDesc(blocks[0]) &&
        ['date', 'sectionDate', 'table', 'list', 'kv'].includes(blocks[1].type)
      ) {
        bannerSubtitle = blocks[0].text;
        blocks.shift();
      }

      if (blocks[0]?.type === 'date') {
        bannerDate = blocks[0].text;
        blocks.shift();
      }
    }
  } else if (opts.smartFormat !== false && blocks[0]?.type === 'date' && !bannerDate) {
    bannerDate = blocks[0].text;
    blocks.shift();
  }

  const totalTableRows = allBlocks
    .filter((b) => b.type === 'table')
    .reduce((sum, t) => sum + t.rows.length, 0);

  const effectiveHeaderTitle = bannerTitle || (opts.fileName || '').trim();
  const topHeaderH = opts.headerFooter && effectiveHeaderTitle ? 26 : 0;
  const footerH = opts.pageNumbers || opts.headerFooter ? 30 : 0;

  const pages = [];
  let pageOps = [];
  let pageNum = 0;
  let y = 0;
  let contentTop = margin;
  const contentBottom = H - margin - footerH;

  const startNewPage = () => {
    if (pageNum > 0) pages.push(pageOps);
    pageNum += 1;
    pageOps = [];
    if (pageNum === 1) {
      pageOps.push({ type: 'rect', x: 0, y: 0, w: W, h: 5.5, fill: accent });
      contentTop = margin - 4;
    } else {
      pageOps.push({ type: 'rect', x: 0, y: 0, w: W, h: 2, fill: accent });
      contentTop = margin + topHeaderH;
    }
    y = contentTop;
  };

  const ensureSpace = (needed) => {
    if (y > contentTop && y + needed > contentBottom) {
      startNewPage();
    }
  };

  const drawStyledLine = (lineObj, xStart, yPos, size, color, align = 'left', boxW = maxW, mono = false) => {
    let x = xStart;
    if (align === 'center') x = xStart + Math.max(0, (boxW - lineObj.width) / 2);
    else if (align === 'right') x = xStart + Math.max(0, boxW - lineObj.width);

    for (const seg of lineObj.segs) {
      if (seg.text) {
        pageOps.push({
          type: 'text',
          x,
          y: yPos,
          text: seg.text,
          size,
          bold: seg.bold,
          mono,
          color,
        });
      }
      x += seg.w;
    }
  };

  const drawPill = (label, x, yTop, bg, textColor, borderColor = null) => {
    const pSize = 8.5;
    const tw = measure(label, pSize, true, false);
    const pw = tw + 14;
    const ph = 17;
    pageOps.push({
      type: 'rect',
      x,
      y: yTop,
      w: pw,
      h: ph,
      fill: bg,
      stroke: borderColor || bg,
      strokeWidth: 0.7,
    });
    pageOps.push({
      type: 'text',
      x: x + 7,
      y: yTop + 4,
      text: label,
      size: pSize,
      bold: true,
      mono: false,
      color: textColor,
    });
    return pw;
  };

  startNewPage();

  // ---------- Executive Header Banner Card on Page 1 ----------
  if (bannerTitle || bannerSubtitle || bannerDate) {
    const padX = 16;
    const padY = 14;
    const titleSize = bannerTitle.length > 55 ? Math.round(fontSize * 1.38) : Math.round(fontSize * 1.65);
    const titleLineH = titleSize * 1.28;
    const subSize = Math.max(9, fontSize * 0.88);
    const subLineH = subSize * 1.42;

    const titleLines = bannerTitle
      ? wrapStyledText(bannerTitle, maxW - padX * 2 - 6, titleSize, measure, true)
      : [];
    const subLines = bannerSubtitle
      ? wrapStyledText(bannerSubtitle, maxW - padX * 2 - 6, subSize, measure, false)
      : [];

    const hasPills = Boolean(bannerDate || totalTableRows > 0);
    const pillsH = hasPills ? 24 : 0;
    const bannerH =
      padY * 2 +
      titleLines.length * titleLineH +
      (subLines.length ? subLines.length * subLineH + 4 : 0) +
      pillsH;

    pageOps.push({
      type: 'rect',
      x: margin,
      y,
      w: maxW,
      h: bannerH,
      fill: accentSoft,
      stroke: theme.border,
      strokeWidth: 0.8,
    });
    pageOps.push({
      type: 'rect',
      x: margin,
      y,
      w: 4.5,
      h: bannerH,
      fill: accent,
    });

    let by = y + padY;
    for (const tl of titleLines) {
      drawStyledLine(tl, margin + padX + 2, by, titleSize, theme.fg, 'left', maxW - padX * 2);
      by += titleLineH;
    }

    if (subLines.length) {
      by += 3;
      for (const sl of subLines) {
        drawStyledLine(sl, margin + padX + 2, by, subSize, theme.muted, 'left', maxW - padX * 2);
        by += subLineH;
      }
    }

    if (hasPills) {
      by += 7;
      let px = margin + padX + 2;
      if (bannerDate) {
        const w1 = drawPill(`Date: ${bannerDate}`, px, by, theme.bg, theme.fg, theme.borderStrong);
        px += w1 + 8;
      }
      if (totalTableRows > 0) {
        drawPill(`${totalTableRows} ${totalTableRows === 1 ? 'Record' : 'Records'}`, px, by, accentBadgeBg, accentHeaderText, accent);
      }
    }

    y += bannerH + 16;
  }

  // ---------- Render Document Blocks ----------
  for (const blk of blocks) {
    if (blk.type === 'hr') {
      ensureSpace(18);
      y += 6;
      pageOps.push({ type: 'line', x1: margin, y1: y, x2: W - margin, y2: y, color: theme.borderStrong, width: 0.9 });
      y += 12;
      continue;
    }

    if (blk.type === 'date') {
      ensureSpace(24);
      drawPill(`Date: ${blk.text}`, margin, y, accentSoft, accentHeaderText, theme.borderStrong);
      y += 26;
      continue;
    }

    // Sleek Batch / College + Date Bar (e.g., "RBU" + right-aligned "26/11/2026" pill)
    if (blk.type === 'sectionDate') {
      const barH = 28;
      ensureSpace(barH + 45);
      if (y > contentTop) y += 4;

      pageOps.push({
        type: 'rect',
        x: margin,
        y,
        w: maxW,
        h: barH,
        fill: theme.surface,
        stroke: theme.border,
        strokeWidth: 0.7,
      });
      pageOps.push({
        type: 'rect',
        x: margin,
        y,
        w: 3.5,
        h: barH,
        fill: accent,
      });

      const titleSz = fontSize * 1.04;
      pageOps.push({
        type: 'text',
        x: margin + 12,
        y: y + (barH - titleSz) / 2 - 1,
        text: blk.title,
        size: titleSz,
        bold: true,
        mono: false,
        color: theme.fg,
      });

      const dateLabel = `Date: ${blk.date}`;
      const pillW = measure(dateLabel, 8.5, true, false) + 14;
      drawPill(dateLabel, margin + maxW - pillW - 8, y + (barH - 17) / 2, accentBadgeBg, accentHeaderText, accent);

      y += barH + 8;
      continue;
    }

    if (blk.type === 'heading') {
      const hSize = blk.level === 1 ? fontSize * 1.32 : blk.level === 2 ? fontSize * 1.14 : fontSize * 1.02;
      const hLineH = hSize * 1.32;
      const hLines = wrapStyledText(blk.text, maxW - 12, hSize, measure, true);
      const blockH = hLines.length * hLineH + 8;
      ensureSpace(blockH + lineH * 2);
      if (y > contentTop) y += blk.level === 1 ? 12 : 8;

      if (blk.level === 1) {
        for (const hl of hLines) {
          drawStyledLine(hl, margin, y, hSize, accentHeaderText, 'left', maxW);
          y += hLineH;
        }
        pageOps.push({ type: 'line', x1: margin, y1: y + 1, x2: W - margin, y2: y + 1, color: theme.border, width: 0.8 });
        pageOps.push({ type: 'line', x1: margin, y1: y + 1, x2: margin + Math.min(72, maxW * 0.22), y2: y + 1, color: accent, width: 2.2 });
        y += 9;
      } else {
        const startY = y;
        for (const hl of hLines) {
          drawStyledLine(hl, margin + 10, y, hSize, theme.fg, 'left', maxW - 10);
          y += hLineH;
        }
        pageOps.push({ type: 'rect', x: margin, y: startY + 2, w: 3.2, h: Math.max(12, y - startY - 4), fill: accent });
        y += 5;
      }
      continue;
    }

    if (blk.type === 'kv') {
      const pad = 12;
      const keyW = Math.min(138, maxW * 0.34);
      const valW = maxW - keyW - pad * 2 - 10;
      const rowSize = fontSize * 0.92;
      const rowLH = lineH * 0.92;
      const rowMetrics = blk.pairs.map(([k, v]) => {
        const kLines = wrapStyledText(k.toUpperCase(), keyW, rowSize * 0.88, measure, true);
        const vLines = wrapStyledText(v, valW, rowSize, measure, false);
        const rowH = Math.max(kLines.length, vLines.length) * rowLH + 6;
        return { kLines, vLines, rowH };
      });
      const totalH = rowMetrics.reduce((s, r) => s + r.rowH, 0) + pad * 2 - 6;
      ensureSpace(Math.min(totalH, contentBottom - contentTop));

      const boxY = y;
      const boxH = Math.min(totalH, contentBottom - y);
      pageOps.push({ type: 'rect', x: margin, y: boxY, w: maxW, h: boxH, fill: theme.surface, stroke: theme.border, strokeWidth: 0.8 });
      pageOps.push({ type: 'rect', x: margin, y: boxY, w: 3.5, h: boxH, fill: accent });

      y += pad;
      rowMetrics.forEach((rm, idx) => {
        if (y + rm.rowH > contentBottom) startNewPage();
        let ky = y + 1;
        rm.kLines.forEach((kl) => {
          drawStyledLine(kl, margin + pad + 4, ky, rowSize * 0.88, theme.muted, 'left', keyW);
          ky += rowLH;
        });
        let vy = y;
        rm.vLines.forEach((vl) => {
          drawStyledLine(vl, margin + pad + 4 + keyW + 10, vy, rowSize, theme.fg, 'left', valW);
          vy += rowLH;
        });
        y += rm.rowH;
        if (idx < rowMetrics.length - 1) {
          pageOps.push({ type: 'line', x1: margin + pad + 4, y1: y - 3, x2: W - margin - pad, y2: y - 3, color: theme.border, width: 0.5 });
        }
      });
      y = Math.max(y + pad - 6, boxY + boxH) + 12;
      continue;
    }

    if (blk.type === 'quote') {
      const padX = 14;
      const padY = 10;
      const qSize = fontSize * 0.94;
      const qLineH = qSize * 1.5;
      const qLines = wrapStyledText(blk.text, maxW - padX * 2 - 4, qSize, measure);
      const boxH = qLines.length * qLineH + padY * 2;
      ensureSpace(Math.min(boxH, contentBottom - contentTop));

      if (y + boxH <= contentBottom) {
        pageOps.push({ type: 'rect', x: margin, y, w: maxW, h: boxH, fill: accentSoft, stroke: theme.border, strokeWidth: 0.7 });
        pageOps.push({ type: 'rect', x: margin, y, w: 3.5, h: boxH, fill: accent });
        let qy = y + padY;
        for (const ql of qLines) {
          drawStyledLine(ql, margin + padX + 4, qy, qSize, theme.fg, 'left', maxW - padX * 2 - 4);
          qy += qLineH;
        }
        y += boxH + 12;
      } else {
        for (const ql of qLines) {
          ensureSpace(qLineH);
          pageOps.push({ type: 'rect', x: margin, y: y - 2, w: maxW, h: qLineH + 2, fill: accentSoft });
          pageOps.push({ type: 'rect', x: margin, y: y - 2, w: 3.5, h: qLineH + 2, fill: accent });
          drawStyledLine(ql, margin + padX + 4, y, qSize, theme.fg, 'left', maxW - padX * 2 - 4);
          y += qLineH;
        }
        y += 12;
      }
      continue;
    }

    if (blk.type === 'code') {
      const cSize = Math.max(8.5, fontSize * 0.85);
      const cLineH = cSize * 1.48;
      const pad = 11;
      const wrapped = [];
      blk.lines.forEach((ln) => {
        wrapped.push(...wrapStyledText(ln || ' ', maxW - pad * 2, cSize, measure, false, true));
      });

      let idx = 0;
      while (idx < wrapped.length) {
        const avail = contentBottom - y - pad * 2;
        if (avail < cLineH && y > contentTop) {
          startNewPage();
          continue;
        }
        const canFit = Math.max(1, Math.floor((contentBottom - y - pad * 2) / cLineH));
        const chunk = wrapped.slice(idx, idx + canFit);
        const boxH = chunk.length * cLineH + pad * 2;
        pageOps.push({ type: 'rect', x: margin, y, w: maxW, h: boxH, fill: theme.surfaceAlt, stroke: theme.borderStrong, strokeWidth: 0.7 });
        let cy = y + pad;
        for (const cl of chunk) {
          drawStyledLine(cl, margin + pad, cy, cSize, theme.fg, 'left', maxW - pad * 2, true);
          cy += cLineH;
        }
        y += boxH + 12;
        idx += chunk.length;
        if (idx < wrapped.length) startNewPage();
      }
      continue;
    }

    if (blk.type === 'list') {
      const indent = blk.ordered ? 26 : 18;
      for (const item of blk.items) {
        const itemLines = wrapStyledText(item.text, maxW - indent, fontSize, measure);
        ensureSpace(lineH + 4);
        if (blk.ordered) {
          const bw = 17;
          const bh = 15;
          pageOps.push({
            type: 'rect',
            x: margin,
            y: y - 1,
            w: bw,
            h: bh,
            fill: accentBadgeBg,
          });
          const nw = measure(item.marker, fontSize * 0.78, true, false);
          pageOps.push({
            type: 'text',
            x: margin + (bw - nw) / 2,
            y: y + 1.8,
            text: item.marker,
            size: fontSize * 0.78,
            bold: true,
            mono: false,
            color: accentHeaderText,
          });
        } else {
          pageOps.push({
            type: 'rect',
            x: margin + 5,
            y: y + fontSize * 0.36,
            w: 4.5,
            h: 4.5,
            fill: accent,
          });
        }

        for (let li = 0; li < itemLines.length; li++) {
          if (li > 0 && y + lineH > contentBottom) startNewPage();
          drawStyledLine(itemLines[li], margin + indent, y, fontSize, theme.fg, 'left', maxW - indent);
          y += lineH;
        }
        y += 5;
      }
      y += 6;
      continue;
    }

    if (blk.type === 'table') {
      const colCount = blk.headers.length;
      const headerSize = Math.max(8, fontSize * 0.78);
      const cellSize = Math.max(8.5, fontSize * 0.88);
      const cellLineH = cellSize * 1.4;
      const padX = 9;
      const padY = 8;

      const colWeights = Array.from({ length: colCount }, (_, ci) => {
        if (blk.headers[ci] === '#') return 1.15;
        const samples = [blk.headers[ci], ...blk.rows.slice(0, 25).map((r) => r[ci] || '')];
        const maxLen = Math.max(...samples.map((s) => Math.min(38, String(s).length)), 6);
        return Math.sqrt(maxLen) * 1.15;
      });
      const weightSum = colWeights.reduce((a, b) => a + b, 0) || 1;
      const colWidths = colWeights.map((w, ci) =>
        blk.headers[ci] === '#' ? 30 : Math.max(54, (w / weightSum) * maxW)
      );
      const actualSum = colWidths.reduce((a, b) => a + b, 0);
      const scaledWidths = colWidths.map((w) => (w / actualSum) * maxW);

      const measureRow = (cells, isHeader) => {
        const wrappedCells = cells.map((cell, ci) => {
          const isMono = !isHeader && blk.monoCols.includes(ci);
          const isBold = isHeader || ci === blk.boldCol;
          const display = isHeader ? String(cell).toUpperCase() : String(cell);
          const sz = isHeader ? headerSize : cellSize;
          return wrapStyledText(display, Math.max(18, scaledWidths[ci] - padX * 2), sz, measure, isBold, isMono);
        });
        const maxLines = Math.max(1, ...wrappedCells.map((wc) => wc.length));
        const lh = isHeader ? headerSize * 1.35 : cellLineH;
        const py = isHeader ? padY + 1 : padY;
        const rowH = maxLines * lh + py * 2;
        return { wrappedCells, rowH, lh, py };
      };

      const headerLayout = measureRow(blk.headers, true);
      const bodyLayouts = blk.rows.map((r) => measureRow(r, false));

      const drawTableRow = (rowLayout, isHeader, rowIdx, rawCells) => {
        const { wrappedCells, rowH, lh, py } = rowLayout;
        const bgColor = isHeader ? accent : rowIdx % 2 === 1 ? accentRowAlt : theme.bg;

        pageOps.push({
          type: 'rect',
          x: margin,
          y,
          w: maxW,
          h: rowH,
          fill: bgColor,
        });

        pageOps.push({
          type: 'line',
          x1: margin,
          y1: y + rowH,
          x2: margin + maxW,
          y2: y + rowH,
          color: isHeader ? accent : theme.border,
          width: isHeader ? 1 : 0.7,
        });
        pageOps.push({
          type: 'line',
          x1: margin,
          y1: y,
          x2: margin,
          y2: y + rowH,
          color: isHeader ? accent : theme.border,
          width: 0.7,
        });
        pageOps.push({
          type: 'line',
          x1: margin + maxW,
          y1: y,
          x2: margin + maxW,
          y2: y + rowH,
          color: isHeader ? accent : theme.border,
          width: 0.7,
        });

        let cx = margin;
        for (let ci = 0; ci < colCount; ci++) {
          const colW = scaledWidths[ci];
          const align = blk.colAligns[ci] || 'left';
          const isMono = !isHeader && blk.monoCols.includes(ci);
          const isIndex = !isHeader && blk.headers[ci] === '#';
          const isRemarkCell = !isHeader && ci === blk.badgeCol && rawCells[ci] && rawCells[ci] !== '-';

          let textColor = isHeader ? '#ffffff' : isIndex ? theme.muted : theme.fg;

          if (isRemarkCell) {
            pageOps.push({
              type: 'rect',
              x: cx + 5,
              y: y + 4,
              w: colW - 10,
              h: rowH - 8,
              fill: accentBadgeBg,
            });
            textColor = accentHeaderText;
          }

          let cy = y + py;
          const sz = isHeader ? headerSize : cellSize;
          for (const ln of wrappedCells[ci]) {
            drawStyledLine(ln, cx + padX, cy, sz, textColor, align, colW - padX * 2, isMono);
            cy += lh;
          }
          cx += colW;
        }
        y += rowH;
      };

      const firstRowH = bodyLayouts[0]?.rowH || 0;
      ensureSpace(headerLayout.rowH + firstRowH);
      drawTableRow(headerLayout, true, -1, blk.headers);

      for (let ri = 0; ri < bodyLayouts.length; ri++) {
        const rl = bodyLayouts[ri];
        if (y + rl.rowH > contentBottom && y > contentTop) {
          startNewPage();
          drawTableRow(headerLayout, true, -1, blk.headers);
        }
        drawTableRow(rl, false, ri, blk.rows[ri]);
      }

      if (blk.showSummary && blk.rows.length > 0) {
        const sumH = 22;
        if (y + sumH <= contentBottom) {
          pageOps.push({
            type: 'rect',
            x: margin,
            y,
            w: maxW,
            h: sumH,
            fill: theme.surface,
            stroke: theme.border,
            strokeWidth: 0.7,
          });
          pageOps.push({
            type: 'text',
            x: margin + padX,
            y: y + 6,
            text: `Total Entries: ${blk.rows.length}`,
            size: 8.5,
            bold: true,
            mono: false,
            color: theme.muted,
          });
          y += sumH;
        }
      }

      y += 14;
      continue;
    }

    // Default: Clean Paragraph
    const pLines = wrapStyledText(blk.text, maxW, fontSize, measure);
    for (const pl of pLines) {
      if (y + lineH > contentBottom && y > contentTop) startNewPage();
      drawStyledLine(pl, margin, y, fontSize, theme.fg, opts.align || 'left', maxW);
      y += lineH;
    }
    y += Math.max(7, fontSize * 0.72);
  }

  pages.push(pageOps);

  // ---------- Running Headers (Page 2+) & Clean Footers ----------
  const totalPages = pages.length;
  const firstSectionDate = allBlocks.find((b) => b.type === 'sectionDate')?.date;
  const dateStr =
    bannerDate ||
    firstSectionDate ||
    new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  pages.forEach((ops, idx) => {
    const pNo = idx + 1;
    if (opts.headerFooter && pNo > 1 && effectiveHeaderTitle) {
      const hy = margin - 2;
      ops.push({
        type: 'text',
        x: margin,
        y: hy,
        text: effectiveHeaderTitle.slice(0, 72),
        size: 8.5,
        bold: true,
        mono: false,
        color: theme.muted,
      });
      ops.push({ type: 'line', x1: margin, y1: hy + 14, x2: W - margin, y2: hy + 14, color: theme.border, width: 0.7 });
    }
    if (opts.pageNumbers || opts.headerFooter) {
      const fy = H - margin - 13;
      ops.push({ type: 'line', x1: margin, y1: fy - 7, x2: W - margin, y2: fy - 7, color: theme.border, width: 0.7 });
      if (opts.headerFooter) {
        ops.push({
          type: 'text',
          x: margin,
          y: fy,
          text: `${opts.fileName || 'Adtech Corp Document'}  |  ${dateStr}`,
          size: 8.2,
          bold: false,
          mono: false,
          color: theme.muted,
        });
      }
      if (opts.pageNumbers) {
        const label = `Page ${pNo} of ${totalPages}`;
        const lw = measure(label, 8.2, true, false);
        ops.push({
          type: 'text',
          x: W - margin - lw,
          y: fy,
          text: label,
          size: 8.2,
          bold: true,
          mono: false,
          color: accentHeaderText,
        });
      }
    }
  });

  return { pages, blocks: allBlocks, W, H, fontObj, theme, accent };
}

// ---------- 5. Canvas Renderer (Exact Live Preview + HD Unicode PDF) ----------

export function drawPageOnCanvas(canvas, pageOps, layout, scale = 1.4) {
  const { W, H, fontObj, theme } = layout;
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scale, scale);

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  for (const op of pageOps) {
    if (op.type === 'rect') {
      if (op.fill) {
        ctx.fillStyle = op.fill;
        ctx.fillRect(op.x, op.y, op.w, op.h);
      }
      if (op.stroke) {
        ctx.strokeStyle = op.stroke;
        ctx.lineWidth = op.strokeWidth || 0.7;
        ctx.strokeRect(op.x, op.y, op.w, op.h);
      }
    } else if (op.type === 'line') {
      ctx.strokeStyle = op.color || theme.border;
      ctx.lineWidth = op.width || 0.7;
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.stroke();
    } else if (op.type === 'text') {
      const fam = op.mono ? fontObj.monoCss : fontObj.css;
      ctx.fillStyle = op.color || theme.fg;
      ctx.font = `${op.bold ? '700 ' : ''}${op.size}px ${fam}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText(op.text, op.x, op.y);
    }
  }
  ctx.restore();
}

// ---------- 6. Pure JS PDF 1.4 Binary Writer (Crisp Vector + HD Unicode Fallback) ----------

class PdfBuilder {
  constructor() {
    this.parts = [];
    this.len = 0;
    this.offsets = [0];
    this.enc = new TextEncoder();
    this.str('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  }

  str(s) {
    const b = this.enc.encode(s);
    this.parts.push(b);
    this.len += b.length;
  }

  bytes(u8) {
    this.parts.push(u8);
    this.len += u8.length;
  }

  beginObj(id) {
    this.offsets[id] = this.len;
    this.str(`${id} 0 obj\n`);
  }

  endObj() {
    this.str('\nendobj\n');
  }

  finish(rootId, totalObjs) {
    const xrefPos = this.len;
    this.str(`xref\n0 ${totalObjs + 1}\n`);
    this.str('0000000000 65535 f \n');
    for (let i = 1; i <= totalObjs; i++) {
      this.str(`${String(this.offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    this.str(`trailer\n<< /Size ${totalObjs + 1} /Root ${rootId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    const out = new Uint8Array(this.len);
    let pos = 0;
    for (const p of this.parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return new Blob([out], { type: 'application/pdf' });
  }
}

function normalizeSmartAscii(s) {
  return String(s || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\u00B7/g, '|');
}

function isPureAscii(str) {
  return !/[^\x09\x0A\x0D\x20-\x7E]/.test(str);
}

function pdfEscape(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function pdfColor(hex, stroke = false) {
  const [r, g, b] = hexToRgb01(hex);
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${stroke ? 'RG' : 'rg'}`;
}

function buildVectorPdf(layout) {
  const { pages, W, H, fontObj, theme } = layout;
  const pdf = new PdfBuilder();
  const enc = new TextEncoder();
  const pageIds = [];

  let nextId = 6;
  const entries = pages.map((ops) => {
    const contentId = nextId++;
    const pageId = nextId++;
    pageIds.push(pageId);
    return { ops, contentId, pageId };
  });

  pdf.beginObj(1);
  pdf.str('<< /Type /Catalog /Pages 2 0 R >>');
  pdf.endObj();

  pdf.beginObj(2);
  pdf.str(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pdf.endObj();

  pdf.beginObj(3);
  pdf.str(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontObj.pdfReg} /Encoding /WinAnsiEncoding >>`);
  pdf.endObj();

  pdf.beginObj(4);
  pdf.str(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontObj.pdfBold} /Encoding /WinAnsiEncoding >>`);
  pdf.endObj();

  pdf.beginObj(5);
  pdf.str(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontObj.pdfMono} /Encoding /WinAnsiEncoding >>`);
  pdf.endObj();

  for (const { ops, contentId, pageId } of entries) {
    const cmds = [];
    cmds.push(`${pdfColor(theme.bg, false)} 0 0 ${W.toFixed(2)} ${H.toFixed(2)} re f`);

    for (const op of ops) {
      if (op.type === 'rect') {
        const py = H - op.y - op.h;
        if (op.fill) {
          cmds.push(`${pdfColor(op.fill, false)} ${op.x.toFixed(2)} ${py.toFixed(2)} ${op.w.toFixed(2)} ${op.h.toFixed(2)} re f`);
        }
        if (op.stroke) {
          cmds.push(`${pdfColor(op.stroke, true)} ${(op.strokeWidth || 0.7).toFixed(2)} w ${op.x.toFixed(2)} ${py.toFixed(2)} ${op.w.toFixed(2)} ${op.h.toFixed(2)} re S`);
        }
      } else if (op.type === 'line') {
        cmds.push(
          `${pdfColor(op.color, true)} ${(op.width || 0.7).toFixed(2)} w ${op.x1.toFixed(2)} ${(H - op.y1).toFixed(2)} m ${op.x2.toFixed(2)} ${(H - op.y2).toFixed(2)} l S`
        );
      } else if (op.type === 'text') {
        const fontKey = op.mono ? '/F3' : op.bold ? '/F2' : '/F1';
        const py = H - (op.y + op.size * 0.82);
        const safeText = normalizeSmartAscii(op.text);
        cmds.push(
          `${pdfColor(op.color, false)} BT ${fontKey} ${op.size.toFixed(2)} Tf 1 0 0 1 ${op.x.toFixed(2)} ${py.toFixed(2)} Tm (${pdfEscape(safeText)}) Tj ET`
        );
      }
    }

    const streamBytes = enc.encode(cmds.join('\n'));
    pdf.beginObj(contentId);
    pdf.str(`<< /Length ${streamBytes.length} >>\nstream\n`);
    pdf.bytes(streamBytes);
    pdf.str('\nendstream');
    pdf.endObj();

    pdf.beginObj(pageId);
    pdf.str(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pdf.endObj();
  }

  return pdf.finish(1, nextId - 1);
}

function dataUrlToBytes(dataUrl) {
  const b64 = dataUrl.split(',')[1];
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function buildUnicodeCanvasPdf(layout) {
  const { pages, W, H } = layout;
  const scale = 2.2;
  const pdf = new PdfBuilder();
  const enc = new TextEncoder();
  const pageIds = [];

  let nextId = 3;
  const entries = pages.map((ops) => {
    const imgId = nextId++;
    const contentId = nextId++;
    const pageId = nextId++;
    pageIds.push(pageId);
    return { ops, imgId, contentId, pageId };
  });

  pdf.beginObj(1);
  pdf.str('<< /Type /Catalog /Pages 2 0 R >>');
  pdf.endObj();

  pdf.beginObj(2);
  pdf.str(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pdf.endObj();

  const canvas = document.createElement('canvas');

  for (const { ops, imgId, contentId, pageId } of entries) {
    drawPageOnCanvas(canvas, ops, layout, scale);
    const jpgBytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.94));

    pdf.beginObj(imgId);
    pdf.str(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`
    );
    pdf.bytes(jpgBytes);
    pdf.str('\nendstream');
    pdf.endObj();

    const drawCmd = enc.encode(`q\n${W.toFixed(2)} 0 0 ${H.toFixed(2)} 0 0 cm\n/Im1 Do\nQ\n`);
    pdf.beginObj(contentId);
    pdf.str(`<< /Length ${drawCmd.length} >>\nstream\n`);
    pdf.bytes(drawCmd);
    pdf.str('\nendstream');
    pdf.endObj();

    pdf.beginObj(pageId);
    pdf.str(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /XObject << /Im1 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pdf.endObj();
  }

  return pdf.finish(1, nextId - 1);
}

export function generateTextPdfBlob(text, opts) {
  const layout = layoutDocument(text, opts);
  const allText = layout.pages
    .flatMap((ops) => ops.filter((o) => o.type === 'text').map((o) => normalizeSmartAscii(o.text)))
    .join('\n');

  const useVector = isPureAscii(allText);
  const blob = useVector ? buildVectorPdf(layout) : buildUnicodeCanvasPdf(layout);
  return {
    blob,
    pageCount: layout.pages.length,
    tableCount: layout.blocks.filter((b) => b.type === 'table').length,
    mode: useVector ? 'vector' : 'unicode-hd',
  };
}