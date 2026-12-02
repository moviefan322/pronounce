// Small DOM and drawing helpers.

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

const SVGNS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of kids) el.append(c);
  return el;
}

export const ICON = {
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
};

export function iconButton(icon, label, props = {}) {
  const b = h('button', { class: 'btn', type: 'button', ...props });
  b.innerHTML = ICON[icon];
  b.append(' ' + label);
  return b;
}

// Score ring: 0-100.
export function matchRing(value) {
  const r = 42, c = 2 * Math.PI * r;
  const tone = value >= 80 ? 'good' : value >= 55 ? 'ok' : 'low';
  const ring = svg('svg', { viewBox: '0 0 100 100', class: `ring ${tone}`, role: 'img', 'aria-label': `Match ${value} percent` },
    svg('circle', { cx: 50, cy: 50, r, class: 'ring-bg' }),
    svg('circle', { cx: 50, cy: 50, r, class: 'ring-fg', 'stroke-dasharray': `${(c * value) / 100} ${c}`, transform: 'rotate(-90 50 50)' }),
  );
  const t = svg('text', { x: 50, y: 50, class: 'ring-num', 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  t.textContent = `${value}%`;
  ring.append(t);
  return ring;
}

function smooth(arr, k = 2) {
  return arr.map((_, i) => {
    let s = 0, n = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(arr.length - 1, i + k); j++) { s += arr[j]; n++; }
    return s / n;
  });
}

// Draws the teacher's loudness curve (filled) and the student's, warped onto the
// teacher's timeline (outlined), mirrored like a waveform. ranges: key words to mark.
export function drawOverlay(canvas, { teacher, student }, ranges = []) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 600, hgt = canvas.clientHeight || 160;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(hgt * dpr);
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, hgt);
  const css = getComputedStyle(canvas);
  const col = (name, fb) => css.getPropertyValue(name).trim() || fb;
  const n = teacher.length;
  if (n < 2) return;
  const X = (i) => 8 + (i / (n - 1)) * (w - 16);
  const mid = hgt / 2 + (ranges.length ? 8 : 0);
  const amp = (hgt / 2 - (ranges.length ? 20 : 8));

  g.font = '600 12px system-ui, sans-serif';
  g.textAlign = 'center';
  for (const r of ranges) {
    const x0 = X(r.range[0]), x1 = X(Math.min(n - 1, r.range[1] - 1));
    const tone = r.verdict === 'target' ? 'good' : r.verdict === 'contrast' ? 'bad' : 'mark';
    g.fillStyle = col(`--${tone}-band`, 'rgba(250, 204, 21, .18)');
    g.fillRect(x0, 14, Math.max(2, x1 - x0), hgt - 14);
    g.fillStyle = col(`--${tone}-ink`, '#8a6d00');
    g.fillText(r.word, (x0 + x1) / 2, 11);
  }

  g.strokeStyle = col('--line', '#ddd');
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(8, mid); g.lineTo(w - 8, mid); g.stroke();

  const shape = (vals, fill, stroke, width) => {
    const v = smooth(vals);
    g.beginPath();
    v.forEach((y, i) => (i ? g.lineTo(X(i), mid - y * amp) : g.moveTo(X(i), mid - y * amp)));
    for (let i = v.length - 1; i >= 0; i--) g.lineTo(X(i), mid + v[i] * amp);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); }
  };
  shape(teacher, col('--teacher-fill', 'rgba(99, 102, 241, .28)'), null);
  shape(student, col('--you-fill', 'rgba(249, 115, 22, .12)'), col('--you', '#f97316'), 2);
}
