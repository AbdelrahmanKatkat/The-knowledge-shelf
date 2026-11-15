/**
 * Ornamental frames as nine-slice SVG border images (cut corners, double brass outline), following the
 * mockup. Generated at build time into CSS variables (see Base.astro); they cost nothing at runtime.
 *
 * Use in CSS:   .x { border: 0 solid transparent; border-image: var(--fr-panel) var(--fr-panel-s) fill / var(--fr-panel-w); }
 * or just add the classes .fr-panel / .fr-tile / .fr-tile-on / .fr-plaque defined in global.css.
 */
interface Frame {
  cut: number; // chamfer size
  fill: string;
  stroke: string; // outer outline (can be 'url(#g)' for the brass gradient)
  sw: number;
  inner?: { inset: number; stroke: string; sw: number };
}

const BRASS = `<linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#e8c983'/><stop offset='.5' stop-color='#b48a45'/><stop offset='1' stop-color='#d8b36a'/></linearGradient>`;

function poly(L: number, T: number, R: number, B: number, c: number) {
  return [[L + c, T], [R - c, T], [R, T + c], [R, B - c], [R - c, B], [L + c, B], [L, B - c], [L, T + c]].map((p) => p.join(',')).join(' ');
}

function frame(f: Frame) {
  const slice = f.cut + (f.inner?.inset ?? 0) + 6;
  const size = slice * 2 + 20;
  const o = f.sw / 2;
  let svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'><defs>${BRASS}</defs>`;
  svg += `<polygon points='${poly(o, o, size - o, size - o, f.cut)}' fill='${f.fill}' stroke='${f.stroke}' stroke-width='${f.sw}'/>`;
  if (f.inner) {
    const i = f.inner.inset + o;
    svg += `<polygon points='${poly(i, i, size - i, size - i, Math.max(2, f.cut - f.inner.inset * 0.6))}' fill='none' stroke='${f.inner.stroke}' stroke-width='${f.inner.sw}'/>`;
  }
  svg += '</svg>';
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`, slice };
}

/** Banner with pointed ends (category plaques). Fixed height H. */
function plaque(H = 38) {
  const p = 14, W = 120, h = H / 2;
  const pts = (i: number) => [[p + i, i], [W - p - i, i], [W - i, h], [W - p - i, H - i], [p + i, H - i], [i, h]].map((q) => q.join(',')).join(' ');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><defs>${BRASS}</defs><polygon points='${pts(0.8)}' fill='#0e271b' stroke='url(#g)' stroke-width='1.6'/><polygon points='${pts(4)}' fill='none' stroke='rgba(216,179,106,.35)' stroke-width='.8'/></svg>`;
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`, sliceV: h, sliceH: p + 4 };
}

const FRAMES = {
  panel: frame({ cut: 14, fill: 'rgba(10,30,20,0.93)', stroke: 'url(#g)', sw: 1.6, inner: { inset: 5, stroke: 'rgba(216,179,106,0.32)', sw: 0.9 } }),
  tile: frame({ cut: 8, fill: 'rgba(22,52,36,0.55)', stroke: 'rgba(201,164,92,0.42)', sw: 1.1 }),
  'tile-on': frame({ cut: 8, fill: 'rgba(26,60,40,0.75)', stroke: 'url(#g)', sw: 1.4, inner: { inset: 3, stroke: 'rgba(216,179,106,0.28)', sw: 0.8 } }),
  card: frame({ cut: 11, fill: 'rgba(16,42,29,0.9)', stroke: 'rgba(201,164,92,0.55)', sw: 1.2, inner: { inset: 4, stroke: 'rgba(216,179,106,0.2)', sw: 0.8 } }),
};

export function frameCss() {
  const vars = Object.entries(FRAMES)
    .map(([k, f]) => `--fr-${k}:${f.url};--fr-${k}-s:${f.slice};--fr-${k}-w:${f.slice}px;`)
    .join('');
  const pq = plaque();
  return `:root{${vars}--fr-plaque:${pq.url};--fr-plaque-v:${pq.sliceV};--fr-plaque-h:${pq.sliceH};}`;
}
